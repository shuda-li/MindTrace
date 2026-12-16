"""Pydantic 数据模型 —— 请求/响应校验"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


# ============ 三步输入 ============
class DrawingInput(BaseModel):
    strokes: list = Field(default_factory=list, description="笔画坐标序列 [[x,y,t], ...]")
    dominant_color: str = Field(default="", description="主色调 #hex")
    canvas_width: int = Field(default=800)
    canvas_height: int = Field(default=600)


class CharacterInput(BaseModel):
    id: str = Field(..., description="角色id, 如 hedgehog_curl")
    name: str = Field(default="")


class WeatherInput(BaseModel):
    id: str = Field(..., description="天气id, 如 heavy_storm")
    name: str = Field(default="")


# ============ /api/analyze 请求 ============
class AnalyzeRequest(BaseModel):
    session_id: str = Field(..., description="会话UUID")
    user_id: str = Field(default="demo-user")
    drawing: DrawingInput = Field(default_factory=DrawingInput)
    character: CharacterInput
    weather: WeatherInput
    dressUp: Optional[dict] = Field(default=None, description="穿搭数据")


# ============ /api/analyze 响应 ============
class RagSource(BaseModel):
    id: str = Field(..., description="知识库条目ID")
    text: str = Field(..., description="检索到的心理学文本")
    score: float = Field(..., description="TF-IDF 检索得分")


class AnalyzeResponse(BaseModel):
    session_id: str
    emotion_summary: str
    emotion_tags: list[str]
    story: str
    comfort_level: str      # high / medium / low
    route: str              # crisis / gentle / explore / positive
    rag_sources: list[RagSource] = Field(default_factory=list)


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
