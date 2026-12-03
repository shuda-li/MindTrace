"""播种 RAG 知识库 —— 将 rag_knowledge.json 向量化写入 ChromaDB"""
import sys
import os
import json
import logging

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def seed_rag():
    """读取 JSON 知识库并写入 ChromaDB"""
    json_path = os.path.join(os.path.dirname(__file__), "rag_knowledge.json")

    if not os.path.exists(json_path):
        logger.error(f"知识库文件不存在: {json_path}")
        return

    with open(json_path, "r", encoding="utf-8") as f:
        documents = json.load(f)

    logger.info(f"读取到 {len(documents)} 条知识库文档")

    # 延迟导入（避免在无依赖时阻塞）
    from services.rag_service import get_rag_service

    rag = get_rag_service()
    count = rag.add_documents(documents)
    logger.info(f"写入完成：新增 {count} 条，总计 {rag.count()} 条")


if __name__ == "__main__":
    seed_rag()
