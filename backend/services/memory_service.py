"""Memory 模块 —— 跨会话用户情绪记忆"""
import json
import logging
from datetime import datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database.schema import UserMemory, Session, User
from services.llm_service import generate_memory_summary
from services.safety import sanitize_text
from config import MEMORY_WINDOW

logger = logging.getLogger(__name__)


async def get_user_memory(db: AsyncSession, user_id: str) -> dict:
    """
    读取用户历史情绪记忆。

    供成员B调用：get_user_memory(user_id) -> dict

    Returns:
        {
            "recent_emotions": [["疲惫","迷茫"], ["焦虑","压力"]],  # 最近5次
            "emotion_trend": "stable",
            "summary": "用户近期情绪以焦虑为主，有轻微改善趋势",
        }
    """
    result = await db.execute(
        select(UserMemory).where(UserMemory.user_id == user_id)
    )
    mem = result.scalar_one_or_none()

    if mem is None:
        return {
            "recent_emotions": [],
            "emotion_trend": "stable",
            "summary": "用户刚开始记录，暂无历史数据",
        }

    # 反序列化 JSON
    try:
        recent_emotions = json.loads(mem.recent_emotions) if mem.recent_emotions else []
    except (json.JSONDecodeError, TypeError):
        recent_emotions = []

    return {
        "recent_emotions": recent_emotions,
        "emotion_trend": mem.emotion_trend or "stable",
        "summary": mem.memory_summary or "",
    }


async def update_user_memory(
    db: AsyncSession,
    user_id: str,
    session_result: dict,
    allow_llm: bool = True,
) -> None:
    """
    每次会话完成后更新用户记忆。

    供成员B在 /api/analyze 返回后调用：
    update_user_memory(user_id, session_result)

    session_result 应包含: emotion_tags, route, comfort_level
    allow_llm=False 时摘要走模板降级（危机/拒答场景不调用 LLM）
    """
    # 1. 确保用户存在
    await _ensure_user(db, user_id)

    # 2. 读取当前记忆
    result = await db.execute(
        select(UserMemory).where(UserMemory.user_id == user_id)
    )
    mem = result.scalar_one_or_none()

    # 3. 解析现有数据
    try:
        recent = json.loads(mem.recent_emotions) if mem and mem.recent_emotions else []
    except (json.JSONDecodeError, TypeError):
        recent = []

    new_emotions = session_result.get("emotion_tags", [])
    if isinstance(new_emotions, str):
        try:
            new_emotions = json.loads(new_emotions)
        except json.JSONDecodeError:
            new_emotions = [new_emotions]

    # 4. 滚动窗口：添加新情绪，保留最近 N 次
    recent.append(new_emotions)
    recent = recent[-MEMORY_WINDOW:]

    # 5. 计算情绪趋势
    trend = _compute_trend(recent)

    # 6. LLM 生成新摘要（过滤医疗化表述，危机/拒答场景不调用 LLM）
    summary = sanitize_text(await generate_memory_summary(recent, trend, allow_llm=allow_llm))

    # 7. 写入 / 更新
    if mem is None:
        mem = UserMemory(user_id=user_id)
        db.add(mem)

    mem.recent_emotions = json.dumps(recent, ensure_ascii=False)
    mem.emotion_trend = trend
    mem.memory_summary = summary
    mem.last_updated = datetime.utcnow()

    # 8. 同步更新 users 表的偏好（从本次会话结果学习）
    route = session_result.get("route", "")
    comfort = session_result.get("comfort_level", "")
    if route or comfort:
        user_result = await db.execute(select(User).where(User.id == user_id))
        user = user_result.scalar_one_or_none()
        if user:
            if route:
                user.preferred_route = route
            if comfort:
                user.preferred_comfort = comfort

    await db.commit()
    logger.info(f"Memory 已更新: user={user_id}, trend={trend}, route={route}")


def _compute_trend(recent_emotions: list) -> str:
    """
    根据最近 N 次情绪记录判断趋势。

    简易算法：比较前半段和后半段的 valence 分布。
    更复杂的分析在 P2 阶段用 LLM 做。
    """
    if len(recent_emotions) < 3:
        return "stable"

    # 简化的 valence 判断：使用关键词
    negative_keywords = {"防御", "受伤", "迷茫", "委屈", "难过", "愤怒", "烦躁",
                         "焦虑", "压力", "孤独", "内耗", "疲惫", "逃避", "低落",
                         "愤怒", "崩溃", "压抑", "沉闷", "抑郁"}
    positive_keywords = {"平静", "满足", "放松", "释然", "清醒", "开心", "期待",
                         "希望", "活力", "自信", "感恩", "喜悦"}

    def _valence_score(emotion_list: list) -> float:
        """返回情绪的正向得分：1=全正面，-1=全负面"""
        if not emotion_list:
            return 0
        pos = sum(1 for e in emotion_list if e in positive_keywords)
        neg = sum(1 for e in emotion_list if e in negative_keywords)
        total = len(emotion_list)
        return (pos - neg) / max(total, 1)

    mid = len(recent_emotions) // 2
    first_half = [e for group in recent_emotions[:mid] for e in group]
    second_half = [e for group in recent_emotions[mid:] for e in group]

    first_score = _valence_score(first_half)
    second_score = _valence_score(second_half)

    if second_score - first_score > 0.15:
        return "improving"
    elif second_score - first_score < -0.15:
        return "declining"
    else:
        return "stable"


async def _ensure_user(db: AsyncSession, user_id: str) -> None:
    """确保用户记录存在，不存在则创建"""
    result = await db.execute(select(User).where(User.id == user_id))
    if result.scalar_one_or_none() is None:
        db.add(User(id=user_id))
        await db.commit()
        logger.info(f"新用户已创建: {user_id}")
