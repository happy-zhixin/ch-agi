"""
Ch AGI · 期末复习 AI 私人导师 — 真实文档解析与混合 RAG 检索引擎
支持 PDF / Markdown / TXT 逐页解析、滑窗切片、以及中英文混合 BM25 精准召回。
"""
from __future__ import annotations

import json
import math
import re
import uuid
from collections import Counter
from pathlib import Path
from typing import Any

from pypdf import PdfReader


def tokenize_zh_en(text: str) -> list[str]:
    """中英文混合分词：英文按词切分，中文提取单字 + 双字 N-gram，无需额外重型依赖。"""
    text = text.lower()
    tokens: list[str] = []
    # 英文单词与数字
    tokens.extend(re.findall(r"[a-z0-9_+#.-]{2,}", text))
    # 中文字符序列 -> 单字 + 相邻双字 (bigram)
    for seg in re.findall(r"[\u4e00-\u9fff]+", text):
        if len(seg) == 1:
            tokens.append(seg)
        else:
            for ch in seg:
                tokens.append(ch)
            for i in range(len(seg) - 1):
                tokens.append(seg[i : i + 2])
    return tokens


def chunk_text(text: str, chunk_size: int = 420, overlap: int = 80) -> list[str]:
    """按段落与句末优先切分文本，保留上下文重叠避免截断关键考点。"""
    cleaned = re.sub(r"\r\n?", "\n", text).strip()
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    if not cleaned:
        return []
    if len(cleaned) <= chunk_size:
        return [cleaned]

    chunks: list[str] = []
    start = 0
    n = len(cleaned)
    while start < n:
        end = min(start + chunk_size, n)
        if end < n:
            # 尽量在句号、换行或分号处断开
            window = cleaned[start:end]
            cut = max(
                window.rfind("\n"),
                window.rfind("。"),
                window.rfind("！"),
                window.rfind("？"),
                window.rfind(". "),
                window.rfind("；"),
            )
            if cut > int(chunk_size * 0.45):
                end = start + cut + 1
        piece = cleaned[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= n:
            break
        start = max(end - overlap, start + 1)
    return chunks


class RAGEngine:
    def __init__(self, data_file: Path) -> None:
        self.data_file = data_file
        self.data_file.parent.mkdir(parents=True, exist_ok=True)
        self.docs: list[dict[str, Any]] = []
        self.chunks: list[dict[str, Any]] = []
        self.load()

    def load(self) -> None:
        if not self.data_file.exists():
            self.docs, self.chunks = [], []
            return
        try:
            raw = json.loads(self.data_file.read_text(encoding="utf-8"))
            self.docs = raw.get("docs", [])
            self.chunks = raw.get("chunks", [])
        except Exception:
            self.docs, self.chunks = [], []

    def save(self) -> None:
        payload = {"docs": self.docs, "chunks": self.chunks}
        self.data_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    def ingest_pdf(self, filename: str, pdf_path: Path) -> dict[str, Any]:
        reader = PdfReader(str(pdf_path))
        pages: list[tuple[int, str]] = []
        for idx, page in enumerate(reader.pages, start=1):
            txt = (page.extract_text() or "").strip()
            if txt:
                pages.append((idx, txt))
        return self._add_pages(filename, pages)

    def ingest_text(self, filename: str, text: str) -> dict[str, Any]:
        return self._add_pages(filename, [(1, text)])

    def _add_pages(self, filename: str, pages: list[tuple[int, str]]) -> dict[str, Any]:
        doc_id = uuid.uuid4().hex[:10]
        new_chunks: list[dict[str, Any]] = []
        for page_num, page_text in pages:
            for sub_idx, piece in enumerate(chunk_text(page_text), start=1):
                new_chunks.append(
                    {
                        "chunk_id": f"{doc_id}_{page_num}_{sub_idx}",
                        "doc_id": doc_id,
                        "doc_name": filename,
                        "page": page_num,
                        "text": piece,
                    }
                )
        if not new_chunks:
            raise ValueError("未能从文件中提取到有效文字（若是纯扫描版图片 PDF，请先 OCR 或粘贴文字笔记）")

        doc_meta = {
            "doc_id": doc_id,
            "name": filename,
            "pages": len(pages),
            "chunk_count": len(new_chunks),
        }
        self.docs.append(doc_meta)
        self.chunks.extend(new_chunks)
        self.save()
        return doc_meta

    def delete_doc(self, doc_id: str) -> bool:
        before = len(self.docs)
        self.docs = [d for d in self.docs if d["doc_id"] != doc_id]
        self.chunks = [c for c in self.chunks if c["doc_id"] != doc_id]
        if len(self.docs) != before:
            self.save()
            return True
        return False

    def search(self, query: str, top_k: int = 4) -> list[dict[str, Any]]:
        """BM25 相关性检索，返回最相关的课件切片及出处页码。"""
        if not self.chunks:
            return []
        q_tokens = tokenize_zh_en(query)
        if not q_tokens:
            return [dict(c, score=1.0) for c in self.chunks[:top_k]]

        doc_tokens = [tokenize_zh_en(c["text"]) for c in self.chunks]
        n_docs = len(doc_tokens)
        avg_dl = sum(len(t) for t in doc_tokens) / max(n_docs, 1)

        df: Counter[str] = Counter()
        for toks in doc_tokens:
            for tok in set(toks):
                df[tok] += 1

        k1 = 1.5
        b = 0.75
        scored: list[tuple[float, dict[str, Any]]] = []
        for chunk, toks in zip(self.chunks, doc_tokens):
            tf = Counter(toks)
            dl = len(toks)
            score = 0.0
            for qt in q_tokens:
                if qt not in tf:
                    continue
                idf = math.log(1 + (n_docs - df[qt] + 0.5) / (df[qt] + 0.5))
                freq = tf[qt]
                # 给双字中文词与英文关键词加权，避免单字噪声淹没
                weight = 1.8 if len(qt) >= 2 else 0.5
                score += weight * idf * (freq * (k1 + 1)) / (freq + k1 * (1 - b + b * dl / max(avg_dl, 1)))
            if score > 0:
                scored.append((score, chunk))

        scored.sort(key=lambda x: x[0], reverse=True)
        if not scored:
            # 没命中关键词时兜底返回前几个切片，方便生成整本复习提纲/出题
            return [dict(c, score=0.1) for c in self.chunks[:top_k]]
        return [dict(c, score=round(sc, 2)) for sc, c in scored[:top_k]]
