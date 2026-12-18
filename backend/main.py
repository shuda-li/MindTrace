"""心迹 MindTrace —— FastAPI 后端入口"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import HOST, PORT
from database import Base, sync_engine, ensure_columns
from routers import analyze_router, history_router, feed_router
from models import HealthResponse

# ============ 日志 ============
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ============ 生命周期 ============
@asynccontextmanager
async def lifespan(app: FastAPI):
    """启动时初始化数据库表"""
    logger.info("🚀 MindTrace API 启动中...")
    Base.metadata.create_all(bind=sync_engine)
    ensure_columns()
    logger.info("✅ 数据库表检查完成")
    yield
    logger.info("👋 MindTrace API 已关闭")


# ============ 应用实例 ============
app = FastAPI(
    title="MindTrace API",
    description="心迹 —— 三步输入、AI 情绪分析、温暖故事生成",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS —— 允许前端跨域
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(analyze_router)
app.include_router(history_router)
app.include_router(feed_router)


# ============ 健康检查 ============
@app.get("/api/health", response_model=HealthResponse)
async def health():
    return HealthResponse()


@app.get("/hello")
async def hello():
    return {"message": "心迹 MindTrace API is running"}


# ============ 直接启动 ============
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host=HOST, port=PORT, reload=True)