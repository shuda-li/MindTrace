"""数据库表结构定义（SQLAlchemy ORM）"""
from sqlalchemy import Column, String, Text, DateTime, Integer, func
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)               # uuid
    created_at = Column(DateTime, server_default=func.now())
    preferred_route = Column(String, nullable=True)     # 偏好的故事模式
    preferred_comfort = Column(String, nullable=True)   # 偏好的安慰风格


class Session(Base):
    __tablename__ = "sessions"

    id = Column(String, primary_key=True)               # session_id
    user_id = Column(String, nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now())
    
    # 用户选择
    character_id = Column(String, nullable=True)
    character_name = Column(String, nullable=True)      # 角色名称
    weather_id = Column(String, nullable=True)
    weather_name = Column(String, nullable=True)        # 天气名称
    
    # 穿搭数据（JSON 字符串）
    dressUp = Column(Text, nullable=True)               # 穿搭数据 JSON
    
    # 情绪分析结果
    emotion_tags = Column(Text, nullable=True)          # JSON 数组字符串
    emotion_summary = Column(Text, nullable=True)

    # 用户文字输入（原文），用于安全判定的「最近 1 轮上下文」（safety_spec v1.1 §2.2）
    user_text = Column(Text, nullable=True)
    
    # 故事内容
    story = Column(Text, nullable=True)
    story_edited = Column(Text, nullable=True)          # HITL 用户修改
    action = Column(String, nullable=True)              # 宠物动作词
    
    # 路由和安慰级别
    comfort_level = Column(String, nullable=True)
    route = Column(String, nullable=True)
    
    # 画布特征（可选）
    drawing_dominant_color = Column(String, nullable=True)
    drawing_stroke_speed = Column(String, nullable=True)
    drawing_stroke_pressure = Column(String, nullable=True)
    
    # 喂食系统字段
    energy = Column(Integer, default=0)                 # 能量值 0-100
    feed_count = Column(Integer, default=0)             # 喂食次数
    last_feed_food = Column(String, nullable=True)      # 最后一次喂的食物
    last_feed_time = Column(DateTime, nullable=True)    # 最后一次喂食时间


class UserMemory(Base):
    __tablename__ = "user_memory"

    user_id = Column(String, primary_key=True)
    recent_emotions = Column(Text, nullable=True)       # JSON: [[...], [...]] 最近5次
    emotion_trend = Column(String, nullable=True)       # improving/declining/stable
    memory_summary = Column(Text, nullable=True)        # LLM 生成摘要（100字）
    last_updated = Column(DateTime, server_default=func.now(), onupdate=func.now())