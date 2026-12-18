"""应用配置中心 —— 自动加载 .env 文件（无第三方依赖）"""
import os


def _load_dotenv(path: str = ".env"):
    """简易 .env 加载器（不依赖 python-dotenv）"""
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), path)
    if not os.path.isfile(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key, value = key.strip(), value.strip().strip('"').strip("'")
            if key not in os.environ:  # 不覆盖已有环境变量
                os.environ[key] = value


_load_dotenv()

# DeepSeek API
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")

# 数据库
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./mindtrace.db")
DATABASE_SYNC_URL = DATABASE_URL.replace("+aiosqlite", "")

# ChromaDB
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")

# Embedding
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "paraphrase-multilingual-MiniLM-L12-v2")

# 服务
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))

# RAG
RAG_TOP_K = 3           # 默认检索条数
MEMORY_WINDOW = 5       # Memory 最近情绪窗口

# LLM
LLM_MODEL = "deepseek-chat"
LLM_TEMPERATURE = 0.7
LLM_MAX_TOKENS = 1024
LLM_TIMEOUT = float(os.getenv("LLM_TIMEOUT", "30"))            # 单次请求总超时（秒）
LLM_CONNECT_TIMEOUT = float(os.getenv("LLM_CONNECT_TIMEOUT", "5"))  # 连接超时（秒），断网快速失败
LLM_MAX_RETRIES = int(os.getenv("LLM_MAX_RETRIES", "0"))       # 失败不重试，直接走 Mock 降级
