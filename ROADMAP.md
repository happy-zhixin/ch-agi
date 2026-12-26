# Ch AGI · AI 全栈实战成长路线图

> 理念：**以用促学，软硬贯通，乘住时代浪潮**。
> 先破除底层黑盒（模拟迷你 AI 芯片），再吃透 AI 内核与全栈工程（大模型驾驭 + GitHub + 网络/服务器部署 + 真实应用），最终向 **FDE（前线部署工程师）** 与 **芯片软硬协同优化** 进化。

---

## 第一幕：芯片模拟初探 —— 造出「迷你 AI 芯片 v1.0」

- [x] **第 1 关：从 1 个逻辑门到 AI 芯片心脏（MAC）** — `act1_chip_sim/01_logic_and_mac/`
  - 用唯一的 `NAND` 门搭出所有基础逻辑门 → 8 位加法器 → 乘法器 → **MAC（乘累加单元）**
  - 交互式网页游戏版已上线：`act1_chip_sim/01_logic_and_mac/game/index.html`（2.0 3D 街机实验室）
  - **B 计划亲手连线造芯片版已上线**：`act1_chip_sim/01_logic_and_mac/sandbox_b/index.html`（6 关亲手搭 NOT → AND → OR → XOR → 半加器 → 1-Bit MAC AI 细胞 + 实时 3D 成型预览）
  - 统计底层门翻转次数，初识“硬件能耗与位宽溢出”
- [x] **第 2 关：时钟、寄存器与片上存储（SRAM vs DRAM）** — `act1_chip_sim/02_memory_and_clock/`
  - 极简核心 3 步交互实验已上线：`act1_chip_sim/02_memory_and_clock/index.html`
  - 理解 1-Bit 寄存器锁存记忆 → MAC 时钟反馈闭环 → 亲眼实测片外显存 DRAM 内存墙 vs 片上 SRAM 权重复用（提速 3.8 倍、省电 81%）
- [x] **第 3 关：迷你 AI 芯片 v1.0（脉动阵列 + 指令集 + 可视化仪表盘）** — `act1_chip_sim/03_mini_tpu/`
  - 极简核心 3 步收官实验已上线：`act1_chip_sim/03_mini_tpu/index.html`（含 3 秒苹果+香蕉动画讲解）
  - 权重驻留 `LOAD_W` → 4 拍 2×2 脉动阵列（Google TPU 核心：输入右传、部分和下流）→ 4 行 ISA 指令集跑通 `MATMUL + RELU` 完整一层神经网络！
- [x] **终章：真实芯片设计流片全流程 + 真实手绘图像识别实跑** — `act1_chip_sim/04_real_chip_tapeout/`
  - 真实可综合 Verilog RTL 硬件代码：`act1_chip_sim/04_real_chip_tapeout/mini_tpu.v`
  - 6 步真实流片动画（架构 → Verilog → NAND 网表 → GDSII 版图 → EUV 光刻晶圆 → CoWoS 封装）+ 4×4 手绘图像全链路识别（DRAM → SRAM → 64 次 MAC → ReLU）
- [x] **真机硬核实操：Icarus Verilog 真硬件仿真与 GTKWave 波形 + 嘉立创打板路线** — `act1_chip_sim/05_real_verilog_lab/`
  - 本机已安装官方 `iverilog` + `vvp` + `gtkwave`，真编译仿真 `mini_tpu_2x2.v` 4/4 PASS 并生成真实波形 `mini_tpu_wave.vcd`
- [x] **实体硬件纪念板：嘉立创打板《Ch AGI · 1-Bit MAC v1.0》** — `act1_chip_sim/06_jlcpcb_hardware_board/`
  - 完整 BOM、逐针脚防翻车连线表与嘉立创 EDA 实操指南：`Ch_AGI_MAC_v1_Design_Guide.md`
  - 已在桌面端嘉立创 EDA 专业版 `Ch_AGI_MAC_Pro` 实时完成 18 器件原理图 + 70×45mm 双层手工布线 PCB + 双面 45° 倒角 GND 铺铜，严格 DRC **0 错误 0 警告**，并导出全套制造文件（`fab_output/`：Gerber / BOM / CPL / PDF）

---

## 第二幕：吃透 AI 内核 + 全栈工程与真实应用

### A 线：AI 模型内核拆解（并与芯片 v1.0 联动实测）
- [x] 感知机与梯度下降直觉 + 现代大模型核心：**Transformer（Self-Attention、KV Cache、量化）** — `act2_ai_and_fullstack/01_ai_internals/index.html`
- [x] 真机实测本地 INT4 量化大模型（Ollama + Qwen2.5-3B Q4_K_M 在 RTX 5060 8GB 显存 92 字/秒实跑 + 显存遥测）
- [x] **路线 A 硬核实战：在 RTX 5060 上用真实 PyTorch 从 0 亲手训练微型 GPT** — `act2_ai_and_fullstack/03_train_mini_gpt/ch_agi_gpt.py`
  - 4 层 4 头 Transformer（2.19M 参数），在 RTX 5060（PyTorch `2.11.0+cu128`）上仅用 **22.0s** 完成 1200 步梯度下降，Loss 从 `7.084`（纯乱码）降至 `0.038`（流畅续写唐诗）
  - 实测真机 **KV Cache** 提速（`444.2 → 558.6 字/秒`，`1.26x` @ 90 tokens）与亲手 **FP32 → FP16 → INT8 量化**（`8.34MB → 2.09MB`，体积狂省 75%，平均还原误差仅 `0.00913`）

### B 线：顶级大模型深度驾驭（Gemini / GPT / 本地 Ollama）
- [x] 结构化 Prompt 工程（精准答疑防幻觉引用、一键出模拟题、考前浓缩提纲）+ 流式 SSE 推理
- [ ] 函数/工具调用（Tool Use）、多智能体协作与 FDE 自动化评测（Eval）

### C 线：现代工程与云端部署（GitHub + 网络 + 服务器）
- [x] **Git & GitHub 实战**：已推送开源仓库 `https://github.com/happy-zhixin/ch-agi` 并上线公网 GitHub Pages `https://happy-zhixin.github.io/ch-agi/`
- [x] **真实全栈 AI 应用（第 1 个）**：`act2_ai_and_fullstack/02_real_ai_tutor/`（FastAPI + PyPDF + BM25 RAG + 实时 GPU 遥测 + 双引擎 Ollama/云端兼容 API）
- [ ] **Linux 云服务器部署上线**：将 FastAPI 后端推上公网云服务器（带域名 / HTTPS / 反向代理）

---

## 后续双分支进阶（前两幕打穿后开启）

- [ ] **主战方向 · FDE（前线部署工程师）实战演练**
  - 复杂业务需求拆解 → 极速 MVP 原型 → 自动化评测（Eval）与稳定性治理 → 生产级交付
- [ ] **极客彩蛋 · 反攻芯片优化 v2.0（软硬协同）**
  - 分块缓存调度（Tiling）、低精度量化硬件（INT8/INT4）、稀疏跳过（Zero-Skipping）、算子融合与自动架构搜索
