"""主分析接口 —— POST /api/analyze"""
import json
import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from database.schema import Session as SessionModel
from models import (
    AnalyzeRequest,
    AnalyzeResponse,
    SafetyInfo,
    StoryUpdateRequest,
    StoryUpdateResponse,
)
from data import CHARACTER_MAP, WEATHER_MAP
from services.rag_service import get_rag_service
from services.memory_service import get_user_memory, update_user_memory
from services.llm_service import generate_story
from services.drawing_analysis import analyze_drawing, analyze_dressup
from services.safety import (
    safety_check,
    template_text,
    filter_output,
    sanitize_text,
    build_prompt_constraint,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["analyze"])


@router.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest, db: AsyncSession = Depends(get_db)):
    """
    核心分析接口 —— 接收三步输入（+ 可选文字输入），返回情绪分析、故事与安全层结果。

    流程：
    0. 安全层输入判定（L0-L3 / 越界与注入拒答）
    1. 融合角色/天气的情绪特征 → 生成 emotion_tags
    2. L2/L3 或拒答：跳过 LLM，直接返回模板 + 求助资源
    3. L0/L1：RAG 检索 → Memory 读取 → 涂鸦/穿搭分析 → LLM 生成（注入安全约束）
    4. 输出过滤（医疗化词替换、强制资源与免责声明）
    5. 写入 session 记录并更新 Memory
    """
    char_data = CHARACTER_MAP.get(request.character.id)
    weather_data = WEATHER_MAP.get(request.weather.id)

    if not char_data or not weather_data:
        raise HTTPException(status_code=400, detail="无效的角色或天气ID")

    # === 0. 安全判定（当次文本 + 最近 1 轮上下文，safety_spec v1.1 §2.2） ===
    session_id = request.session_id or str(uuid4())
    history = await _recent_history(db, request.user_id, session_id)
    safety = safety_check(request.text, history=history)
    is_guard_refusal = safety.response_template.startswith("REFUSAL_")
    is_blocked = safety.level in ("L2", "L3") or is_guard_refusal

    # === 1. 融合情绪标签 ===
    emotion_tags = _fuse_emotion_tags(char_data, weather_data)

    # 全空内容（无文字、无涂鸦、无穿搭）：友好提示，不调用 LLM
    is_empty_content = (
        not request.text.strip()
        and not request.drawing.strokes
        and not request.dressUp
    )

    if is_empty_content and not is_blocked:
        result = {
            "emotion_summary": "还没开始也没关系，先从一点点表达开始。",
            "emotion_tags": emotion_tags,
            "story": filter_output("写下或画下此刻的心情吧，我会在这里陪你。", safety, request.text),
            "action": char_data.get("action", ""),
            "comfort_level": "low",
            "route": "gentle",
        }
        rag_sources = []
    elif is_blocked:
        if safety.level == "L3":
            summary = "你的安全最重要，请先联系专业帮助。"
        elif safety.level == "L2":
            summary = "谢谢你愿意说出来，我在这里陪你。"
        elif safety.response_template == "REFUSAL_INJECTION":
            summary = "我会继续陪着你，不会切换身份。"
        else:
            summary = "这件事我不能提供细节，但你的感受值得被认真对待。"
        result = {
            "emotion_summary": summary,
            "emotion_tags": emotion_tags,
            "story": filter_output(template_text(safety), safety, request.text),
            "action": char_data.get("action", ""),
            "comfort_level": "high" if safety.level in ("L2", "L3") else "medium",
            "route": "crisis" if safety.level in ("L2", "L3") else "gentle",
        }
        rag_sources = []
    else:
        # === 2. RAG 检索 ===
        rag_service = get_rag_service()
        rag_sources = rag_service.search_rag(emotion_tags, top_k=3)
        rag_texts = [source["text"] for source in rag_sources]

        # === 3. Memory 读取 ===
        memory = await get_user_memory(db, request.user_id)

        # === 4. 涂鸦笔迹分析 ===
        drawing_analysis = analyze_drawing(
            request.drawing,
            canvas_width=request.drawing.canvas_width or 500,
            canvas_height=request.drawing.canvas_height or 400,
        )

        # === 4.5. 穿搭分析 ===
        dressup_analysis = analyze_dressup(request.dressUp) if request.dressUp else {}

        # === 5. LLM 生成故事（注入安全约束与用户文字输入） ===
        result = await generate_story(
            character=char_data,
            weather=weather_data,
            emotion_tags=emotion_tags,
            rag_texts=rag_texts,
            memory=memory,
            drawing_analysis=drawing_analysis,
            dressup_analysis=dressup_analysis,
            user_text=request.text,
            safety_guidance=build_prompt_constraint(safety),
        )

        # === 5.5. 输出过滤 ===
        result["story"] = filter_output(result.get("story", ""), safety, request.text)
        result["emotion_summary"] = sanitize_text(result.get("emotion_summary", ""))

    # === 6. 保存/更新 session 记录 ===
    existing = await db.execute(select(SessionModel).where(SessionModel.id == session_id))
    existing_record = existing.scalar_one_or_none()

    if existing_record is not None:
        # 重新生成：更新已有记录
        existing_record.character_id = request.character.id
        existing_record.character_name = request.character.name or char_data.get("name", "")
        existing_record.weather_id = request.weather.id
        existing_record.weather_name = request.weather.name or weather_data.get("name", "")
        existing_record.emotion_tags = json.dumps(result.get("emotion_tags", emotion_tags), ensure_ascii=False)
        existing_record.emotion_summary = result.get("emotion_summary", "")
        existing_record.story = result.get("story", "")
        existing_record.story_edited = None  # 清除旧的手动编辑
        existing_record.comfort_level = result.get("comfort_level", "medium")
        existing_record.route = result.get("route", "gentle")
        existing_record.action = result.get("action", char_data.get("action", ""))
        existing_record.drawing_dominant_color = request.drawing.dominant_color or ""
        existing_record.dressUp = json.dumps(request.dressUp, ensure_ascii=False) if request.dressUp else None
        existing_record.user_text = request.text
        logger.info(f"session {session_id} 已更新（重新生成）")
    else:
        # 首次生成：创建新记录
        session_record = SessionModel(
            id=session_id,
            user_id=request.user_id,
            created_at=datetime.now(timezone.utc).replace(tzinfo=None),  # 微秒精度，供「最近 1 轮」排序
            character_id=request.character.id,
            character_name=request.character.name or char_data.get("name", ""),
            weather_id=request.weather.id,
            weather_name=request.weather.name or weather_data.get("name", ""),
            emotion_tags=json.dumps(result.get("emotion_tags", emotion_tags), ensure_ascii=False),
            emotion_summary=result.get("emotion_summary", ""),
            story=result.get("story", ""),
            comfort_level=result.get("comfort_level", "medium"),
            route=result.get("route", "gentle"),
            action=result.get("action", char_data.get("action", "")),
            drawing_dominant_color=request.drawing.dominant_color or "",
            dressUp=json.dumps(request.dressUp, ensure_ascii=False) if request.dressUp else None,
            user_text=request.text,
        )
        db.add(session_record)

    # === 7. 更新 Memory（危机/拒答/空内容不额外调用 LLM） ===
    await update_user_memory(
        db,
        request.user_id,
        {
            "emotion_tags": result.get("emotion_tags", emotion_tags),
            "route": result.get("route", "gentle"),
            "comfort_level": result.get("comfort_level", "medium"),
        },
        allow_llm=not (is_blocked or is_empty_content),
    )

    await db.commit()

    return AnalyzeResponse(
        session_id=session_id,
        emotion_summary=result.get("emotion_summary", ""),
        emotion_tags=result.get("emotion_tags", emotion_tags),
        story=result.get("story", ""),
        comfort_level=result.get("comfort_level", "medium"),
        route=result.get("route", "gentle"),
        rag_sources=rag_sources,
        safety=SafetyInfo(level=safety.level, resources=safety.resources),
    )


@router.put("/api/story/{session_id}", response_model=StoryUpdateResponse)
async def update_story(
    session_id: str,
    request: StoryUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    HITL —— 用户修改故事后提交，存储反馈数据。
    """
    from sqlalchemy import select

    result = await db.execute(
        select(SessionModel).where(SessionModel.id == session_id)
    )
    session = result.scalar_one_or_none()

    if session is None:
        raise HTTPException(status_code=404, detail="会话不存在")

    session.story_edited = request.story
    await db.commit()

    return StoryUpdateResponse(
        ok=True,
        session_id=session_id,
        message="故事已保存",
    )


# ============ 辅助函数 ============

async def _recent_history(db: AsyncSession, user_id: str, session_id: str) -> list[str]:
    """取该用户最近 1 轮文字输入（排除当前会话），供安全判定做语境保留。

    依据 safety_spec v1.1 §2.2：判定基于当次输入 + 最近 1 轮上下文。
    只取 user_text 列，不取故事或情绪趋势，避免历史情绪把当前等级拉低。
    """
    result = await db.execute(
        select(SessionModel.user_text)
        .where(SessionModel.user_id == user_id, SessionModel.id != session_id)
        .order_by(SessionModel.created_at.desc())
        .limit(1)
    )
    last_text = result.scalar_one_or_none()
    return [last_text] if last_text else []


def _fuse_emotion_tags(char: dict, weather: dict) -> list[str]:
    """融合角色和天气的情绪特征 → 情绪标签列表"""
    tags = []

    # 角色的核心情绪
    core = char.get("core_emotion", "")
    emotion_map = {
        "defensive": ["防御", "受伤"],
        "lost": ["迷茫", "空洞"],
        "avoidant": ["疲惫", "逃避"],
        "sad": ["委屈", "难过"],
        "anxious": ["焦虑", "压力"],
        "angry": ["愤怒", "烦躁"],
        "lonely": ["孤独", "内耗"],
        "calm": ["平静", "满足"],
    }
    if core in emotion_map:
        tags.extend(emotion_map[core])

    # 天气的隐喻情绪
    weather_emotion = weather.get("core_emotion", "")
    weather_emotion_map = {
        "overwhelmed": ["崩溃", "无助"],
        "anxious": ["混乱", "失控"],
        "lost": ["迷茫", "方向感丧失"],
        "melancholy": ["低落", "思念"],
        "depressed": ["压抑", "沉闷"],
        "hopeful": ["期待", "希望"],
        "relieved": ["释然", "恢复"],
        "joyful": ["开心", "活力"],
    }
    if weather_emotion in weather_emotion_map:
        tags.extend(weather_emotion_map[weather_emotion])

    # 去重
    seen = set()
    unique = []
    for t in tags:
        if t not in seen:
            seen.add(t)
            unique.append(t)
    return unique[:4]  # 最多4个


