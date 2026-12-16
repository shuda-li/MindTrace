"""RAG 检索服务 —— ChromaDB 文档库 + TF-IDF 语义检索（纯 Python，零模型依赖）"""
import json
import logging
import os
import math
from pathlib import Path
from typing import Optional

from config import CHROMA_PERSIST_DIR, RAG_TOP_K

logger = logging.getLogger(__name__)

_rag_instance: Optional["RAGService"] = None


def get_rag_service() -> "RAGService":
    global _rag_instance
    if _rag_instance is None:
        _rag_instance = RAGService()
    return _rag_instance


class RAGService:
    """
    RAG 检索服务。

    检索策略：TF-IDF 余弦相似度（纯 Python，无需 PyTorch/ONNX/API）。
    153 条文档的规模下，TF-IDF 效果很好，毫秒级响应。
    """

    def __init__(self):
        self._client = None
        self._collection = None
        self._initialized = False
        # TF-IDF 内存索引
        self._docs: list[dict] = []         # 原始文档列表
        self._idf: dict[str, float] = {}    # 逆文档频率
        self._doc_vectors: list[dict] = []  # 每篇文档的 TF-IDF 向量

    def _lazy_init(self):
        if self._initialized:
            return

        # 1. 加载 JSON 知识库
        seed_path = Path(__file__).parent.parent / "scripts" / "rag_knowledge.json"
        if seed_path.exists():
            with open(seed_path, "r", encoding="utf-8") as f:
                self._docs = json.load(f)
            logger.info(f"知识库已加载: {len(self._docs)} 篇文档")
            self._build_index()
        else:
            logger.warning(f"知识库文件不存在: {seed_path}")

        # 2. 初始化 ChromaDB（用于持久化存储，非必需）
        try:
            import chromadb
            persist_path = os.path.abspath(CHROMA_PERSIST_DIR)
            os.makedirs(persist_path, exist_ok=True)
            self._client = chromadb.PersistentClient(path=persist_path)
            self._collection = self._client.get_or_create_collection(
                name="mindtrace_psychology",
                metadata={"description": "心迹心理学知识库"},
            )
            logger.info(f"ChromaDB 已连接，文档数: {self._collection.count()}")
        except Exception as e:
            logger.warning(f"ChromaDB 不可用（不影响 RAG）: {e}")

        self._initialized = True

    # ============ TF-IDF 索引构建 ============

    def _tokenize(self, text: str) -> list[str]:
        """中文分词：以单个汉字 + 双字组合 + 标点分隔词为 token"""
        tokens = []
        # 按标点和空格切分
        import re
        words = re.split(r'[，。！？、；：""\'\'（）\\s]+', text)
        for word in words:
            if not word:
                continue
            # 双字组合
            for i in range(len(word) - 1):
                tokens.append(word[i:i + 2])
            # 单字
            for ch in word:
                tokens.append(ch)
        return tokens

    def _build_index(self):
        """构建 TF-IDF 索引"""
        # 计算文档频率
        df = {}  # term -> document count
        doc_term_counts = []

        for doc in self._docs:
            text = doc.get("content", "")
            tags = " ".join(doc.get("emotion_tags", []))
            combined = text + " " + tags
            tokens = self._tokenize(combined)

            # 去重计数（对 DF）
            unique_tokens = set(tokens)
            for t in unique_tokens:
                df[t] = df.get(t, 0) + 1

            # 词频计数（对 TF）
            tf = {}
            for t in tokens:
                tf[t] = tf.get(t, 0) + 1
            doc_term_counts.append(tf)

        # 计算 IDF
        N = len(self._docs)
        self._idf = {t: math.log((N + 1) / (c + 1)) + 1 for t, c in df.items()}

        # 计算每篇文档的 TF-IDF 向量
        self._doc_vectors = []
        for tf in doc_term_counts:
            vec = {}
            for t, count in tf.items():
                vec[t] = count * self._idf.get(t, 0)
            # L2 归一化
            norm = math.sqrt(sum(v * v for v in vec.values()))
            if norm > 0:
                vec = {k: v / norm for k, v in vec.items()}
            self._doc_vectors.append(vec)

        logger.info(f"TF-IDF 索引构建完成: {len(self._idf)} 个词, {N} 篇文档")

    # ============ 公开接口 ============

    def search_rag(self, emotion_tags: list[str], top_k: int = None) -> list[dict]:
        """
        根据情绪标签检索相关心理学支持内容。

        Args:
            emotion_tags: ["疲惫", "防御", "迷茫"]
            top_k: 返回条数

        Returns:
            list[dict]: [{"id": "attachment_001", "text": "...", "score": 0.42}, ...]
            无匹配结果时返回空列表 []
        """
        self._lazy_init()
        top_k = top_k or RAG_TOP_K

        if not self._docs:
            return []

        if not emotion_tags:
            import random
            sample = random.sample(self._docs, min(top_k, len(self._docs)))
            return [
                {"id": d.get("id", ""), "text": d.get("content", ""), "score": 0.0}
                for d in sample
            ]

        # 1. 计算查询向量
        query = " ".join(emotion_tags)
        query_tokens = self._tokenize(query)
        query_tf = {}
        for t in query_tokens:
            query_tf[t] = query_tf.get(t, 0) + 1

        query_vec = {}
        for t, count in query_tf.items():
            if t in self._idf:
                query_vec[t] = count * self._idf[t]

        norm = math.sqrt(sum(v * v for v in query_vec.values()))
        if norm > 0:
            query_vec = {k: v / norm for k, v in query_vec.items()}

        # 2. 计算余弦相似度
        scores = []
        for i, doc_vec in enumerate(self._doc_vectors):
            dot = 0.0
            for t, w in query_vec.items():
                dot += w * doc_vec.get(t, 0)
            # 额外加分：情绪标签精确匹配
            doc_tags = self._docs[i].get("emotion_tags", [])
            tag_bonus = sum(1 for t in emotion_tags if t in doc_tags) * 0.3
            scores.append((dot + tag_bonus, i))

        scores.sort(key=lambda x: x[0], reverse=True)

        results = []
        seen_ids = set()
        for score, idx in scores[:top_k]:
            if score > 0.01:  # 过滤完全不相关的结果
                doc = self._docs[idx]
                doc_id = doc.get("id", "")
                results.append({
                    "id": doc_id,
                    "text": doc.get("content", ""),
                    "score": round(float(score), 4),
                })
                seen_ids.add(doc_id)

        # 如果结果不足，用关键词兜底
        if len(results) < top_k:
            # 简单关键词补充（无相似度得分的兜底结果记 0.0）
            for doc in self._docs:
                if len(results) >= top_k:
                    break
                doc_id = doc.get("id", "")
                if doc_id in seen_ids:
                    continue
                if any(tag in doc.get("content", "") for tag in emotion_tags):
                    results.append({
                        "id": doc_id,
                        "text": doc.get("content", ""),
                        "score": 0.0,
                    })
                    seen_ids.add(doc_id)

        return results[:top_k]

    def add_documents(self, documents: list[dict]) -> int:
        """
        批量写入知识库到 ChromaDB（持久化存储）。

        注意：检索本身用的是内存 TF-IDF 索引，ChromaDB 仅作备份。
        """
        self._lazy_init()
        if self._collection is None:
            logger.warning("ChromaDB 不可用，跳过持久化写入")
            return 0

        existing = self._collection.get()
        existing_ids = set(existing.get("ids", [])) if existing else set()
        new_docs = [d for d in documents if d["id"] not in existing_ids]

        if not new_docs:
            logger.info("所有文档已存在，跳过写入")
            return 0

        ids = [d["id"] for d in new_docs]
        texts = [d["content"] for d in new_docs]
        metadatas = [
            {
                "category": d.get("category", ""),
                "emotion_tags": ",".join(d.get("emotion_tags", [])),
                "tone": d.get("tone", "gentle"),
            }
            for d in new_docs
        ]

        # 只存文本和元数据（不存向量），检索由 TF-IDF 负责
        self._collection.add(ids=ids, documents=texts, metadatas=metadatas)
        logger.info(f"ChromaDB 写入 {len(new_docs)} 条")

        # 重建 TF-IDF 索引
        self._docs.extend(new_docs)
        self._build_index()

        return len(new_docs)

    def count(self) -> int:
        self._lazy_init()
        return len(self._docs)

    # ============ 重建索引（供外部调用） ============

    def rebuild_index(self):
        """重新加载 JSON 并重建 TF-IDF 索引"""
        self._lazy_init()
        seed_path = Path(__file__).parent.parent / "scripts" / "rag_knowledge.json"
        if seed_path.exists():
            with open(seed_path, "r", encoding="utf-8") as f:
                self._docs = json.load(f)
            self._build_index()
            logger.info(f"TF-IDF 索引已重建: {len(self._docs)} 篇")
