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


def ensure_columns() -> None:
    """轻量迁移：为已存在的旧库补齐后加的列。

    SQLAlchemy 的 create_all 只建表不补列，旧 mindtrace.db 缺 user_text 时
    查询会报 no such column。这里用 PRAGMA 检查后 ALTER TABLE 一次。
    """
    with sync_engine.begin() as conn:
        cols = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(sessions)")}
        if cols and "user_text" not in cols:
            conn.exec_driver_sql("ALTER TABLE sessions ADD COLUMN user_text TEXT")
