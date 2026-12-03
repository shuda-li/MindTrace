# RAG 服务延迟导入（避免 chromadb 未安装时阻塞其他模块）
def get_rag_service():
    from services.rag_service import get_rag_service as _get
    return _get()

def RAGService():
    from services.rag_service import RAGService as _RAG
    return _RAG

from services.memory_service import get_user_memory, update_user_memory
from services.llm_service import generate_story, generate_memory_summary

__all__ = [
    "get_rag_service",
    "RAGService",
    "get_user_memory",
    "update_user_memory",
    "generate_story",
    "generate_memory_summary",
]
