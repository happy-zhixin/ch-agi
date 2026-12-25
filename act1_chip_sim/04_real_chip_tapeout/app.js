/**
 * 第一幕终章：
 * 1) 真实 AI 芯片设计到流片 6 步动画（Architecture -> Verilog RTL -> NAND网表 -> GDSII版图 -> EUV光刻晶圆 -> 封装出厂）
 * 2) 真实 4×4 图像识别全链路实跑（DRAM -> SRAM -> 64次真实 MAC -> ReLU -> 分类结果 + 真实 NAND 统计）
 */
(function () {
  const SFX = window.SoundFX;
  const doneTabs = { 1: false, 2: false };

  function markTabDone(n) {
    if (doneTabs[n]) return;
    doneTabs[n] = true;
    const btn = document.querySelector(`.step-tab[data-tab="${n}"]`);
    const mark = document.getElementById(`mark-${n}`);
    if (btn) btn.classList.add("done");
    if (mark) mark.textContent = "已完成 ✓";
    document.getElementById("cleared-num").textContent = Object.values(doneTabs).filter(Boolean).length;
    if (SFX) SFX.playSuccess();
  }

  function switchTab(n) {
    if (SFX) SFX.playSwitch(1);
    document.querySelectorAll(".step-tab").forEach((t) => t.classList.toggle("active", Number(t.dataset.tab) === n));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${n}`));
  }

  document.querySelectorAll(".step-tab").forEach((t) => t.addEventListener("click", () => switchTab(Number(t.dataset.tab))));
  document.getElementById("goto-tab-2").addEventListener("click", () => switchTab(2));

  // =========================================================================
  // TAB 1：6 步真实芯片诞生动画（每一步都有专属矢量动态图！）
  // =========================================================================
  const FAB_STEPS = [
    {
      step: 1,
      badge: "STEP 01 / 06 · 架构定义 (Architecture)",
      title: "画芯片总蓝图：定下 MAC 阵列与片上 SRAM",
      desc: "工程师首先决定芯片怎么分工——就像你前 3 关干的一样：要塞多少颗 MAC（如 128×128 脉动阵列）、配多大高速片上 SRAM，以及怎么连片外 HBM 显存。",
      real: "🏢 真实世界：Google TPU 团队、英伟达架构师会先用 C++/Python 写性能模拟器（就像咱们前 3 关！）反复测内存墙与吞吐量。",
      svg: `
        <rect x="40" y="34" width="540" height="232" rx="14" fill="#0d172a" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 4"/>
        <text x="310" y="64" text-anchor="middle" fill="#38bdf8" font-size="15" font-weight="bold">AI 芯片架构总蓝图（Architecture Spec）</text>
        <rect x="70" y="92" width="135" height="140" rx="10" fill="#1e1b2e" stroke="#fb7185" stroke-width="2"/>
        <text x="137" y="152" text-anchor="middle" fill="#fda4af" font-size="14" font-weight="bold">片外显存</text>
        <text x="137" y="176" text-anchor="middle" fill="#94a3b8" font-size="12">HBM / DRAM</text>
        <path d="M 205 162 L 245 162" stroke="#22d3ee" stroke-width="3"/>
        <rect x="245" y="92" width="115" height="140" rx="10" fill="#1c1917" stroke="#fbbf24" stroke-width="2"/>
        <text x="302" y="152" text-anchor="middle" fill="#fde68a" font-size="14" font-weight="bold">片上缓存</text>
        <text x="302" y="176" text-anchor="middle" fill="#94a3b8" font-size="12">高速 SRAM</text>
        <path d="M 360 162 L 398 162" stroke="#22d3ee" stroke-width="3"/>
        <rect x="398" y="92" width="152" height="140" rx="10" fill="#0c2638" stroke="#22d3ee" stroke-width="2.5"/>
        <text x="474" y="132" text-anchor="middle" fill="#67e8f9" font-size="14" font-weight="bold">脉动阵列</text>
        <rect x="424" y="148" width="44" height="30" rx="5" fill="#164e63" stroke="#22d3ee"/><text x="446" y="168" text-anchor="middle" fill="#fff" font-size="11">MAC</text>
        <rect x="480" y="148" width="44" height="30" rx="5" fill="#164e63" stroke="#22d3ee"/><text x="502" y="168" text-anchor="middle" fill="#fff" font-size="11">MAC</text>
        <rect x="424" y="186" width="44" height="30" rx="5" fill="#164e63" stroke="#22d3ee"/><text x="446" y="206" text-anchor="middle" fill="#fff" font-size="11">MAC</text>
        <rect x="480" y="186" width="44" height="30" rx="5" fill="#164e63" stroke="#22d3ee"/><text x="502" y="206" text-anchor="middle" fill="#fff" font-size="11">MAC</text>
      `,
    },
    {
      step: 2,
      badge: "STEP 02 / 06 · 硬件描述语言 (RTL / Verilog)",
      title: "用 Verilog 写下真正的硬件电路代码",
      desc: "蓝图定好后，芯片工程师不用手画几亿根线，而是用专门的硬件语言（Verilog）把每个时钟节拍发生的事写下来——比如『每敲一次 Clock，算出 p_in + x * weight_reg 并往下传』！",
      real: "📄 真实代码就在你硬盘里：快去看看同目录的 mini_tpu.v，里面写的正是下面这段标准可综合 Verilog 代码！",
      svg: `
        <rect x="34" y="26" width="552" height="248" rx="12" fill="#0a1120" stroke="#a78bfa" stroke-width="2"/>
        <rect x="34" y="26" width="552" height="32" rx="12" fill="#1e1b4b"/>
        <text x="54" y="47" fill="#c4b5fd" font-family="Consolas, monospace" font-size="13" font-weight="bold">📄 mini_tpu.v — 真实 Verilog RTL 硬件代码</text>
        <text x="56" y="88" fill="#38bdf8" font-family="Consolas, monospace" font-size="14">module mac_pe (clk, load_w, w_in, x_in, p_in, x_out, p_out);</text>
        <text x="56" y="116" fill="#94a3b8" font-family="Consolas, monospace" font-size="13">  // 每当芯片时钟敲响上升沿，硬件电路并行触发！</text>
        <text x="56" y="144" fill="#fbbf24" font-family="Consolas, monospace" font-size="14">  always @(posedge clk) begin</text>
        <text x="56" y="172" fill="#e2e8f0" font-family="Consolas, monospace" font-size="14">    if (load_w) weight_reg &lt;= w_in;  // 锁存权重</text>
        <text x="56" y="200" fill="#34d399" font-family="Consolas, monospace" font-size="14">    else begin x_out &lt;= x_in;</text>
        <text x="56" y="226" fill="#34d399" font-family="Consolas, monospace" font-size="14">               p_out &lt;= p_in + (x_in * weight_reg); end</text>
        <text x="56" y="252" fill="#fbbf24" font-family="Consolas, monospace" font-size="14">  end</text>
      `,
    },
    {
      step: 3,
      badge: "STEP 03 / 06 · 逻辑综合 (Logic Synthesis)",
      title: "EDA 软件把代码自动翻译成几百万颗 NAND 门！",
      desc: "神奇的一步来了！专业 EDA 综合软件会把你写的 Verilog 里的乘法、加法和寄存器，自动编译拆解成一张由成千上万颗【NAND / NOT / XOR 逻辑门】连起来的巨大电路网表（Netlist）——完美接上你在第 1 关亲手连过的电路！",
      real: "⚙️ 真实世界：新思科技（Synopsys）和楷登电子（Cadence）的 EDA 工具就在干这件事，一颗现代 GPU 综合后会变成上百亿颗晶体管！",
      svg: `
        <rect x="34" y="96" width="142" height="106" rx="10" fill="#1e1b4b" stroke="#a78bfa" stroke-width="2"/>
        <text x="105" y="144" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="bold">Verilog RTL</text>
        <text x="105" y="168" text-anchor="middle" fill="#c4b5fd" font-size="12">p_in + x * w</text>
        <path d="M 182 149 L 254 149" stroke="#fbbf24" stroke-width="4"/>
        <polygon points="252,141 268,149 252,157" fill="#fbbf24"/>
        <text x="224" y="135" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="bold">EDA 综合</text>
        <rect x="276" y="34" width="310" height="232" rx="12" fill="#0b1526" stroke="#22d3ee" stroke-width="2"/>
        <text x="431" y="62" text-anchor="middle" fill="#67e8f9" font-size="13.5" font-weight="bold">逻辑门网表（你第 1 关搭过的门！）</text>
        <g stroke="#22d3ee" stroke-width="2" fill="#0f293d">
          <rect x="302" y="84" width="66" height="36" rx="6"/><text x="335" y="107" text-anchor="middle" fill="#fff" stroke="none" font-size="12">NAND</text>
          <rect x="302" y="140" width="66" height="36" rx="6"/><text x="335" y="163" text-anchor="middle" fill="#fff" stroke="none" font-size="12">NAND</text>
          <rect x="302" y="196" width="66" height="36" rx="6"/><text x="335" y="219" text-anchor="middle" fill="#fff" stroke="none" font-size="12">XOR</text>
          <rect x="412" y="110" width="66" height="36" rx="6"/><text x="445" y="133" text-anchor="middle" fill="#fff" stroke="none" font-size="12">AND</text>
          <rect x="412" y="176" width="66" height="36" rx="6"/><text x="445" y="199" text-anchor="middle" fill="#fff" stroke="none" font-size="12">NAND</text>
          <rect x="506" y="144" width="60" height="40" rx="6" stroke="#34d399"/><text x="536" y="169" text-anchor="middle" fill="#6ee7b7" stroke="none" font-size="12">REG</text>
          <path d="M 368 102 L 412 124 M 368 158 L 412 132 M 368 214 L 412 194 M 478 128 L 506 156 M 478 194 L 506 172" fill="none" stroke="#38bdf8" stroke-width="2"/>
        </g>
      `,
    },
    {
      step: 4,
      badge: "STEP 04 / 06 · 布局布线 (Place & Route / GDSII)",
      title: "给几十亿颗逻辑门规划“微型城市街道”（GDSII 版图）",
      desc: "网表还只是逻辑连接，并没有物理位置。接下来物理设计软件会把所有逻辑门密密麻麻排进一块指甲盖大小的硅片地图里，拉出十几层立体纳米级铜线，不能短路、不能太绕远——最终导出叫 GDSII 的施工总图纸（准备流片 Tape-out！）。",
      real: "🗺️ 真实世界：把一颗顶级芯片的布线图拉直，总长度能绕地球好几圈！哪怕一根线出错，重做一次流片光掩膜费就要几千万人民币！",
      svg: `
        <rect x="110" y="24" width="400" height="252" rx="10" fill="#091322" stroke="#34d399" stroke-width="2.5"/>
        <text x="310" y="48" text-anchor="middle" fill="#6ee7b7" font-size="13" font-weight="bold">GDSII 物理版图（指甲盖里的超级大都市）</text>
        <rect x="132" y="64" width="160" height="92" rx="4" fill="#0f293d" stroke="#22d3ee" stroke-width="1.5"/>
        <text x="212" y="114" text-anchor="middle" fill="#67e8f9" font-size="12">MAC 阵列街区 A</text>
        <rect x="308" y="64" width="180" height="92" rx="4" fill="#1e1b2e" stroke="#fbbf24" stroke-width="1.5"/>
        <text x="398" y="114" text-anchor="middle" fill="#fde68a" font-size="12">片上高速 SRAM 区块</text>
        <rect x="132" y="170" width="230" height="84" rx="4" fill="#1b1429" stroke="#a78bfa" stroke-width="1.5"/>
        <text x="247" y="216" text-anchor="middle" fill="#ddd6fe" font-size="12">指令控制器 &amp; ReLU 街区</text>
        <rect x="376" y="170" width="112" height="84" rx="4" fill="#2a121b" stroke="#fb7185" stroke-width="1.5"/>
        <text x="432" y="216" text-anchor="middle" fill="#fda4af" font-size="12">HBM 显存接口</text>
        <!-- 纵横金属走线 -->
        <g stroke="#22d3ee" stroke-width="1.5" opacity="0.65">
          <line x1="292" y1="90" x2="308" y2="90"/><line x1="292" y1="115" x2="308" y2="115"/><line x1="292" y1="140" x2="308" y2="140"/>
          <line x1="200" y1="156" x2="200" y2="170"/><line x1="240" y1="156" x2="240" y2="170"/><line x1="420" y1="156" x2="420" y2="170"/>
        </g>
      `,
    },
    {
      step: 5,
      badge: "STEP 05 / 06 · EUV 光刻制造 (Fab 晶圆厂)",
      title: "用极紫外光刻机，把图纸一层层“印”在纯硅晶圆上！",
      desc: "GDSII 图纸发往晶圆厂（如台积电 TSMC）。光刻机发射波长仅 13.5 纳米的极紫外激光（EUV），像超级精密的投影洗照片一样，经过上千道光刻、刻蚀、镀铜工序，在一块 12 英寸大圆盘（硅晶圆 Wafer）上同时刻出几百颗一模一样的 AI 芯片裸芯！",
      real: "🔬 真实世界：目前最先进的 3nm 工艺里，一根晶体管比人类头发丝还细上万倍！",
      svg: `
        <!-- 12寸圆形晶圆 -->
        <circle cx="310" cy="176" r="102" fill="#0f253d" stroke="#38bdf8" stroke-width="3"/>
        <g fill="#164e63" stroke="#22d3ee" stroke-width="1">
          <rect x="250" y="106" width="28" height="28"/><rect x="282" y="106" width="28" height="28"/><rect x="314" y="106" width="28" height="28"/><rect x="346" y="106" width="28" height="28"/>
          <rect x="234" y="138" width="28" height="28"/><rect x="266" y="138" width="28" height="28"/><rect x="298" y="138" width="28" height="28" fill="#06b6d4"/><rect x="330" y="138" width="28" height="28"/><rect x="362" y="138" width="28" height="28"/>
          <rect x="234" y="170" width="28" height="28"/><rect x="266" y="170" width="28" height="28"/><rect x="298" y="170" width="28" height="28"/><rect x="330" y="170" width="28" height="28"/><rect x="362" y="170" width="28" height="28"/>
          <rect x="250" y="202" width="28" height="28"/><rect x="282" y="202" width="28" height="28"/><rect x="314" y="202" width="28" height="28"/><rect x="346" y="202" width="28" height="28"/>
        </g>
        <!-- EUV 激光头扫描光束动画 -->
        <g class="laser-scan">
          <rect x="275" y="14" width="70" height="24" rx="5" fill="#4c1d95" stroke="#c084fc" stroke-width="2"/>
          <text x="310" y="30" text-anchor="middle" fill="#f3e8ff" font-size="11" font-weight="bold">EUV 激光</text>
          <polygon points="295,38 325,38 314,155 306,155" fill="rgba(192,132,252,0.42)"/>
        </g>
        <text x="495" y="172" text-anchor="middle" fill="#94a3b8" font-size="12">12英寸纯硅晶圆</text>
        <text x="495" y="192" text-anchor="middle" fill="#67e8f9" font-size="12">切出上百颗裸芯</text>
      `,
    },
    {
      step: 6,
      badge: "STEP 06 / 06 · 封装测试 (Packaging & CoWoS)",
      title: "切出裸芯、紧贴焊上 HBM 显存、装壳通电出厂！",
      desc: "晶圆被金刚石刀切成一颗颗裸芯（Die）。为了对抗你在第 2 关见过的「内存墙」，先进封装（如台积电 CoWoS）会把算力裸芯和好几块 HBM 高带宽显存紧紧焊在同一块硅中介板上，再扣上散热金属盖——一颗真正改变世界的 AI 芯片正式诞生！",
      real: "🎉 到这里，一颗真实 AI 芯片的诞生全过程就彻底打通了！接下来切到第 2 步，让我们给它通电跑一次真正的 AI 识别！",
      svg: `
        <rect x="135" y="42" width="350" height="216" rx="16" fill="#0f1d33" stroke="#fbbf24" stroke-width="3"/>
        <text x="310" y="68" text-anchor="middle" fill="#fde68a" font-size="13" font-weight="bold">先进封装基板（CoWoS 硅中介层）</text>
        <!-- 两侧 HBM 显存堆叠 -->
        <rect x="160" y="88" width="66" height="62" rx="6" fill="#3f1727" stroke="#fb7185" stroke-width="2"/><text x="193" y="124" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="bold">HBM</text>
        <rect x="160" y="164" width="66" height="62" rx="6" fill="#3f1727" stroke="#fb7185" stroke-width="2"/><text x="193" y="200" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="bold">HBM</text>
        <rect x="394" y="88" width="66" height="62" rx="6" fill="#3f1727" stroke="#fb7185" stroke-width="2"/><text x="427" y="124" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="bold">HBM</text>
        <rect x="394" y="164" width="66" height="62" rx="6" fill="#3f1727" stroke="#fb7185" stroke-width="2"/><text x="427" y="200" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="bold">HBM</text>
        <!-- 中央算力核心裸芯 -->
        <rect x="242" y="88" width="136" height="138" rx="10" fill="#0b2d3c" stroke="#34d399" stroke-width="3"/>
        <text x="310" y="146" text-anchor="middle" fill="#fff" font-size="16" font-weight="bold">MINI-TPU</text>
        <text x="310" y="170" text-anchor="middle" fill="#6ee7b7" font-size="12">v1.0 READY ✓</text>
      `,
    },
  ];

  const t1 = { cur: 0, playing: false };

  function showFabStep(stepNum) {
    t1.cur = stepNum;
    const item = FAB_STEPS[stepNum - 1];
    document.querySelectorAll("#t1-pipe-steps .ps-item").forEach((el) => {
      const s = Number(el.dataset.s);
      el.classList.toggle("active", s === stepNum);
      if (s < stepNum) el.classList.add("done");
    });

    document.getElementById("fab-svg").innerHTML = item.svg;
    document.getElementById("fd-badge").textContent = item.badge;
    document.getElementById("fd-title").textContent = item.title;
    document.getElementById("fd-desc").textContent = item.desc;
    document.getElementById("fd-real").innerHTML = item.real;
    document.getElementById("t1-step-btn").textContent =
      stepNum < 6 ? `👣 看下一步 (${stepNum + 1}/6)` : "🔄 重头再看 (1/6)";

    if (SFX) SFX.playPulse(stepNum + 1, stepNum === 6);

    if (stepNum === 6) {
      document.querySelector('#t1-pipe-steps .ps-item[data-s="6"]').classList.add("done");
      document.getElementById("t1-next-row").classList.remove("hidden");
      markTabDone(1);
    }
  }

  document.querySelectorAll("#t1-pipe-steps .ps-item").forEach((el) => {
    el.addEventListener("click", () => {
      if (!t1.playing) showFabStep(Number(el.dataset.s));
    });
  });

  document.getElementById("t1-step-btn").addEventListener("click", () => {
    if (t1.playing) return;
    const next = t1.cur >= 6 ? 1 : t1.cur + 1;
    showFabStep(next);
  });

  document.getElementById("t1-play-btn").addEventListener("click", async () => {
    if (t1.playing) return;
    t1.playing = true;
    const btn = document.getElementById("t1-play-btn");
    btn.disabled = true;
    for (let s = 1; s <= 6; s++) {
      showFabStep(s);
      if (s < 6) await new Promise((r) => setTimeout(r, 1450));
    }
    btn.disabled = false;
    t1.playing = false;
  });

  document.getElementById("t1-reset-btn").addEventListener("click", () => {
    if (t1.playing) return;
    t1.cur = 0;
    document.querySelectorAll("#t1-pipe-steps .ps-item").forEach((el) => el.classList.remove("active", "done"));
    showFabStep(1);
  });

  // 默认先展示第 1 步预览，清晰不空屏
  showFabStep(1);

  // =========================================================================
  // TAB 2：真实 4×4 图像识别全链路实跑（真实 4 套训练好的特征权重矩阵！）
  // =========================================================================
  const SHAPES = {
    vline: [
      0, 1, 1, 0,
      0, 1, 1, 0,
      0, 1, 1, 0,
      0, 1, 1, 0,
    ],
    hline: [
      0, 0, 0, 0,
      1, 1, 1, 1,
      1, 1, 1, 1,
      0, 0, 0, 0,
    ],
    cross: [
      0, 1, 1, 0,
      1, 1, 1, 1,
      1, 1, 1, 1,
      0, 1, 1, 0,
    ],
    box: [
      1, 1, 1, 1,
      1, 0, 0, 1,
      1, 0, 0, 1,
      1, 1, 1, 1,
    ],
  };

  // 4 套真实线性分类器权重（正权重匹配目标笔画，负权重惩罚不该亮的位置！）
  const CLASSIFIERS = [
    {
      id: "vline",
      name: "丨 竖线",
      icon: "📏",
      w: [
        -2,  3,  3, -2,
        -2,  3,  3, -2,
        -2,  3,  3, -2,
        -2,  3,  3, -2,
      ],
    },
    {
      id: "hline",
      name: "一 横线",
      icon: "➖",
      w: [
        -2, -2, -2, -2,
         3,  3,  3,  3,
         3,  3,  3,  3,
        -2, -2, -2, -2,
      ],
    },
    {
      id: "cross",
      name: "十 十字",
      icon: "➕",
      w: [
        -3,  2,  2, -3,
         2,  3,  3,  2,
         2,  3,  3,  2,
        -3,  2,  2, -3,
      ],
    },
    {
      id: "box",
      name: "口 方框",
      icon: "🔲",
      w: [
         2,  2,  2,  2,
         2, -4, -4,  2,
         2, -4, -4,  2,
         2,  2,  2,  2,
      ],
    },
  ];

  let pixels = SHAPES.vline.slice();
  let t2Running = false;

  function renderPixelGrid() {
    const grid = document.getElementById("pixel-grid");
    grid.innerHTML = "";
    pixels.forEach((v, idx) => {
      const btn = document.createElement("button");
      btn.className = "px-cell" + (v ? " on" : "");
      btn.textContent = v;
      btn.addEventListener("click", () => {
        if (t2Running) return;
        pixels[idx] = pixels[idx] ? 0 : 1;
        if (SFX) SFX.playSwitch(pixels[idx]);
        document.querySelectorAll(".preset-row .pill-btn[data-shape]").forEach((b) => b.classList.remove("active"));
        renderPixelGrid();
      });
      grid.appendChild(btn);
    });
    document.getElementById("pixel-vec-text").textContent = "[" + pixels.join(", ") + "]";
  }

  document.querySelectorAll(".preset-row .pill-btn[data-shape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (t2Running) return;
      pixels = SHAPES[btn.dataset.shape].slice();
      document.querySelectorAll(".preset-row .pill-btn[data-shape]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (SFX) SFX.playSwitch(1);
      renderPixelGrid();
    });
  });

  document.getElementById("btn-clear-grid").addEventListener("click", () => {
    if (t2Running) return;
    pixels = new Array(16).fill(0);
    document.querySelectorAll(".preset-row .pill-btn[data-shape]").forEach((b) => b.classList.remove("active"));
    if (SFX) SFX.playSwitch(0);
    renderPixelGrid();
  });

  function setStageState(idx, mode, tag, bodyHtml) {
    const el = document.getElementById(`hw-s${idx}`);
    el.classList.remove("active", "done");
    if (mode) el.classList.add(mode);
    document.getElementById(`hws-t${idx}`).textContent = tag;
    if (bodyHtml !== undefined) {
      document.getElementById(`hws-b${idx}`).innerHTML = bodyHtml;
    }
  }

  document.getElementById("t2-run-btn").addEventListener("click", async () => {
    if (t2Running) return;
    t2Running = true;
    const btn = document.getElementById("t2-run-btn");
    btn.disabled = true;

    [1, 2, 3, 4].forEach((i) => setStageState(i, "", "等待中"));
    document.getElementById("score-bars").innerHTML = "";

    const litCount = pixels.reduce((a, b) => a + b, 0);

    // ① DRAM 载入图像
    setStageState(
      1,
      "active",
      "搬运中 (20拍)",
      `已把你画的 4×4 像素（共 <strong>${litCount}</strong> 个亮点）转为 16 个数字存入显存 DRAM！`
    );
    if (SFX) SFX.playPulse(2, false);
    await new Promise((r) => setTimeout(r, 520));
    setStageState(1, "done", "已完成 ✓");

    // ② SRAM 装填 4 套特征权重
    setStageState(
      2,
      "active",
      "权重驻留 (4拍)",
      `一次性把「丨 竖线 / 一 横线 / 十 十字 / 口 方框」4 组检测权重（共 64 个权重数字）锁进片上 SRAM & MAC！`
    );
    if (SFX) SFX.playPulse(4, false);
    await new Promise((r) => setTimeout(r, 560));
    setStageState(2, "done", "已驻留 ✓");

    // ③ 真正用 64 次 MAC 乘累加算出 4 个类别的原始得分！
    const rawScores = CLASSIFIERS.map((cls) => {
      let sum = 0;
      for (let i = 0; i < 16; i++) sum += pixels[i] * cls.w[i];
      return { ...cls, raw: sum, relu: Math.max(0, sum) };
    });

    setStageState(
      3,
      "active",
      "全速脉动 (16拍)",
      `64 次乘累加并行完成！原始得分：` +
        rawScores.map((r) => `<code>${r.name}:${r.raw}</code>`).join(" · ")
    );
    if (SFX) SFX.playPulse(6, true);
    await new Promise((r) => setTimeout(r, 640));
    setStageState(3, "done", "64 次 MAC 完成 ✓");

    // ④ ReLU 激活 + 展示得分柱状图
    setStageState(4, "active", "ReLU 激活中");
    const maxScore = Math.max(1, ...rawScores.map((r) => r.relu));
    const sorted = rawScores.slice().sort((a, b) => b.relu - a.relu);
    const winner = sorted[0];

    const barsBox = document.getElementById("score-bars");
    barsBox.innerHTML = rawScores
      .map((r) => {
        const pct = Math.round((r.relu / maxScore) * 100);
        const isWin = r.id === winner.id && winner.relu > 0;
        return `
          <div class="sb-row ${isWin ? "win" : ""}">
            <span>${r.name}</span>
            <div class="sb-track"><div class="sb-fill" style="width:${pct}%"></div></div>
            <strong>${r.relu} 分</strong>
          </div>
        `;
      })
      .join("");
    await new Promise((r) => setTimeout(r, 450));
    setStageState(4, "done", "输出完成 ✓");

    // 最终识别结果 + 真实底层硬件遥测
    const rb = document.getElementById("t2-result-banner");
    rb.classList.add("win");
    if (winner.relu <= 0) {
      document.getElementById("rb-icon").textContent = "🤔";
      document.getElementById("rb-title").textContent = "画板太干净啦，芯片认不出图案！";
      document.getElementById("rb-sub").textContent = "试试点击左上方预设（或涂亮几个像素）再跑一次！";
    } else {
      const totalRelu = rawScores.reduce((a, b) => a + b.relu, 0) || 1;
      const conf = Math.min(99, Math.round((winner.relu / totalRelu) * 100));
      document.getElementById("rb-icon").textContent = winner.icon;
      document.getElementById("rb-title").textContent = `🎯 芯片识别结果：这是一个【${winner.name}】！（相对置信度 ${conf}%）`;
      document.getElementById("rb-sub").textContent =
        `底层用 64 次真实乘累加（MAC）+ ReLU 激活算出最高分 ${winner.relu} 分！这就是真实图像识别 AI 芯片干活的全过程！`;
    }

    // 真实估算：每次 8-bit MAC 约 2288 次 NAND 门（见第 1 关实测），64 次 = 146,432 次 NAND 门翻转！
    document.getElementById("tele-macs").textContent = "64 次";
    document.getElementById("tele-nands").textContent = (64 * 2288).toLocaleString();
    document.getElementById("tele-cycles").textContent = "40 拍";

    const g2 = document.getElementById("goal-2");
    g2.classList.add("done");
    g2.textContent = "✅ 已在真实芯片上跑通完整图像识别全链路！";
    document.getElementById("finale-card").classList.remove("hidden");
    markTabDone(2);

    btn.disabled = false;
    t2Running = false;
  });

  renderPixelGrid();
})();
