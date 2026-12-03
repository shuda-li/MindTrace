"""数据库连接管理"""
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import create_engine, event
from config import DATABASE_URL, DATABASE_SYNC_URL

# 异步引擎（FastAPI 用）
async_engine = create_async_engine(DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(async_engine, class_=AsyncSession, expire_on_commit=False)

# 同步引擎（脚本初始化用）
sync_engine = create_engine(DATABASE_SYNC_URL, echo=False)


@event.listens_for(sync_engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record):
    """SQLite 优化：开启 WAL 模式、外键约束"""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA journal_mode=WAL;")
    cursor.execute("PRAGMA foreign_keys=ON;")
    cursor.close()


async def get_db() -> AsyncSession:
    """FastAPI 依赖注入：获取数据库会话"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
