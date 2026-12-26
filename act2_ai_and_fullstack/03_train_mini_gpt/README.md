# 第二幕 · 路线 A：在 RTX 5060 上用真 PyTorch 从 0 训练自己的微型 GPT

这里没有任何套壳、没有任何黑盒——整个完整的 GPT 模型 + 训练 + KV Cache + INT8 量化全部浓缩在 `ch_agi_gpt.py` 里，每一块代码都一一对应你前面学过的底层知识：

| 代码位置 | 对应的你学过的底层原理 |
| :--- | :--- |
| `self.qkv(x)` & `q @ k.transpose(-2, -1)` | **第一幕 MAC 矩阵乘法** + **第二幕 Self-Attention 自注意力** |
| `loss.backward()` + `optimizer.step()` | **第二幕梯度下降**（自动计算全部 200 万个权重的下山坡度并更新） |
| `kv_cache` + `torch.cat([past_k, k])` | **第二幕 KV Cache**（复用历史 K/V 避免重复算，实测直接提速！） |
| `q_int8 = round(w / scale)` | **第二幕精度量化**（把 32 位权重压成 8 位整数，体积狂砍 75% 缓解 DRAM 内存墙！） |

## 运行方式

```powershell
# 1. 在 RTX 5060 上从 0 训练 + 实测 KV Cache 提速 + 实测 INT8 量化
.\.venv\Scripts\python.exe ch_agi_gpt.py

# 2. 用你亲手训出来的模型交互续写古诗
.\.venv\Scripts\python.exe ch_agi_gpt.py --chat

# 3. 换任何你喜欢的中文小说/笔记 .txt 语料重新训练（只需十几秒！）
.\.venv\Scripts\python.exe ch_agi_gpt.py --corpus "你的小说.txt"
```
