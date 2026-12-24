/**
 * 硅基创世纪 · 主游戏控制逻辑与 Canvas 粒子特效引擎
 */
(function () {
  const E = window.NandEngine;
  const SFX = window.SoundFX;

  // =========================================================================
  // 1. Canvas 粒子、发光电流包与火花特效引擎
  // =========================================================================
  class VfxEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.particles = [];
      this.beams = [];
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.loop();
    }

    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    centerOf(el) {
      if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    spawnBurst(x, y, color = "#22d3ee", count = 28) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 5.2;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 3.5,
          alpha: 1,
          decay: 0.018 + Math.random() * 0.018,
          color,
          gravity: 0.06,
        });
      }
    }

    spawnSparks(el, count = 42) {
      const { x, y } = this.centerOf(el);
      const colors = ["#fb7185", "#fbbf24", "#f97316", "#ffffff"];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 7;
        this.particles.push({
          x: x + (Math.random() - 0.5) * 80,
          y: y + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          size: 2 + Math.random() * 3.2,
          alpha: 1,
          decay: 0.02 + Math.random() * 0.02,
          color: colors[i % colors.length],
          gravity: 0.16,
        });
      }
    }

    spawnBeam(fromEl, toEl, color = "#22d3ee") {
      const start = this.centerOf(fromEl);
      const end = this.centerOf(toEl);
      this.beams.push({
        sx: start.x,
        sy: start.y,
        ex: end.x,
        ey: end.y,
        t: 0,
        speed: 0.075,
        color,
      });
    }

    celebrate() {
      const colors = ["#22d3ee", "#34d399", "#fbbf24", "#a78bfa"];
      for (let i = 0; i < 4; i++) {
        setTimeout(() => {
          const x = window.innerWidth * (0.2 + Math.random() * 0.6);
          const y = window.innerHeight * (0.2 + Math.random() * 0.35);
          this.spawnBurst(x, y, colors[i % colors.length], 34);
        }, i * 160);
      }
    }

    loop() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      // 更新并绘制电流能量包
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.t += b.speed;
        if (b.t >= 1) {
          this.spawnBurst(b.ex, b.ey, b.color, 10);
          this.beams.splice(i, 1);
          continue;
        }
        const cx = b.sx + (b.ex - b.sx) * b.t;
        const cy = b.sy + (b.ey - b.sy) * b.t;
        const tailT = Math.max(0, b.t - 0.16);
        const tx = b.sx + (b.ex - b.sx) * tailT;
        const ty = b.sy + (b.ey - b.sy) * tailT;

        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 更新并绘制粒子
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      requestAnimationFrame(() => this.loop());
    }
  }

  const vfx = new VfxEngine(document.getElementById("vfx-canvas"));

  // 初始化 3D 全息硅片实验室引擎
  let lab3D = null;
  const hudTitles = {
    1: ["3D LIVE · LV.1 创世开关 NAND-4T 封装芯片", "拖拽 360° 旋转 · 滚轮缩放 · 可直接点击 3D 物理开关！"],
    2: ["3D LIVE · LV.2 8-Bit 行波进位全加器矩阵", "观察 3D 进位火球如何从 Bit 0 多米诺弹射到溢出警报塔！"],
    3: ["3D LIVE · LV.3 AI 心脏 MAC 乘累加算力塔", "切换 4-bit 看芯片核心缩小省电 · 触发零值跳过亮起翡翠护盾！"],
    4: ["3D LIVE · BOSS 关 混合精度 Tensor Core 现场", "8-bit 过载冒烟抖动 · 升级 16/24-bit 看金色寄存器模块自动升起！"],
  };

  function update3DHud(lvl) {
    const info = hudTitles[lvl] || hudTitles[1];
    const tEl = document.getElementById("hud-3d-title");
    const tipEl = document.getElementById("hud-3d-tip");
    if (tEl) tEl.textContent = info[0];
    if (tipEl) tipEl.textContent = info[1];
  }

  if (window.ChipLab3D) {
    lab3D = new window.ChipLab3D(document.getElementById("scene-3d-mount"), {
      onToggleL1: (key) => {
        const btn = document.getElementById(key === "a" ? "l1-sw-a" : "l1-sw-b");
        if (btn) btn.click();
      },
    });

    document.getElementById("btn-3d-reset").addEventListener("click", () => {
      SFX.playSwitch(1);
      lab3D.resetCamera();
    });

    document.getElementById("btn-3d-orbit").addEventListener("click", (e) => {
      const on = lab3D.toggleAutoOrbit();
      SFX.playSwitch(on ? 1 : 0);
      e.currentTarget.classList.toggle("active", on);
      e.currentTarget.textContent = on ? "🎥 自动巡航" : "🎥 巡航已停";
    });

    document.getElementById("btn-3d-expand").addEventListener("click", (e) => {
      const wrap = document.getElementById("viewport-3d-wrap");
      const expanded = wrap.classList.toggle("expanded");
      SFX.playSwitch(expanded ? 1 : 0);
      e.currentTarget.textContent = expanded ? "🗗 还原尺寸" : "⛶ 展开大图";
      setTimeout(() => lab3D.resize(), 320);
    });
  }

  // =========================================================================
  // 2. 全局状态、Toast 与通关进度管理
  // =========================================================================
  const state = {
    currentLevel: 1,
    cleared: { 1: false, 2: false, 3: false, 4: false },
    globalNands: 0,
  };

  function addGlobalNands(delta) {
    state.globalNands += delta;
    document.getElementById("global-nand-count").textContent =
      state.globalNands.toLocaleString();
  }

  function showToast(msg) {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(20px)";
      el.style.transition = "all 0.25s";
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function markGoalDone(id, text) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("done")) return false;
    el.classList.add("done");
    el.innerHTML = "✅ " + text;
    return true;
  }

  function markLevelCleared(lvl, title) {
    if (state.cleared[lvl]) return;
    state.cleared[lvl] = true;
    const tab = document.querySelector(`.level-tab[data-level="${lvl}"]`);
    const badge = document.getElementById(`badge-${lvl}`);
    if (tab) tab.classList.add("cleared");
    if (badge) badge.textContent = "已通关 ✓";

    const nextBadge = document.getElementById(`badge-${lvl + 1}`);
    if (nextBadge && !state.cleared[lvl + 1]) {
      nextBadge.textContent = "可挑战 ⚡";
    }

    const clearedTotal = Object.values(state.cleared).filter(Boolean).length;
    document.getElementById("cleared-count").textContent = clearedTotal;

    SFX.playSuccess();
    vfx.celebrate();
    if (lvl === 4) {
      showToast("🏆 恭喜通关全部 4 关！已解锁【AI 芯片心脏架构师】徽章！");
    } else {
      showToast(`🎉 通关【${title}】！随时可点上方切到下一关！`);
    }
  }

  // 顶部导航切换（全部关卡允许自由体验，不强锁死，期末摸鱼怎么爽怎么玩！）
  document.querySelectorAll(".level-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const lvl = Number(tab.dataset.level);
      state.currentLevel = lvl;
      SFX.playSwitch(1);
      document.querySelectorAll(".level-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".level-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(`level-${lvl}`).classList.add("active");
      update3DHud(lvl);
      if (lab3D) {
        lab3D.setLevel(lvl);
        if (lvl === 2) lab3D.syncLevel2Inputs(l2.a, l2.b);
        if (lvl === 3) lab3D.syncLevel3Config(l3.features, l3.inputWidth);
        if (lvl === 4) lab3D.syncLevel4Arch(l4.accWidth);
      }
    });
  });

  document.getElementById("sound-toggle").addEventListener("click", (e) => {
    const on = SFX.toggle();
    e.currentTarget.textContent = on ? "🔊 音效开" : "🔇 已静音";
  });

  // =========================================================================
  // 3. LEVEL 1: NAND 创世开关与拼装挑战
  // =========================================================================
  const l1 = {
    a: 0,
    b: 0,
    collected: new Set(),
    notSolved: false,
    andSolved: false,
  };

  function updateLevel1Circuit(triggerEl) {
    const before = E.getGateCounter();
    const y = E.NAND(l1.a, l1.b);
    addGlobalNands(E.getGateCounter() - before);

    document.getElementById("l1-wire-a").classList.toggle("active", l1.a === 1);
    document.getElementById("l1-wire-b").classList.toggle("active", l1.b === 1);
    document.getElementById("l1-wire-y").classList.toggle("active", y === 1);

    const led = document.getElementById("l1-led-y");
    led.classList.toggle("on", y === 1);
    document.getElementById("l1-out-val").textContent = y;

    if (lab3D) {
      lab3D.updateLevel1(l1.a, l1.b, y, Boolean(triggerEl));
    }

    if (triggerEl) {
      vfx.spawnBeam(triggerEl, led, y === 1 ? "#22d3ee" : "#fbbf24");
    }

    const key = `${l1.a}${l1.b}`;
    l1.collected.add(key);
    document.querySelectorAll("#l1-truth-grid .truth-cell").forEach((cell) => {
      const p = cell.dataset.pair;
      cell.classList.toggle("collected", l1.collected.has(p));
      cell.classList.toggle("current", p === key);
    });

    document.getElementById("g1-truth-num").textContent = l1.collected.size;
    if (l1.collected.size === 4) {
      if (markGoalDone("g1-truth", "任务 A：已集齐 NAND 全部 4 种电平组合！")) {
        SFX.playPulse(6, true);
        showToast("⚡ 真值表收集完毕！继续完成右侧拼装挑战吧！");
      }
      checkLevel1Cleared();
    }
  }

  function bindSwitch(btnId, key) {
    const btn = document.getElementById(btnId);
    btn.addEventListener("click", () => {
      l1[key] = l1[key] === 0 ? 1 : 0;
      btn.classList.toggle("on", l1[key] === 1);
      btn.querySelector(".sw-knob").textContent = l1[key];
      SFX.playSwitch(l1[key]);
      updateLevel1Circuit(btn);
    });
  }

  bindSwitch("l1-sw-a", "a");
  bindSwitch("l1-sw-b", "b");
  updateLevel1Circuit(null);

  // 拼装挑战
  document.querySelectorAll(".opt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const puzzle = btn.dataset.puzzle;
      const choice = btn.dataset.choice;

      if (puzzle === "not") {
        const strip = document.getElementById("verify-not");
        if (choice === "short") {
          const before = E.getGateCounter();
          const t0 = E.NOT(0);
          const t1 = E.NOT(1);
          addGlobalNands(E.getGateCounter() - before);

          btn.classList.add("correct");
          document.getElementById("puzzle-not").classList.add("solved");
          document.getElementById("status-not").textContent = "已通关 ✓";
          strip.textContent = `通电验证通过！NAND(0,0)=${t0}，NAND(1,1)=${t1} — 完美翻转！`;
          strip.style.color = "#6ee7b7";
          l1.notSolved = true;
          SFX.playPulse(5, true);
          const pos = vfx.centerOf(btn);
          vfx.spawnBurst(pos.x, pos.y, "#34d399", 20);
        } else {
          btn.classList.add("wrong");
          strip.textContent = "测试失败：NAND(0,0)=1，NAND(1,0)=1，输出永远是 1，没能翻转！";
          strip.style.color = "#fda4af";
          SFX.playAlarm();
          setTimeout(() => btn.classList.remove("wrong"), 450);
        }
      }

      if (puzzle === "and") {
        const strip = document.getElementById("verify-and");
        if (choice === "double") {
          const before = E.getGateCounter();
          const checks = [
            [0, 0, E.AND(0, 0)],
            [0, 1, E.AND(0, 1)],
            [1, 0, E.AND(1, 0)],
            [1, 1, E.AND(1, 1)],
          ];
          addGlobalNands(E.getGateCounter() - before);

          btn.classList.add("correct");
          document.getElementById("puzzle-and").classList.add("solved");
          document.getElementById("status-and").textContent = "已通关 ✓";
          strip.textContent =
            "4 组向量全绿：" + checks.map(([a, b, y]) => `${a}&${b}=${y}`).join(" | ");
          strip.style.color = "#6ee7b7";
          l1.andSolved = true;
          SFX.playPulse(7, true);
          const pos = vfx.centerOf(btn);
          vfx.spawnBurst(pos.x, pos.y, "#34d399", 22);
        } else {
          btn.classList.add("wrong");
          strip.textContent = "测试失败：并联两个 NAND 不会把输出反过来哦，想想负负得正！";
          strip.style.color = "#fda4af";
          SFX.playAlarm();
          setTimeout(() => btn.classList.remove("wrong"), 450);
        }
      }

      if (l1.notSolved && l1.andSolved) {
        markGoalDone("g1-craft", "任务 B：已用纯 NAND 拼出 NOT 与 AND 门！");
        checkLevel1Cleared();
      }
    });
  });

  function checkLevel1Cleared() {
    if (l1.collected.size === 4 && l1.notSolved && l1.andSolved) {
      markLevelCleared(1, "LV.1 创世开关 NAND");
    }
  }

  // =========================================================================
  // 4. LEVEL 2: 8-BIT 行波进位加法器
  // =========================================================================
  const l2 = {
    a: 23,
    b: 19,
    running: false,
    done42: false,
    doneOvf: false,
  };

  function buildAdderUI() {
    const rowA = document.getElementById("l2-bits-a");
    const rowB = document.getElementById("l2-bits-b");
    const cells = document.getElementById("l2-adder-cells");
    rowA.innerHTML = "";
    rowB.innerHTML = "";
    cells.innerHTML = "";

    // 高位 Bit 7 在左，低位 Bit 0 在右（符合人类阅读顺序，进位从右向左多米诺传播！）
    for (let i = 7; i >= 0; i--) {
      const weight = 1 << i;

      const btnA = document.createElement("button");
      btnA.className = "bit-btn";
      btnA.dataset.bitIndex = i;
      btnA.innerHTML = `<span class="b-val">0</span><span class="b-weight">2^${i}=${weight}</span>`;
      btnA.addEventListener("click", () => {
        l2.a ^= weight;
        SFX.playSwitch((l2.a >> i) & 1);
        syncAdderInputs();
      });
      rowA.appendChild(btnA);

      const btnB = document.createElement("button");
      btnB.className = "bit-btn";
      btnB.dataset.bitIndex = i;
      btnB.innerHTML = `<span class="b-val">0</span><span class="b-weight">2^${i}=${weight}</span>`;
      btnB.addEventListener("click", () => {
        l2.b ^= weight;
        SFX.playSwitch((l2.b >> i) & 1);
        syncAdderInputs();
      });
      rowB.appendChild(btnB);

      const cell = document.createElement("div");
      cell.className = "fa-cell";
      cell.id = `fa-cell-${i}`;
      cell.innerHTML = `
        <div class="fa-idx">Bit ${i}</div>
        <div class="fa-chip">FA-${i}</div>
        <div class="fa-carry" id="fa-carry-${i}">Cin:0</div>
        <div class="fa-sum" id="fa-sum-${i}">0</div>
      `;
      cells.appendChild(cell);
    }

    syncAdderInputs();
  }

  function syncAdderInputs() {
    document.getElementById("l2-dec-a").textContent = l2.a;
    document.getElementById("l2-dec-b").textContent = l2.b;

    document.querySelectorAll("#l2-bits-a .bit-btn").forEach((btn) => {
      const idx = Number(btn.dataset.bitIndex);
      const val = (l2.a >> idx) & 1;
      btn.classList.toggle("on", val === 1);
      btn.querySelector(".b-val").textContent = val;
    });

    document.querySelectorAll("#l2-bits-b .bit-btn").forEach((btn) => {
      const idx = Number(btn.dataset.bitIndex);
      const val = (l2.b >> idx) & 1;
      btn.classList.toggle("on", val === 1);
      btn.querySelector(".b-val").textContent = val;
    });

    if (lab3D) lab3D.syncLevel2Inputs(l2.a, l2.b);
  }

  async function runAdderAnimation() {
    if (l2.running) return;
    l2.running = true;
    const runBtn = document.getElementById("l2-run-btn");
    runBtn.disabled = true;

    // 清理旧状态
    for (let i = 0; i < 8; i++) {
      const cell = document.getElementById(`fa-cell-${i}`);
      cell.classList.remove("active", "carry-hot");
      document.getElementById(`fa-sum-${i}`).textContent = "-";
      document.getElementById(`fa-sum-${i}`).classList.remove("one");
      const cEl = document.getElementById(`fa-carry-${i}`);
      cEl.textContent = "Cin:0";
      cEl.classList.remove("hot");
    }
    const ovfLed = document.getElementById("l2-ovf-led");
    ovfLed.classList.remove("alarm");
    document.getElementById("l2-ovf-val").textContent = "0";
    if (lab3D) lab3D.resetLevel2Visual();

    const before = E.getGateCounter();
    const res = E.nBitAdder(E.intToBits(l2.a, 8), E.intToBits(l2.b, 8));
    const totalUsed = E.getGateCounter() - before;
    addGlobalNands(totalUsed);

    let runningNands = 0;

    // 从 Bit 0 到 Bit 7 逐拍演示行波进位多米诺！
    for (let i = 0; i < 8; i++) {
      const step = res.trace[i];
      const cell = document.getElementById(`fa-cell-${i}`);
      const cEl = document.getElementById(`fa-carry-${i}`);
      const sEl = document.getElementById(`fa-sum-${i}`);

      cell.classList.add("active");
      cEl.textContent = `Cin:${step.carryIn}→${step.carryOut}`;
      if (step.carryOut === 1) {
        cEl.classList.add("hot");
        cell.classList.add("carry-hot");
      }
      sEl.textContent = step.sum;
      sEl.classList.toggle("one", step.sum === 1);

      runningNands += step.nands;
      document.getElementById("l2-nand-used").textContent = runningNands;
      document.getElementById("l2-trans-used").textContent = runningNands * 4;

      SFX.playPulse(i, step.carryOut === 1);
      if (lab3D) lab3D.pulseLevel2Bit(i, step.sum, step.carryOut);

      if (i < 7 && step.carryOut === 1) {
        vfx.spawnBeam(cell, document.getElementById(`fa-cell-${i + 1}`), "#fbbf24");
      } else if (i === 7 && step.carryOut === 1) {
        vfx.spawnBeam(cell, ovfLed, "#fb7185");
      }

      await new Promise((r) => setTimeout(r, 125));
      cell.classList.remove("active");
    }

    const decOut = E.bitsToInt(res.bits);
    document.getElementById("l2-sum-dec").textContent = decOut;
    document.getElementById("l2-sum-bin").textContent = E.formatBits(res.bits);

    if (res.overflow === 1) {
      ovfLed.classList.add("alarm");
      document.getElementById("l2-ovf-val").textContent = "1";
      SFX.playAlarm();
      vfx.spawnSparks(ovfLed, 35);
      showToast(`💥 触发 8-bit 溢出！真实和为 ${l2.a + l2.b}，但 8 位硬件只能留下 ${decOut}！`);
      l2.doneOvf = true;
      markGoalDone("g2-ovf", "任务 B：已成功复现 8-Bit 最高位溢出！");
    } else if (l2.a === 23 && l2.b === 19 && decOut === 42) {
      l2.done42 = true;
      markGoalDone("g2-sum42", "任务 A：纯逻辑门精准算出 23 + 19 = 42！");
      const pos = vfx.centerOf(document.getElementById("l2-sum-dec"));
      vfx.spawnBurst(pos.x, pos.y, "#34d399", 26);
    }

    if (l2.done42 && l2.doneOvf) {
      markLevelCleared(2, "LV.2 8-Bit 电流加法器");
    }

    runBtn.disabled = false;
    l2.running = false;
  }

  document.querySelectorAll(".pill-btn[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [a, b] = btn.dataset.preset.split(",").map(Number);
      l2.a = a;
      l2.b = b;
      SFX.playSwitch(1);
      syncAdderInputs();
      runAdderAnimation();
    });
  });

  document.getElementById("l2-random").addEventListener("click", () => {
    l2.a = Math.floor(Math.random() * 256);
    l2.b = Math.floor(Math.random() * 256);
    SFX.playSwitch(1);
    syncAdderInputs();
  });

  document.getElementById("l2-run-btn").addEventListener("click", runAdderAnimation);
  buildAdderUI();

  // =========================================================================
  // 5. LEVEL 3: AI 心脏 MAC 乘累加引擎
  // =========================================================================
  const defaultFeatures = [
    { id: "cloud", name: "☁️ 云量特征 x1", x: 7, w: 6 },
    { id: "humid", name: "💧 湿度特征 x2", x: 9, w: 5 },
    { id: "wind", name: "💨 风速特征 x3", x: 4, w: 2 },
    { id: "bias", name: "⚖️ 偏置项 bias", x: 1, w: 10 },
  ];

  const l3 = {
    features: defaultFeatures.map((f) => ({ ...f })),
    inputWidth: 8,
    zeroSkip: false,
    running: false,
    doneRun: false,
    doneEco: false,
  };

  function renderL3Features() {
    const container = document.getElementById("l3-features");
    const maxVal = l3.inputWidth === 4 ? 15 : 15; // 统一 0~15 滑块范围，方便直观对比 4-bit 与 8-bit 硬件开销！
    container.innerHTML = "";

    l3.features.forEach((f, idx) => {
      const el = document.createElement("div");
      el.className = "feat-item";
      el.id = `feat-card-${idx}`;
      el.innerHTML = `
        <div class="feat-head">
          <strong>${f.name}</strong>
          <code>${f.x} × ${f.w} = ${f.x * f.w}</code>
        </div>
        <div class="slider-pair">
          <div class="slider-col">
            <label><span>输入 x</span><strong id="val-x-${idx}">${f.x}</strong></label>
            <input type="range" min="0" max="${maxVal}" value="${f.x}" data-idx="${idx}" data-field="x" />
          </div>
          <div class="slider-col">
            <label><span>权重 w</span><strong id="val-w-${idx}">${f.w}</strong></label>
            <input type="range" min="0" max="${maxVal}" value="${f.w}" data-idx="${idx}" data-field="w" />
          </div>
        </div>
      `;
      container.appendChild(el);
    });

    container.querySelectorAll('input[type="range"]').forEach((slider) => {
      slider.addEventListener("input", (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        l3.features[idx][field] = Number(e.target.value);
        const f = l3.features[idx];
        document.getElementById(`val-${field}-${idx}`).textContent = f[field];
        document.querySelector(`#feat-card-${idx} code`).textContent = `${f.x} × ${f.w} = ${f.x * f.w}`;
        if (lab3D) lab3D.syncLevel3Config(l3.features, l3.inputWidth);
      });
    });

    if (lab3D) lab3D.syncLevel3Config(l3.features, l3.inputWidth);
  }

  document.getElementById("l3-reset").addEventListener("click", () => {
    l3.features = defaultFeatures.map((f) => ({ ...f }));
    SFX.playSwitch(1);
    renderL3Features();
  });

  document.querySelectorAll("#l3-width-seg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      l3.inputWidth = Number(btn.dataset.width);
      document.querySelectorAll("#l3-width-seg .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      SFX.playSwitch(1);
      if (lab3D) lab3D.syncLevel3Config(l3.features, l3.inputWidth);
    });
  });

  document.getElementById("l3-zskip-btn").addEventListener("click", (e) => {
    l3.zeroSkip = !l3.zeroSkip;
    e.currentTarget.classList.toggle("on", l3.zeroSkip);
    e.currentTarget.textContent = l3.zeroSkip ? "ON ⚡" : "OFF";
    SFX.playSwitch(l3.zeroSkip ? 1 : 0);
  });

  async function runMacInference() {
    if (l3.running) return;
    l3.running = true;
    const btn = document.getElementById("l3-run-btn");
    btn.disabled = true;

    const logBox = document.getElementById("l3-log");
    logBox.innerHTML = "";
    if (lab3D) lab3D.resetLevel3Run();
    const mac = new E.HardwareMAC(l3.inputWidth, 16, l3.zeroSkip);

    // 计算 8-bit 标准无优化的参考基准能耗（4 次 8-bit MAC = 9152 次 NAND）
    const baselineNands = 9152;
    let totalNands = 0;

    const nodeIn = document.getElementById("mac-node-in");
    const nodeMul = document.getElementById("mac-node-mul");
    const nodeAcc = document.getElementById("mac-node-acc");

    for (let i = 0; i < l3.features.length; i++) {
      const f = l3.features[i];
      const featCard = document.getElementById(`feat-card-${i}`);
      const info = mac.step(f.x, f.w);
      totalNands += info.nandCalls;
      addGlobalNands(info.nandCalls);

      vfx.spawnBeam(featCard, nodeIn, info.skipped ? "#34d399" : "#22d3ee");
      if (lab3D) lab3D.pulseLevel3Step(i, info.accValue, info.skipped);

      document.getElementById("mac-cur-in").textContent = `${f.x} × ${f.w}`;
      document.getElementById("mac-cur-in-bits").textContent = `x: ${info.xBits}\nw: ${info.wBits}`;
      nodeIn.classList.add("pulse");

      await new Promise((r) => setTimeout(r, 220));
      nodeIn.classList.remove("pulse");

      document.getElementById("mac-cur-prod").textContent = info.skipped ? "SKIP!" : info.product;
      document.getElementById("mac-cur-mul-tag").textContent = info.skipped
        ? "零值跳过 · 乘法器休眠"
        : `${l3.inputWidth}-bit 纯 NAND 乘法`;
      nodeMul.classList.add(info.skipped ? "skip-pulse" : "pulse");

      if (info.skipped) {
        SFX.playSkip();
      } else {
        SFX.playPulse(i + 2, true);
      }
      vfx.spawnBeam(nodeMul, nodeAcc, info.skipped ? "#34d399" : "#fbbf24");

      await new Promise((r) => setTimeout(r, 240));
      nodeMul.classList.remove("pulse", "skip-pulse");

      document.getElementById("mac-cur-acc").textContent = info.accValue;
      document.getElementById("mac-cur-acc-bits").textContent = info.accBits;
      nodeAcc.classList.add("pulse");

      // 更新能量槽（满槽按 120 计，80 位于 66.6% 处）
      const pct = Math.min(100, (info.accValue / 120) * 100);
      document.getElementById("mac-score-bar").style.width = `${pct}%`;
      document.getElementById("mac-score-label").textContent = `${info.accValue} / 80`;

      // 更新能耗仪表
      document.getElementById("l3-total-nands").textContent = totalNands.toLocaleString();
      document.getElementById("l3-total-trans").textContent = (totalNands * 4).toLocaleString();
      const savePct = Math.max(0, Math.round(((baselineNands - totalNands) / baselineNands) * 100));
      document.getElementById("l3-eco-save").textContent = `${savePct}%`;

      const line = document.createElement("div");
      line.className = "log-line" + (info.skipped ? " skip" : "");
      line.textContent = info.skipped
        ? `[拍 ${i + 1}] ${f.name}: ${f.x}×${f.w} -> ⚡零值跳过！仅耗 ${info.nandCalls} 次 NAND`
        : `[拍 ${i + 1}] ${f.name}: ${f.x}×${f.w}=${info.product} -> 累加=${info.accValue} | 耗 ${info.nandCalls} 次 NAND`;
      logBox.appendChild(line);
      logBox.scrollTop = logBox.scrollHeight;

      await new Promise((r) => setTimeout(r, 240));
      nodeAcc.classList.remove("pulse");
    }

    const finalScore = E.bitsToInt(mac.accBits);
    const decCard = document.getElementById("l3-decision");
    decCard.classList.remove("rain", "sun");

    if (finalScore >= 80) {
      decCard.classList.add("rain");
      document.getElementById("l3-dec-icon").textContent = "☔";
      document.getElementById("l3-dec-title").textContent = `AI 决策：带伞！(得分 ${finalScore} ≥ 80)`;
      document.getElementById("l3-dec-sub").textContent =
        "纯 0/1 开关驱动的 MAC 神经元已激活，建议带伞防雨！";
    } else {
      decCard.classList.add("sun");
      document.getElementById("l3-dec-icon").textContent = "☀️";
      document.getElementById("l3-dec-title").textContent = `AI 决策：轻装出门！(得分 ${finalScore} < 80)`;
      document.getElementById("l3-dec-sub").textContent =
        "未达到激活阈值，天气不错，放心出门！";
    }

    const pos = vfx.centerOf(decCard);
    vfx.spawnBurst(pos.x, pos.y, finalScore >= 80 ? "#38bdf8" : "#fbbf24", 24);
    if (lab3D) lab3D.finishLevel3Decision(finalScore);

    l3.doneRun = true;
    markGoalDone("g3-run", "任务 A：成功用纯 NAND 门跑通 AI 神经元推理！");

    const finalSavePct = Math.round(((baselineNands - totalNands) / baselineNands) * 100);
    if (finalSavePct >= 45) {
      l3.doneEco = true;
      markGoalDone("g3-eco", `任务 B：芯片节能黑科技生效！能耗狂降 ${finalSavePct}%！`);
      showToast(`⚡ 漂亮！底层 NAND 门翻转直接砍掉 ${finalSavePct}%！这就是量化与稀疏加速的威力！`);
    }

    if (l3.doneRun && l3.doneEco) {
      markLevelCleared(3, "LV.3 AI 心脏 MAC 引擎");
    }

    btn.disabled = false;
    l3.running = false;
  }

  document.getElementById("l3-run-btn").addEventListener("click", runMacInference);
  renderL3Features();

  // =========================================================================
  // 6. LEVEL 4: BOSS 关 — 解救混合精度爆缸危机
  // =========================================================================
  const l4 = {
    accWidth: 8,
    crashed: false,
    fixed: false,
  };

  function syncBossExpected() {
    const x = Math.max(1, Math.min(255, Number(document.getElementById("l4-x").value) || 20));
    const w = Math.max(1, Math.min(255, Number(document.getElementById("l4-w").value) || 20));
    document.getElementById("l4-expected").textContent = x * w;
  }

  document.getElementById("l4-x").addEventListener("input", syncBossExpected);
  document.getElementById("l4-w").addEventListener("input", syncBossExpected);

  document.querySelectorAll("#l4-acc-seg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      l4.accWidth = Number(btn.dataset.acc);
      document.querySelectorAll("#l4-acc-seg .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      SFX.playSwitch(1);
      if (lab3D) lab3D.syncLevel4Arch(l4.accWidth);
    });
  });

  document.getElementById("l4-run-btn").addEventListener("click", () => {
    const x = Math.max(1, Math.min(255, Number(document.getElementById("l4-x").value) || 20));
    const w = Math.max(1, Math.min(255, Number(document.getElementById("l4-w").value) || 20));
    const expected = x * w;
    document.getElementById("l4-expected").textContent = expected;

    const mac = new E.HardwareMAC(8, l4.accWidth, false);
    const res = mac.step(x, w);
    addGlobalNands(res.nandCalls);

    const monitor = document.getElementById("boss-monitor");
    const bossCard = document.getElementById("boss-card");
    const statusBanner = document.getElementById("l4-status-banner");
    const hwOutEl = document.getElementById("l4-hw-out");
    const errEl = document.getElementById("l4-err");
    const bitsEl = document.getElementById("l4-bits");
    const explainEl = document.getElementById("l4-explain");

    hwOutEl.textContent = res.accValue;
    const err = res.accValue - expected;
    errEl.textContent = err === 0 ? "0 (完美精准)" : `${err} (严重算崩!)`;
    bitsEl.textContent = res.accBits;

    monitor.classList.remove("crash", "safe");

    if (res.overflow || err !== 0) {
      monitor.classList.add("crash");
      bossCard.classList.remove("shaking");
      void bossCard.offsetWidth; // 强制重绘重播抖动动画
      bossCard.classList.add("shaking");

      hwOutEl.style.color = "#fb7185";
      errEl.style.color = "#fb7185";
      statusBanner.textContent = `🔴 警报！${l4.accWidth}-bit 累加器爆缸溢出！(消耗 ${res.nandCalls} 次 NAND)`;
      explainEl.innerHTML =
        `数学答案是 <strong>${expected}</strong>，但 <strong>${l4.accWidth}-bit</strong> 寄存器最多装 ${Math.pow(2, l4.accWidth) - 1}，` +
        `高位信号被硬生生截断，硬件输出了离谱的 <strong>${res.accValue}</strong>！快把上方累加器升级到 16-bit 或 24-bit 救场！`;

      SFX.playAlarm();
      vfx.spawnSparks(monitor, 55);
      if (lab3D) lab3D.triggerLevel4Result(true);

      l4.crashed = true;
      markGoalDone("g4-crash", "步骤 1：已亲眼目睹 8-bit 累加器溢出事故！");
    } else {
      monitor.classList.add("safe");
      hwOutEl.style.color = "#34d399";
      errEl.style.color = "#34d399";
      statusBanner.textContent = `🟢 危机解除！${l4.accWidth}-bit 混合精度架构稳定通过！(消耗 ${res.nandCalls} 次 NAND)`;
      explainEl.innerHTML =
        `恭喜！用 <strong>8-bit 输入乘法 + ${l4.accWidth}-bit 宽累加器</strong>，既保留了低位宽输入的高效率，又彻底消灭了溢出误差——这就是英伟达 GPU Tensor Core 混合精度的核心秘密！`;

      vfx.spawnBeam(document.getElementById("l4-run-btn"), monitor, "#34d399");
      if (lab3D) lab3D.triggerLevel4Result(false);

      if (expected > 255) {
        l4.fixed = true;
        markGoalDone("g4-fix", `步骤 2：已升级至 ${l4.accWidth}-bit 混合精度，误差归零！`);
        if (l4.crashed && l4.fixed) {
          markLevelCleared(4, "BOSS 关：解救混合精度危机");
          showVictoryCard();
        } else {
          showToast("💡 完美算对！也可以试试先切回 8-bit 感受一下爆缸火花，就能解锁最终通关证书哦！");
        }
      } else {
        showToast("💡 这个乘积 ≤ 255，试着把 x×w 调大到 256 以上（比如 20×20）来挑战 Boss 吧！");
      }
    }
  });

  function showVictoryCard() {
    const vic = document.getElementById("victory-card");
    vic.classList.remove("hidden");
    document.getElementById("vic-stats").textContent =
      `本局累计真实驱动底层 NAND 门：${state.globalNands.toLocaleString()} 次（约 ${(state.globalNands * 4).toLocaleString()} 次晶体管开关）`;
  }
})();
