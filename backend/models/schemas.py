"""Pydantic 数据模型 —— 请求/响应校验"""
from pydantic import BaseModel, Field, field_validator
from typing import Optional
from datetime import datetime

# 输入上限（超长输入统一返回 422，不进入重计算/不 500）
MAX_STROKES = 2000
MAX_POINTS_PER_STROKE = 5000
MAX_TOTAL_POINTS = 20000
MAX_DRESS_UP_FIELDS = 16


# ============ 三步输入 ============
class DrawingInput(BaseModel):
    strokes: list = Field(default_factory=list, description="笔画坐标序列 [[{x,y,t}, ...], ...]")
    dominant_color: str = Field(default="", max_length=32, description="主色调 #hex")
    canvas_width: int = Field(default=800, ge=1, le=10000)
    canvas_height: int = Field(default=600, ge=1, le=10000)

    @field_validator("strokes")
    @classmethod
    def _validate_strokes(cls, strokes: list) -> list:
        if len(strokes) > MAX_STROKES:
            raise ValueError(f"笔画数量超限，最多 {MAX_STROKES} 笔")
        total_points = 0
        for stroke in strokes:
            if not isinstance(stroke, list):
                raise ValueError("每个笔画必须是坐标点数组")
            if len(stroke) > MAX_POINTS_PER_STROKE:
                raise ValueError(f"单个笔画点数超限，最多 {MAX_POINTS_PER_STROKE} 个点")
            total_points += len(stroke)
            if total_points > MAX_TOTAL_POINTS:
                raise ValueError(f"坐标点总数超限，最多 {MAX_TOTAL_POINTS} 个点")
            for point in stroke:
                if not isinstance(point, dict) or "x" not in point or "y" not in point:
                    raise ValueError("每个坐标点必须包含 x 和 y")
                for key in ("x", "y", "t"):
                    if key in point and (
                        isinstance(point[key], bool) or not isinstance(point[key], (int, float))
                    ):
                        raise ValueError(f"坐标点字段 {key} 必须为数值")
        return strokes


class CharacterInput(BaseModel):
    id: str = Field(..., min_length=1, max_length=64, description="角色id, 如 hedgehog_curl")
    name: str = Field(default="", max_length=64)


class WeatherInput(BaseModel):
    id: str = Field(..., min_length=1, max_length=64, description="天气id, 如 heavy_storm")
    name: str = Field(default="", max_length=64)


# ============ /api/analyze 请求 ============
MAX_TEXT_LENGTH = 20000  # 文字输入上限；超长部分在进入 Prompt 前截断为 5000 字

class AnalyzeRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=128, description="会话UUID")
    user_id: str = Field(default="demo-user", min_length=1, max_length=64)
    drawing: DrawingInput = Field(default_factory=DrawingInput)
    character: CharacterInput
    weather: WeatherInput
    dressUp: Optional[dict[str, str]] = Field(default=None, description="穿搭数据")
    text: str = Field(default="", max_length=MAX_TEXT_LENGTH, description="可选的用户文字输入")

    @field_validator("dressUp")
    @classmethod
    def _validate_dress_up(cls, dress_up: Optional[dict[str, str]]) -> Optional[dict[str, str]]:
        if dress_up is None:
            return dress_up
        if len(dress_up) > MAX_DRESS_UP_FIELDS:
            raise ValueError(f"穿搭字段数量超限，最多 {MAX_DRESS_UP_FIELDS} 项")
        for key, value in dress_up.items():
            if len(key) > 32 or len(value) > 64:
                raise ValueError("穿搭字段名或取值过长")
        return dress_up


# ============ /api/analyze 响应 ============
class RagSource(BaseModel):
    id: str = Field(..., description="知识库条目ID")
    text: str = Field(..., description="检索到的心理学文本")
    score: float = Field(..., description="TF-IDF 检索得分")


class SafetyResource(BaseModel):
    id: str
    name: str
    number: str
    desc: str = ""


class SafetyInfo(BaseModel):
    level: str = Field(..., description="风险等级 L0 / L1 / L2 / L3")
    resources: list[SafetyResource] = Field(default_factory=list)


class AnalyzeResponse(BaseModel):
    session_id: str
    emotion_summary: str
    emotion_tags: list[str]
    story: str
    comfort_level: str      # high / medium / low
    route: str              # crisis / gentle / explore / positive
    rag_sources: list[RagSource] = Field(default_factory=list)
    safety: SafetyInfo


# ============ /api/story/{id} 请求 ============
class StoryUpdateRequest(BaseModel):
    story: str = Field(..., description="用户修改后的故事正文")


class StoryUpdateResponse(BaseModel):
    ok: bool
    session_id: str
    message: str = ""


# ============ /api/history/{user_id} 响应 ============
class HistoryRecord(BaseModel):
    id: str = ""
    session_id: str = ""
    date: str
    weather: Optional[dict] = Field(default=None, description="天气对象 {id, name}")
    character: Optional[dict] = Field(default=None, description="角色对象 {id, name}")
    dressUp: Optional[dict] = Field(default=None, description="穿搭数据")
    action: str = ""
    emotion_tags: list[str] = Field(default_factory=list)
    story: str = ""
    route: str = ""
    energy: int = 0
    feedCount: int = 0


class HistoryResponse(BaseModel):
    user_id: str
    records: list[HistoryRecord] = Field(default_factory=list)
    emotion_trend: str = "stable"
    dominant_emotion: str = ""
    total_records: int = 0


# ============ /api/user/{uid} 响应 ============
class UserResponse(BaseModel):
    user_id: str
    created_at: str = ""
    total_sessions: int = 0
    dominant_emotion: str = ""
    emotion_trend: str = "stable"
    preferred_route: Optional[str] = None
    preferred_comfort: Optional[str] = None
    memory_summary: str = ""


# ============ 通用 ============
class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "0.1.0"
    service: str = "mindtrace-api"
