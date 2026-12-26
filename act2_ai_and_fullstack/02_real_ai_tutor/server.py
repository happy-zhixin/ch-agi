"""
Ch AGI · 期末复习 AI 私人导师 — 真实 FastAPI 全栈后端
支持：
1. 真实 PDF / MD / TXT 课件解析与混合 BM25 RAG 精准检索
2. 本地 Ollama (INT4 量化模型，直跑 RTX 5060 GPU) + 任意 OpenAI 兼容云端 API (DeepSeek/通义/Gemini/OpenAI)
3. SSE 实时流式输出 + 实时 nvidia-smi 显卡显存监控
"""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path
from typing import Any, AsyncIterator

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from rag_engine import RAGEngine

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOAD_DIR = BASE_DIR / "uploads"
STATIC_DIR = BASE_DIR / "static"
DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

rag = RAGEngine(DATA_DIR / "knowledge_base.json")
app = FastAPI(title="Ch AGI · 期末复习 AI 私人导师", version="1.0.0")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


class NoteInput(BaseModel):
    title: str
    content: str


class ChatRequest(BaseModel):
    question: str
    mode: str = "qa"  # qa | quiz | summary
    provider: str = "ollama"  # ollama | openai_compat
    model: str = ""
    api_base: str = ""
    api_key: str = ""
    top_k: int = 4


def get_gpu_stats() -> dict[str, Any]:
    """实时读取本机 NVIDIA 显卡显存与利用率，直观观察大模型 + KV Cache 显存占用。"""
    try:
        out = subprocess.check_output(
            [
                "nvidia-smi",
                "--query-gpu=name,memory.used,memory.total,utilization.gpu",
                "--format=csv,noheader,nounits",
            ],
            stderr=subprocess.DEVNULL,
            timeout=2,
            text=True,
        ).strip()
        if not out:
            return {"available": False}
        line = out.splitlines()[0]
        parts = [p.strip() for p in line.split(",")]
        return {
            "available": True,
            "name": parts[0],
            "vram_used_mb": int(parts[1]),
            "vram_total_mb": int(parts[2]),
            "gpu_util": int(parts[3]),
        }
    except Exception:
        return {"available": False}


async def get_ollama_models(base_url: str = "http://127.0.0.1:11434") -> dict[str, Any]:
    try:
        async with httpx.AsyncClient(timeout=2.5, trust_env=False) as client:
            r = await client.get(f"{base_url.rstrip('/')}/api/tags")
            r.raise_for_status()
            data = r.json()
            models = [
                {
                    "name": m["name"],
                    "size_gb": round(m.get("size", 0) / (1024**3), 2),
                }
                for m in data.get("models", [])
            ]
            return {"running": True, "models": models}
    except Exception as e:
        return {"running": False, "models": [], "error": str(e)}


def build_rag_messages(question: str, mode: str, hits: list[dict[str, Any]]) -> list[dict[str, str]]:
    context_blocks = []
    for idx, h in enumerate(hits, start=1):
        context_blocks.append(f"【参考片段 {idx} | 来源：{h['doc_name']} 第 {h['page']} 页】\n{h['text']}")
    context_text = "\n\n".join(context_blocks) if context_blocks else "（当前知识库为空，尚未上传课件）"

    if mode == "quiz":
        system_prompt = (
            "你是一位严格且幽默的大学期末复习 AI 私人导师。请严格基于【参考课件片段】出 3 道高质量期末模拟题"
            "（1 道选择题 + 1 道简答题 + 1 道核心概念辨析题）。\n"
            "要求：\n"
            "1. 每道题后用清晰的「参考答案与解析」给出解答，并明确标注出处（如 `[文件名 · 第X页]`）；\n"
            "2. 禁止编造课件里没有的考点；\n"
            "3. 用清晰 Markdown 排版，重点加粗。"
        )
        user_prompt = f"【出题范围 / 主题】：{question or '根据当前课件核心重点出题'}\n\n【参考课件片段】：\n{context_text}"
    elif mode == "summary":
        system_prompt = (
            "你是一位擅长把厚教材浓缩成「1 页考前救命小抄」的大学期末复习 AI 导师。\n"
            "请严格基于【参考课件片段】整理一份结构化复习提纲：\n"
            "1. 核心高频考点（每条 1~2 句大白话讲透，并标出处 `[文件名 · 第X页]`）；\n"
            "2. 最容易记混的 2~3 个易错对比点；\n"
            "3. 一句考前记忆口诀。"
        )
        user_prompt = f"【需要整理的主题】：{question or '整份课件核心复习提纲'}\n\n【参考课件片段】：\n{context_text}"
    else:
        system_prompt = (
            "你是一位专业、亲切、直击核心的大学期末复习 AI 私人导师。\n"
            "核心原则（防幻觉铁律）：\n"
            "1. 必须优先依据【参考课件片段】回答问题，并在关键结论后标注来源 `[文件名 · 第X页]`；\n"
            "2. 如果课件片段里没有提到答案，必须诚实说明「当前上传的课件中未找到直接依据」，再补充你的通用理解；\n"
            "3. 讲解尽量用生活类比 + 清晰分点，让同学 30 秒听懂。"
        )
        user_prompt = f"【学生提问】：{question}\n\n【参考课件片段】：\n{context_text}"

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]


@app.get("/")
async def root_page() -> FileResponse:
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/api/status")
async def api_status() -> dict[str, Any]:
    ollama_info = await get_ollama_models()
    gpu = get_gpu_stats()
    return {
        "ollama": ollama_info,
        "gpu": gpu,
        "doc_count": len(rag.docs),
        "chunk_count": len(rag.chunks),
    }


@app.get("/api/docs")
async def list_docs() -> dict[str, Any]:
    return {"docs": rag.docs, "total_chunks": len(rag.chunks)}


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)) -> dict[str, Any]:
    name = file.filename or "untitled.txt"
    suffix = Path(name).suffix.lower()
    if suffix not in {".pdf", ".txt", ".md"}:
        raise HTTPException(status_code=400, detail="目前支持上传 .pdf / .md / .txt 文件")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="文件内容为空")

    try:
        if suffix == ".pdf":
            save_path = UPLOAD_DIR / f"{os.urandom(4).hex()}_{Path(name).name}"
            save_path.write_bytes(content)
            meta = rag.ingest_pdf(name, save_path)
        else:
            text = content.decode("utf-8", errors="replace")
            meta = rag.ingest_text(name, text)
        return {"ok": True, "doc": meta}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/note")
async def add_note(note: NoteInput) -> dict[str, Any]:
    if not note.content.strip():
        raise HTTPException(status_code=400, detail="笔记内容不能为空")
    try:
        meta = rag.ingest_text(note.title.strip() or "手动粘贴笔记.md", note.content)
        return {"ok": True, "doc": meta}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/load-demo")
async def load_demo_notes() -> dict[str, Any]:
    """一键导入 Ch AGI 真实学习笔记作为演示知识库，方便零门槛体验 RAG。"""
    demo_path = BASE_DIR.parent.parent / "act1_chip_sim" / "ACT1_SUMMARY.md"
    if demo_path.exists():
        text = demo_path.read_text(encoding="utf-8")
        name = "Ch_AGI_第一幕复习笔记.md"
    else:
        text = (
            "1. MAC 单元执行 (X * W) + ACC，是 AI 芯片最小计算核心。\n"
            "2. DRAM 内存墙：片外显存搬运比片内计算慢几十倍，需要用 SRAM 缓存权重。\n"
            "3. 脉动阵列：权重驻留原地不动，输入右传，部分和下流。\n"
            "4. Transformer 自注意力：通过 Q*K 矩阵乘法算出词与词的注意力权重。\n"
            "5. KV Cache 缓存历史 K/V 避免重复计算，INT4 量化压缩体积 75% 缓解内存墙。"
        )
        name = "AI硬件与大模型复习要点.md"
    meta = rag.ingest_text(name, text)
    return {"ok": True, "doc": meta}


@app.delete("/api/docs/{doc_id}")
async def remove_doc(doc_id: str) -> dict[str, Any]:
    ok = rag.delete_doc(doc_id)
    if not ok:
        raise HTTPException(status_code=404, detail="文档不存在")
    return {"ok": True}


@app.post("/api/chat")
async def chat_stream(req: ChatRequest) -> StreamingResponse:
    hits = rag.search(req.question or "核心重点 考点 总结", top_k=max(1, min(req.top_k, 8)))
    messages = build_rag_messages(req.question, req.mode, hits)

    async def event_gen() -> AsyncIterator[str]:
        # 先把真实 RAG 召回的原文片段和出处推给前端展示
        yield f"data: {json.dumps({'type': 'sources', 'sources': hits}, ensure_ascii=False)}\n\n"

        try:
            if req.provider == "ollama":
                base = (req.api_base or "http://127.0.0.1:11434").rstrip("/")
                model = req.model.strip()
                if not model:
                    info = await get_ollama_models(base)
                    if not info["running"] or not info["models"]:
                        yield f"data: {json.dumps({'type': 'error', 'message': '本地 Ollama 未运行或尚未下载模型（请等待模型拉取完成，或切换到云端 API）'}, ensure_ascii=False)}\n\n"
                        return
                    model = info["models"][0]["name"]

                yield f"data: {json.dumps({'type': 'meta', 'provider': 'Ollama 本地 INT4', 'model': model}, ensure_ascii=False)}\n\n"
                async with httpx.AsyncClient(timeout=180.0, trust_env=False) as client:
                    async with client.stream(
                        "POST",
                        f"{base}/api/chat",
                        json={"model": model, "messages": messages, "stream": True},
                    ) as resp:
                        if resp.status_code != 200:
                            err_txt = (await resp.aread()).decode("utf-8", errors="replace")
                            yield f"data: {json.dumps({'type': 'error', 'message': f'Ollama 返回错误 ({resp.status_code}): {err_txt[:200]}'}, ensure_ascii=False)}\n\n"
                            return
                        async for line in resp.aiter_lines():
                            if not line.strip():
                                continue
                            chunk = json.loads(line)
                            delta = chunk.get("message", {}).get("content", "")
                            if delta:
                                yield f"data: {json.dumps({'type': 'token', 'text': delta}, ensure_ascii=False)}\n\n"
                            if chunk.get("done"):
                                eval_count = chunk.get("eval_count", 0)
                                eval_ns = chunk.get("eval_duration", 0)
                                tps = round(eval_count / (eval_ns / 1e9), 1) if eval_ns > 0 else None
                                yield f"data: {json.dumps({'type': 'done', 'tokens': eval_count, 'tps': tps, 'gpu': get_gpu_stats()}, ensure_ascii=False)}\n\n"
            else:
                # 兼容 DeepSeek / 通义千问 / Gemini OpenAI Endpoint / OpenAI
                base = (req.api_base or "https://api.deepseek.com/v1").rstrip("/")
                key = req.api_key.strip() or os.environ.get("OPENAI_API_KEY", "")
                model = req.model.strip() or "deepseek-chat"
                if not key:
                    yield f"data: {json.dumps({'type': 'error', 'message': '请先在右上角「模型设置」中填入云端 API Key，或切换回免费的本地 Ollama！'}, ensure_ascii=False)}\n\n"
                    return
                yield f"data: {json.dumps({'type': 'meta', 'provider': '云端 API', 'model': model}, ensure_ascii=False)}\n\n"
                async with httpx.AsyncClient(timeout=120.0) as client:
                    async with client.stream(
                        "POST",
                        f"{base}/chat/completions",
                        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                        json={"model": model, "messages": messages, "stream": True},
                    ) as resp:
                        if resp.status_code != 200:
                            err_txt = (await resp.aread()).decode("utf-8", errors="replace")
                            yield f"data: {json.dumps({'type': 'error', 'message': f'云端 API 错误 ({resp.status_code}): {err_txt[:240]}'}, ensure_ascii=False)}\n\n"
                            return
                        async for line in resp.aiter_lines():
                            if not line.startswith("data:"):
                                continue
                            payload = line[5:].strip()
                            if payload == "[DONE]":
                                yield f"data: {json.dumps({'type': 'done', 'gpu': get_gpu_stats()}, ensure_ascii=False)}\n\n"
                                break
                            obj = json.loads(payload)
                            delta = obj.get("choices", [{}])[0].get("delta", {}).get("content", "")
                            if delta:
                                yield f"data: {json.dumps({'type': 'token', 'text': delta}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'message': f'调用异常：{e}'}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_gen(), media_type="text/event-stream")
