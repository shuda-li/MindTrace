"""历史记录 & 用户信息接口 —— GET /api/history/{user_id}, GET /api/user/{uid}"""
import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func, desc, delete
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from database.schema import Session as SessionModel, User, UserMemory
from models import HistoryResponse, HistoryRecord, UserResponse
from services.memory_service import get_user_memory

logger = logging.getLogger(__name__)
router = APIRouter(tags=["history"])


@router.get("/api/history/{user_id}", response_model=HistoryResponse)
async def get_history(user_id: str, db: AsyncSession = Depends(get_db)):
    """
    获取用户情绪历史记录 —— 供前端历史页面调用。

    Returns:
        {
            "user_id": "...",
            "records": [{session_id, date, weather, weather_id, character, emotion_tags, story, route}, ...],
            "emotion_trend": "stable",
            "dominant_emotion": "...",
            "total_records": N,
        }
    """
    # 查询所有会话记录（按时间倒序）
    result = await db.execute(
        select(SessionModel)
        .where(SessionModel.user_id == user_id)
        .order_by(desc(SessionModel.created_at))
        .limit(50)
    )
    sessions = result.scalars().all()

    # 构建记录列表
    records = []
    for s in sessions:
        try:
            tags = json.loads(s.emotion_tags) if s.emotion_tags else []
        except (json.JSONDecodeError, TypeError):
            tags = []

        # 解析 dressUp JSON
        dress_up = None
        if s.dressUp:
            try:
                dress_up = json.loads(s.dressUp)
            except (json.JSONDecodeError, TypeError):
                dress_up = None

        records.append(HistoryRecord(
            id=s.id,
            session_id=s.id,
            date=s.created_at.strftime("%Y-%m-%d") if s.created_at else "",
            weather={"id": s.weather_id or "", "name": s.weather_name or s.weather_id or ""},
            character={"id": s.character_id or "", "name": s.character_name or s.character_id or ""},
            dressUp=dress_up,
            action=s.action or "",
            emotion_tags=tags,
            story=s.story or "",
            route=s.route or "",
            energy=s.energy or 0,
            feedCount=s.feed_count or 0,
        ))

    # 计算主导情绪
    dominant = _compute_dominant(records)

    # 读取 Memory 获取情绪趋势
    memory = await get_user_memory(db, user_id)
    trend = memory.get("emotion_trend", "stable")

    return HistoryResponse(
        user_id=user_id,
        records=records,
        emotion_trend=trend,
        dominant_emotion=dominant,
        total_records=len(records),
    )


@router.get("/api/user/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, db: AsyncSession = Depends(get_db)):
    """
    获取用户基本信息和偏好设置 —— 供前端调用。

    Returns:
        {user_id, created_at, total_sessions, dominant_emotion, emotion_trend,
         preferred_route, preferred_comfort, memory_summary}
    """
    # 查询用户基本信息
    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()

    if user is None:
        # 返回默认空信息
        return UserResponse(
            user_id=user_id,
            created_at="",
            total_sessions=0,
            emotion_trend="stable",
            memory_summary="用户尚未开始记录",
        )

    # 统计会话数
    count_result = await db.execute(
        select(func.count(SessionModel.id)).where(SessionModel.user_id == user_id)
    )
    total_sessions = count_result.scalar() or 0

    # 计算主导情绪
    dominant = await _compute_dominant_for_user(db, user_id)

    # 读取 Memory
    memory = await get_user_memory(db, user_id)

    return UserResponse(
        user_id=user_id,
        created_at=user.created_at.strftime("%Y-%m-%d") if user.created_at else "",
        total_sessions=total_sessions,
        dominant_emotion=dominant,
        emotion_trend=memory.get("emotion_trend", "stable"),
        preferred_route=user.preferred_route,
        preferred_comfort=user.preferred_comfort,
        memory_summary=memory.get("summary", ""),
    )


@router.post("/api/history/{user_id}/clear-all")
async def clear_all_records(user_id: str, db: AsyncSession = Depends(get_db)):
    """清空该用户全部历史记录"""
    await db.execute(
        delete(SessionModel).where(SessionModel.user_id == user_id)
    )
    await db.commit()
    logger.info(f"已清空用户 {user_id} 的全部记录")
    return {"ok": True, "deleted_count": "all"}


@router.delete("/api/history/{user_id}/{record_id}")
async def delete_record(user_id: str, record_id: str, db: AsyncSession = Depends(get_db)):
    """删除单条历史记录"""
    result = await db.execute(
        select(SessionModel).where(
            SessionModel.id == record_id,
            SessionModel.user_id == user_id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="记录不存在")
    await db.delete(session)
    await db.commit()
    logger.info(f"已删除记录 {record_id}")
    return {"ok": True, "deleted_id": record_id}


async def _compute_dominant_for_user(db, user_id: str) -> str:
    """计算该用户最常出现的情绪标签"""
    result = await db.execute(
        select(SessionModel.emotion_tags)
        .where(SessionModel.user_id == user_id)
        .limit(50)
    )
    rows = result.scalars().all()
    counter = {}
    for row in rows:
        if not row:
            continue
        try:
            tags = json.loads(row) if isinstance(row, str) else row
        except (json.JSONDecodeError, TypeError):
            continue
        for t in tags:
            counter[t] = counter.get(t, 0) + 1
    if not counter:
        return "—"
    return max(counter, key=counter.get)


def _compute_dominant(records: list[HistoryRecord]) -> str:
    """统计最近一周出现次数最多的情绪标签，平局时取最近的；若一周内无记录则回退到全部"""
    from datetime import datetime, timedelta
    if not records:
        return "—"

    cutoff = datetime.now() - timedelta(days=7)

    counter = {}       # tag -> count
    latest_date = {}   # tag -> most recent date (str)
    all_counter = {}   # 兜底：全部记录的统计

    for r in records:
        for t in r.emotion_tags:
            all_counter[t] = all_counter.get(t, 0) + 1

        try:
            rec_date = datetime.strptime(r.date, "%Y-%m-%d")
        except (ValueError, TypeError):
            continue
        if rec_date < cutoff:
            continue

        for t in r.emotion_tags:
            counter[t] = counter.get(t, 0) + 1
            if t not in latest_date or r.date > latest_date[t]:
                latest_date[t] = r.date

    # 若近7天无记录，回退到全部记录
    if not counter:
        if not all_counter:
            return "—"
        # 全部记录中取频次最高，平局取最新记录的标签
        max_count = max(all_counter.values())
        candidates = [t for t, c in all_counter.items() if c == max_count]
        # 全部记录的平局：直接在 records 中找最后一次出现
        seen = {}
        for r in records:
            for t in r.emotion_tags:
                if t in candidates and t not in seen:
                    seen[t] = r.date
        candidates.sort(key=lambda t: seen.get(t, ""), reverse=True)
        return candidates[0]

    # 正常路径：近7天有数据
    max_count = max(counter.values())
    candidates = [t for t, c in counter.items() if c == max_count]
    candidates.sort(key=lambda t: latest_date.get(t, ""), reverse=True)
    return candidates[0]
