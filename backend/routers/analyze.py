"""主分析接口 —— POST /api/analyze"""
import json
import logging
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from database.schema import Session as SessionModel
from models import AnalyzeRequest, AnalyzeResponse, StoryUpdateRequest, StoryUpdateResponse
from data import CHARACTER_MAP, WEATHER_MAP
from services.rag_service import get_rag_service
from services.memory_service import get_user_memory, update_user_memory
from services.llm_service import generate_story
from services.drawing_analysis import analyze_drawing, analyze_dressup

logger = logging.getLogger(__name__)
router = APIRouter(tags=["analyze"])


@router.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest, db: AsyncSession = Depends(get_db)):
    """
    核心分析接口 —— 接收三步输入，返回情绪分析和温暖故事。

    流程：
    1. 接收涂鸦+角色+天气数据
    2. 融合角色/天气的情绪特征 → 生成 emotion_tags
    3. RAG 检索相关心理学文本
    4. Memory 读取用户历史情绪
    5. 调用 LLM 生成故事
    6. 写入 session 记录
    7. 更新 Memory
    """
    char_data = CHARACTER_MAP.get(request.character.id)
    weather_data = WEATHER_MAP.get(request.weather.id)

    if not char_data or not weather_data:
        raise HTTPException(status_code=400, detail="无效的角色或天气ID")

    # === 1. 融合情绪标签 ===
    emotion_tags = _fuse_emotion_tags(char_data, weather_data)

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

    # === 5. LLM 生成故事 ===
    result = await generate_story(
        character=char_data,
        weather=weather_data,
        emotion_tags=emotion_tags,
        rag_texts=rag_texts,
        memory=memory,
        drawing_analysis=drawing_analysis,
        dressup_analysis=dressup_analysis,
    )

    # === 6. 保存/更新 session 记录 ===
    from sqlalchemy import select as _select
    session_id = request.session_id or str(uuid4())
    existing = await db.execute(_select(SessionModel).where(SessionModel.id == session_id))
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
        logger.info(f"session {session_id} 已更新（重新生成）")
    else:
        # 首次生成：创建新记录
        session_record = SessionModel(
            id=session_id,
            user_id=request.user_id,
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
        )
        db.add(session_record)

    # === 7. 更新 Memory ===
    await update_user_memory(db, request.user_id, {
        "emotion_tags": result.get("emotion_tags", emotion_tags),
        "route": result.get("route", "gentle"),
        "comfort_level": result.get("comfort_level", "medium"),
    })

    await db.commit()

    return AnalyzeResponse(
        session_id=session_id,
        emotion_summary=result.get("emotion_summary", ""),
        emotion_tags=result.get("emotion_tags", emotion_tags),
        story=result.get("story", ""),
        comfort_level=result.get("comfort_level", "medium"),
        route=result.get("route", "gentle"),
        rag_sources=rag_sources,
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


