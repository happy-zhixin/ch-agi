# Ch AGI · 从 1 个与非门到真实 AI 全栈工程

> **以用促学，软硬贯通**：从 0 基础点亮第 1 个与非门（NAND）起步，亲手推演出 AI 芯片核心（MAC、SRAM 内存墙、2×2 脉动阵列、真实 Verilog 硬件仿真、嘉立创 70×45mm 实体贴片 PCB），再一路打通大模型内核（梯度下降、Self-Attention、KV Cache & INT4 量化）、GitHub 公网部署与真实 RAG AI 应用开发。

🌐 **在线交互体验主页**：部署至 GitHub Pages 后直接打开即可在浏览器里玩 3D PCB 数字孪生与全部交互实验室！

---

## 第一幕：亲手拆穿 AI 芯片黑盒（`act1_chip_sim/`）

| 阶段 | 项目 | 核心技术栈 |
| :--- | :--- | :--- |
| **Lab 01** | 亲手连线造芯片（NAND → 半加器 → 1-Bit MAC） | HTML5 / Canvas / Three.js / Python |
| **Lab 02** | 时钟、寄存器与 DRAM 内存墙实测（3.8x 提速） | 交互式硬件时序与能耗对比 |
| **Lab 03** | 2×2 Mini-TPU 脉动阵列 + 4 行 ISA 指令集 | Google TPU 权重驻留脉动流 |
| **Lab 04** | 芯片设计到 EUV 流片全流程 + 4×4 图像识别实跑 | RTL → 网表 → 版图 → CoWoS 封装 |
| **Lab 05** | 真实数字电路仿真与纳秒波形验证（4/4 PASS） | Icarus Verilog (`iverilog` + `vvp`) + GTKWave |
| **Lab 06** | **实体硬件板《Ch AGI · 1-Bit MAC v1.0》** | 嘉立创 EDA 专业版（DRC 0 错）+ 1:1 3D 交互数字孪生 + 4 板 2×2 3D 脉动流 |

---

## 第二幕：AI 大模型内核 + 全栈工程与真实应用（`act2_ai_and_fullstack/`）

- **Lab 01 · AI 大模型内核实验室**：梯度下降调权重、Self-Attention 自注意力（`Q×K` 连回 MAC）、KV Cache 与 INT4 量化实测。
- **Lab 02 · 真实 AI 应用《期末复习 AI 私人导师》**：Python `FastAPI` + PDF 解析 + 真实 RAG 检索 + Ollama 本地 INT4 量化大模型 / 云端兼容 API（开发中）。

---

## 本地一键运行

```bash
# 在项目根目录启动静态演示服务
python -m http.server 8767 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8767/
```
加油加油