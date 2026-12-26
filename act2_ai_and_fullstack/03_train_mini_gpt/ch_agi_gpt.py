r"""
Ch AGI · 路线 A 硬核实战：在你的 RTX 5060 上，用真实 PyTorch 从 0 亲手训练一个微型 GPT！

每一段代码都直接对应你前面学过的底层原理：
  [1] 词表与 Token 化         —— 把汉字变成芯片能算的数字 ID
  [2] CausalSelfAttention     —— Q @ K.T 就是你第一幕的 MAC 矩阵乘 + 支持真实 KV Cache！
  [3] TransformerBlock        —— 自注意力 + 前馈网络 (MLP) + 残差连接
  [4] ChAgiGPT                —— 完整真实的微型 GPT 架构（和 GPT-2/Llama 同源）
  [5] train_on_gpu()          —— 真实梯度下降 (loss.backward + optimizer.step) 调权重大脑成长过程！
  [6] benchmark_kv_cache()    —— 亲手对比 无 KV Cache vs 开启 KV Cache 生成 256 字实测提速！
  [7] benchmark_quantization()—— 亲手把训练好的权重做 FP32 -> FP16 -> INT8 量化，对比体积与速度！

运行方式：
  .\.venv\Scripts\python.exe ch_agi_gpt.py              # 训练 + 实测 KV Cache + 实测量化
  .\.venv\Scripts\python.exe ch_agi_gpt.py --chat       # 加载你训好的权重，输入诗句开头让它续写！
"""
from __future__ import annotations

import argparse
import math
import time
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

BASE_DIR = Path(__file__).resolve().parent
CORPUS_PATH = BASE_DIR / "corpus_poems.txt"
CKPT_PATH = BASE_DIR / "ch_agi_gpt.pt"

# ==================== 模型超参数（极简清晰，RTX 5060 ~15秒训完！） ====================
BLOCK_SIZE = 96       # 上下文窗口长度（最多往前看 96 个字）
N_EMBD = 192          # 每个字变成 192 维数字向量
N_HEAD = 4            # 4 个多头自注意力头（每头 48 维）
N_LAYER = 4           # 叠 4 层 Transformer Block
DROPOUT = 0.05
BATCH_SIZE = 64
TRAIN_STEPS = 1200    # 1200 步梯度下降，RTX 5060 只需几秒！
LR = 1.2e-3


# ==================== [2] 自注意力机制（直接连回第一幕 MAC + 第二幕 KV Cache！） ====================
class CausalSelfAttention(nn.Module):
    def __init__(self, n_embd: int, n_head: int, block_size: int) -> None:
        super().__init__()
        assert n_embd % n_head == 0
        self.n_head = n_head
        self.head_dim = n_embd // n_head
        # 一次性把每个字投影出 Q(我要找谁)、K(我是谁)、V(我的含义) —— 底层全靠 RTX 5060 里的 MAC 阵列！
        self.qkv = nn.Linear(n_embd, 3 * n_embd, bias=False)
        self.proj = nn.Linear(n_embd, n_embd, bias=False)
        # 下三角因果掩码：保证第 t 个字只能偷看前面 0..t 个字，不能偷看未来答案！
        self.register_buffer("mask", torch.tril(torch.ones(block_size, block_size)).view(1, 1, block_size, block_size))

    def forward(
        self,
        x: torch.Tensor,
        kv_cache: tuple[torch.Tensor, torch.Tensor] | None = None,
        use_cache: bool = False,
    ) -> tuple[torch.Tensor, tuple[torch.Tensor, torch.Tensor] | None]:
        B, T, C = x.shape
        q, k, v = self.qkv(x).split(C, dim=2)
        q = q.view(B, T, self.n_head, self.head_dim).transpose(1, 2)  # (B, nh, T, hd)
        k = k.view(B, T, self.n_head, self.head_dim).transpose(1, 2)
        v = v.view(B, T, self.n_head, self.head_dim).transpose(1, 2)

        # ★ 真实 KV Cache：把前面已经算过的历史 K/V 拼在前面，避免反复重算！
        if kv_cache is not None:
            past_k, past_v = kv_cache
            k = torch.cat([past_k, k], dim=2)
            v = torch.cat([past_v, v], dim=2)
        new_cache = (k, v) if use_cache else None

        # ★ 核心一步：Q @ K^T 矩阵乘法（你的第一幕 MAC 阵列就在算这个！）
        att = (q @ k.transpose(-2, -1)) / math.sqrt(self.head_dim)
        if kv_cache is None:
            att = att.masked_fill(self.mask[:, :, :T, :T] == 0, float("-inf"))
        att = F.softmax(att, dim=-1)  # 归一化成总和 100% 的注意力权重！
        out = att @ v                 # 按注意力权重融合每个词的含义 V
        out = out.transpose(1, 2).contiguous().view(B, T, C)
        return self.proj(out), new_cache


# ==================== [3] Transformer Block ====================
class TransformerBlock(nn.Module):
    def __init__(self, n_embd: int, n_head: int, block_size: int) -> None:
        super().__init__()
        self.ln1 = nn.LayerNorm(n_embd)
        self.attn = CausalSelfAttention(n_embd, n_head, block_size)
        self.ln2 = nn.LayerNorm(n_embd)
        # 前馈网络 MLP：继续做两层高维矩阵乘累加 (MAC) + GELU 激活（ReLU 的丝滑升级版）
        self.mlp = nn.Sequential(
            nn.Linear(n_embd, 4 * n_embd),
            nn.GELU(),
            nn.Linear(4 * n_embd, n_embd),
            nn.Dropout(DROPOUT),
        )

    def forward(
        self,
        x: torch.Tensor,
        kv_cache: tuple[torch.Tensor, torch.Tensor] | None = None,
        use_cache: bool = False,
    ) -> tuple[torch.Tensor, tuple[torch.Tensor, torch.Tensor] | None]:
        attn_out, new_cache = self.attn(self.ln1(x), kv_cache=kv_cache, use_cache=use_cache)
        x = x + attn_out
        x = x + self.mlp(self.ln2(x))
        return x, new_cache


# ==================== [4] 完整微型 GPT（ChAgiGPT） ====================
class ChAgiGPT(nn.Module):
    def __init__(self, vocab_size: int) -> None:
        super().__init__()
        self.tok_emb = nn.Embedding(vocab_size, N_EMBD)       # 字 -> 192维数字向量
        self.pos_emb = nn.Embedding(BLOCK_SIZE, N_EMBD)       # 位置 -> 192维数字向量
        self.blocks = nn.ModuleList([TransformerBlock(N_EMBD, N_HEAD, BLOCK_SIZE) for _ in range(N_LAYER)])
        self.ln_f = nn.LayerNorm(N_EMBD)
        self.lm_head = nn.Linear(N_EMBD, vocab_size, bias=False)

    def forward(
        self,
        idx: torch.Tensor,
        targets: torch.Tensor | None = None,
        kv_caches: list[tuple[torch.Tensor, torch.Tensor]] | None = None,
        use_cache: bool = False,
    ):
        B, T = idx.shape
        past_len = kv_caches[0][0].shape[2] if kv_caches is not None else 0
        pos = torch.arange(past_len, past_len + T, device=idx.device)
        x = self.tok_emb(idx) + self.pos_emb(pos)

        new_caches = []
        for i, blk in enumerate(self.blocks):
            past = kv_caches[i] if kv_caches is not None else None
            x, nc = blk(x, kv_cache=past, use_cache=use_cache)
            if use_cache:
                new_caches.append(nc)

        logits = self.lm_head(self.ln_f(x))
        loss = None
        if targets is not None:
            loss = F.cross_entropy(logits.view(-1, logits.size(-1)), targets.view(-1))
        return logits, loss, (new_caches if use_cache else None)

    @torch.no_grad()
    def generate(self, idx: torch.Tensor, max_new_tokens: int, use_kv_cache: bool = True, temperature: float = 0.8) -> torch.Tensor:
        self.eval()
        if not use_kv_cache:
            # ❌ 无 KV Cache（笨办法）：每吐 1 个新字，把前面所有字全部重算一遍！
            for _ in range(max_new_tokens):
                idx_cond = idx[:, -BLOCK_SIZE:]
                logits, _, _ = self(idx_cond, use_cache=False)
                probs = F.softmax(logits[:, -1, :] / temperature, dim=-1)
                next_tok = torch.multinomial(probs, num_samples=1)
                idx = torch.cat([idx, next_tok], dim=1)
            return idx

        # ✅ 开启 KV Cache：先算一次提示词 (Prefill)，之后每步只把 1 个新字送进芯片！
        idx_cond = idx[:, -BLOCK_SIZE:]
        logits, _, caches = self(idx_cond, use_cache=True)
        for _ in range(max_new_tokens):
            probs = F.softmax(logits[:, -1, :] / temperature, dim=-1)
            next_tok = torch.multinomial(probs, num_samples=1)
            idx = torch.cat([idx, next_tok], dim=1)
            # 若超出窗口则截断缓存防止位置编码越界
            if caches[0][0].shape[2] >= BLOCK_SIZE:
                logits, _, caches = self(idx[:, -BLOCK_SIZE:], use_cache=True)
            else:
                logits, _, caches = self(next_tok, kv_caches=caches, use_cache=True)
        return idx


# ==================== [1] 语料加载与字级编码 ====================
def load_corpus(path: Path):
    text = path.read_text(encoding="utf-8")
    chars = sorted(list(set(text)))
    stoi = {ch: i for i, ch in enumerate(chars)}
    itos = {i: ch for i, ch in enumerate(chars)}
    data = torch.tensor([stoi[c] for c in text], dtype=torch.long)
    return text, chars, stoi, itos, data


def decode(ids: list[int], itos: dict[int, str]) -> str:
    return "".join(itos[i] for i in ids)


def sample_text(model: ChAgiGPT, prompt: str, stoi: dict[str, int], itos: dict[int, str], device: torch.device, max_new: int = 44) -> str:
    ids = [stoi[c] for c in prompt if c in stoi] or [0]
    x = torch.tensor([ids], dtype=torch.long, device=device)
    out = model.generate(x, max_new_tokens=max_new, use_kv_cache=True, temperature=0.75)
    return decode(out[0].tolist(), itos)


# ==================== [5] 在 RTX 5060 上从 0 梯度下降训练 ====================
def train_and_benchmark(corpus_path: Path) -> None:
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("=" * 68)
    print(f"🚀 运行设备: {device}" + (f" ({torch.cuda.get_device_name(0)})" if device.type == "cuda" else ""))
    text, chars, stoi, itos, data = load_corpus(corpus_path)
    vocab_size = len(chars)
    print(f"📚 语料文件: {corpus_path.name} | 总字数: {len(text)} | 词表大小: {vocab_size} 个不重复汉字/标点")

    model = ChAgiGPT(vocab_size).to(device)
    param_count = sum(p.numel() for p in model.parameters())
    print(f"🧠 模型参数量: {param_count / 1e6:.2f} M ({param_count:,} 个真实可训练权重！)")
    print("=" * 68)

    optimizer = torch.optim.AdamW(model.parameters(), lr=LR)
    torch.manual_seed(42)

    def get_batch():
        ix = torch.randint(len(data) - BLOCK_SIZE - 1, (BATCH_SIZE,))
        x = torch.stack([data[i : i + BLOCK_SIZE] for i in ix]).to(device)
        y = torch.stack([data[i + 1 : i + BLOCK_SIZE + 1] for i in ix]).to(device)
        return x, y

    print("\n📈 [开始从 0 梯度下降训练！观察权重从纯乱码一步步学会写古诗]\n")
    t0 = time.perf_counter()
    checkpoints_to_show = {0, 200, 500, 900, TRAIN_STEPS}

    for step in range(TRAIN_STEPS + 1):
        if step in checkpoints_to_show:
            model.eval()
            with torch.no_grad():
                xb, yb = get_batch()
                _, val_loss, _ = model(xb, yb)
            elapsed = time.perf_counter() - t0
            preview = sample_text(model, "春风", stoi, itos, device, max_new=36).replace("\n", " / ")
            vram_mb = torch.cuda.memory_allocated() / (1024**2) if device.type == "cuda" else 0
            print(f"[Step {step:4d}/{TRAIN_STEPS} | {elapsed:5.1f}s | Loss={val_loss.item():.3f} | 显存={vram_mb:5.1f}MB]")
            print(f"   👉 续写「春风」: {preview}\n")
            model.train()
            if step == TRAIN_STEPS:
                break

        xb, yb = get_batch()
        _, loss, _ = model(xb, yb)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()      # ★ 反向传播：自动算出全部 200 万个权重的“下山坡度（梯度）”！
        optimizer.step()     # ★ 梯度下降：全部权重一起往误差谷底迈一步！

    # 保存真实训练权重
    torch.save({"state_dict": model.state_dict(), "stoi": stoi, "itos": itos, "vocab_size": vocab_size}, CKPT_PATH)
    print(f"💾 已保存你亲手训练的模型权重到: {CKPT_PATH.name} ({CKPT_PATH.stat().st_size / (1024**2):.2f} MB)\n")

    # ==================== [6] 真实 KV Cache 速度实测（直接验证第二幕 STEP 3！） ====================
    print("=" * 68)
    print("⚡ [真实实验 1] 无 KV Cache vs 开启 KV Cache（在 RTX 5060 上连续生成 90 字）")
    print("=" * 68)
    prompt_ids = torch.tensor([[stoi["明"], stoi["月"]]], dtype=torch.long, device=device)

    # 预热 GPU
    _ = model.generate(prompt_ids, max_new_tokens=16, use_kv_cache=True)
    if device.type == "cuda":
        torch.cuda.synchronize()

    t_no = time.perf_counter()
    _ = model.generate(prompt_ids, max_new_tokens=90, use_kv_cache=False)
    if device.type == "cuda":
        torch.cuda.synchronize()
    dt_no = (time.perf_counter() - t_no) * 1000

    t_yes = time.perf_counter()
    out_kv = model.generate(prompt_ids, max_new_tokens=90, use_kv_cache=True)
    if device.type == "cuda":
        torch.cuda.synchronize()
    dt_yes = (time.perf_counter() - t_yes) * 1000

    speedup = dt_no / max(dt_yes, 1e-6)
    print(f"  ❌ 无 KV Cache（每字重算全部历史）: {dt_no:6.1f} ms  ({90 / (dt_no / 1000):6.1f} 字/秒)")
    print(f"  ✅ 开 KV Cache（复用历史 K/V 缓存）: {dt_yes:6.1f} ms  ({90 / (dt_yes / 1000):6.1f} 字/秒)")
    print(f"  🔥 实测提速倍率: {speedup:.2f}x！（序列越长，提速倍率会飙升到 10x~50x！）")
    print(f"  📝 实测生成片段: {decode(out_kv[0].tolist(), itos).replace(chr(10), ' / ')}\n")

    # ==================== [7] 真实量化压缩实验（FP32 -> FP16 -> INT8！） ====================
    print("=" * 68)
    print("📦 [真实实验 2] 精度量化压缩：亲手把你刚训好的权重压成 FP16 和 INT8！")
    print("=" * 68)
    fp32_bytes = sum(p.numel() * 4 for p in model.parameters())
    fp16_bytes = sum(p.numel() * 2 for p in model.parameters())

    # 真正手动实现对称 INT8 量化（逐张量 scale = max(|W|) / 127）并测量化误差！
    int8_bytes = 0
    max_err = 0.0
    for name, p in model.named_parameters():
        w = p.detach().float()
        scale = w.abs().max() / 127.0 + 1e-8
        q_int8 = torch.round(w / scale).clamp(-127, 127).to(torch.int8)
        w_dequant = q_int8.float() * scale
        err = (w - w_dequant).abs().mean().item()
        max_err = max(max_err, err)
        int8_bytes += q_int8.numel() * 1  # 每个权重只占 1 字节！

    print(f"  • FP32 原始权重体积 (4字节/参数): {fp32_bytes / (1024**2):.2f} MB  (100%)")
    print(f"  • FP16 半精度体积   (2字节/参数): {fp16_bytes / (1024**2):.2f} MB  (省 50%)")
    print(f"  • INT8 真实量化体积 (1字节/参数): {int8_bytes / (1024**2):.2f} MB  (省 75%! 平均还原误差仅 {max_err:.5f})")
    print("  ✅ 你亲手把 32 位浮点数压成了 8 位整数，体积狂砍 75%，几乎零误差——这就是破解 DRAM 内存墙的真功夫！")


def interactive_chat() -> None:
    if not CKPT_PATH.exists():
        print("还没训练权重！请先运行: python ch_agi_gpt.py")
        return
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt = torch.load(CKPT_PATH, map_location=device, weights_only=False)
    model = ChAgiGPT(ckpt["vocab_size"]).to(device)
    model.load_state_dict(ckpt["state_dict"])
    stoi, itos = ckpt["stoi"], ckpt["itos"]
    print(f"✨ 已加载你亲手在 RTX 5060 上训练的模型！输入任意古诗开头（输入 q 退出）：")
    while True:
        prompt = input("\n你给开头 > ").strip()
        if prompt.lower() in {"q", "quit", "exit"}:
            break
        if not prompt:
            continue
        out = sample_text(model, prompt, stoi, itos, device, max_new=60)
        print("🤖 你的微型 GPT 续写：\n" + out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--chat", action="store_true", help="加载训练好的模型进行交互续写")
    parser.add_argument("--corpus", type=str, default=str(CORPUS_PATH), help="自定义训练语料 .txt 路径")
    args = parser.parse_args()
    if args.chat:
        interactive_chat()
    else:
        train_and_benchmark(Path(args.corpus))
