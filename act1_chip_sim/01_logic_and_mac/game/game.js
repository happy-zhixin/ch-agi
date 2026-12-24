/**
 * 硅基创世纪 2.0 · 街机 3D 交互芯片游戏主控制器
 * LV.1 创世开关 NAND
 * LV.2 二进制能量炮（30秒秒懂二进制！）
 * LV.3 满 2 进 1 连击多米诺（支持单步慢放人话解说 + 4连爆表！）
 * LV.4 AI 芯片过热大作战（5波 AI 危机生存挑战：量化降温 / 零值跳过 / 16-bit 防爆缸！）
 */
(function () {
  const E = window.NandEngine;
  const SFX = window.SoundFX;

  // =========================================================================
  // 1. 2D 叠加粒子特效画布
  // =========================================================================
  class Vfx2D {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.particles = [];
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.loop();
    }
    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }
    burst(x, y, color = "#22d3ee", count = 26) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = 2.2 + Math.random() * 5;
        this.particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          size: 2 + Math.random() * 3.2, alpha: 1, decay: 0.02 + Math.random() * 0.016, color,
        });
      }
    }
    celebrate() {
      const cols = ["#22d3ee", "#34d399", "#fbbf24", "#a78bfa"];
      for (let i = 0; i < 4; i++) {
        setTimeout(() => {
          this.burst(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * (0.2 + Math.random() * 0.3), cols[i], 32);
        }, i * 150);
      }
    }
    loop() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.alpha -= p.decay;
        if (p.alpha <= 0) { this.particles.splice(i, 1); continue; }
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
  const vfx = new Vfx2D(document.getElementById("vfx-canvas"));

  // =========================================================================
  // 2. 全局状态、向导解说、连击弹窗与 3D 联动
  // =========================================================================
  const state = {
    level: 1,
    score: 0,
    nands: 0,
    cleared: { 1: false, 2: false, 3: false, 4: false },
  };

  function addScore(pts) {
    state.score += pts;
    document.getElementById("global-score").textContent = state.score.toLocaleString();
  }

  function addNands(n) {
    state.nands += n;
    document.getElementById("global-nand-count").textContent = state.nands.toLocaleString();
  }

  function setGuide(msg) {
    document.getElementById("guide-text").innerHTML = msg;
  }

  let comboTimer = null;
  function flashCombo(text, color = "#fbbf24") {
    const el = document.getElementById("combo-overlay");
    el.textContent = text;
    el.style.color = color;
    el.classList.add("show");
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => el.classList.remove("show"), 1300);
  }

  function showToast(msg) {
    const c = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function markGoalDone(id, text) {
    const el = document.getElementById(id);
    if (!el || el.classList.contains("done")) return false;
    el.classList.add("done");
    el.innerHTML = "✅ " + text;
    return true;
  }

  function markLevelCleared(lvl, name) {
    if (state.cleared[lvl]) return;
    state.cleared[lvl] = true;
    const tab = document.querySelector(`.level-tab[data-level="${lvl}"]`);
    const badge = document.getElementById(`badge-${lvl}`);
    if (tab) tab.classList.add("cleared");
    if (badge) badge.textContent = "已通关 ✓";
    document.getElementById("cleared-count").textContent = Object.values(state.cleared).filter(Boolean).length;
    addScore(300);
    SFX.playSuccess();
    vfx.celebrate();
    showToast(lvl === 4 ? "🏆 全关制霸！解锁【3D AI 芯片总指挥官】！" : `🎉 通关【${name}】+300 分！去下一关玩玩吧！`);
  }

  const hudInfo = {
    1: ["3D LIVE · LV.1 创世开关 NAND", "拖拽旋转 · 直接点击 3D 里那两根拨杆试试！", "欢迎来到实验室！芯片最底层只有 1 种开关（NAND）：只有 A 和 B 全开(1)时灯才灭，其余全亮！"],
    2: ["3D LIVE · LV.2 二进制能量炮", "直接点击 3D 能量塔（+8/+4/+2/+1）充能，凑齐目标一炮轰碎！", "忘掉枯燥公式！玩 30 秒打靶游戏：点亮 8、4、2、1 能量塔凑齐前方数字，按【发射激光炮】轰碎它！"],
    3: ["3D LIVE · LV.3 满 2 进 1 连击多米诺", "每个 3D 芯片头顶都有清晰数字标签，点【单步慢放】一格格看懂！", "记住一句话：芯片只有 0 和 1，所以像 2048 一样【满 2 进 1】！两个 1 撞在一起留 0，往左弹飞一颗金色进位球！"],
    4: ["3D LIVE · BOSS AI 芯片过热大作战", "用右边 3 大硬件神技应对 5 波来袭订单，防止芯片烧毁或爆缸！", "终极挑战来啦！作为 AI 芯片指挥官，请根据每波订单的陷阱，切换 4-bit 降温、零值跳过护盾或 16-bit 防爆缸！"],
  };

  let lab3D = null;
  if (window.ChipLab3D) {
    lab3D = new window.ChipLab3D(document.getElementById("scene-3d-mount"), {
      onToggleL1: (key) => {
        const btn = document.getElementById(key === "a" ? "l1-sw-a" : "l1-sw-b");
        if (btn) btn.click();
      },
      onToggleCannonBit: (bitIndex) => {
        toggleCannonBit(bitIndex);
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
      e.currentTarget.textContent = on ? "🎥 巡航中" : "🎥 自动巡航";
    });
    document.getElementById("btn-3d-expand").addEventListener("click", (e) => {
      const wrap = document.getElementById("viewport-3d-wrap");
      const ex = wrap.classList.toggle("expanded");
      SFX.playSwitch(ex ? 1 : 0);
      e.currentTarget.textContent = ex ? "🗗 还原尺寸" : "⛶ 展开大图";
      setTimeout(() => lab3D.resize(), 320);
    });
  }

  // 关卡切换
  document.querySelectorAll(".level-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const lvl = Number(tab.dataset.level);
      state.level = lvl;
      SFX.playSwitch(1);
      document.querySelectorAll(".level-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".level-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(`level-${lvl}`).classList.add("active");

      const h = hudInfo[lvl];
      document.getElementById("hud-3d-title").textContent = h[0];
      document.getElementById("hud-3d-tip").textContent = h[1];
      setGuide(h[2]);

      if (lab3D) {
        lab3D.setLevel(lvl);
        if (lvl === 2) lab3D.syncLevel2Cannon(l2.bitsVal, l2.target);
        if (lvl === 4) syncL4To3D();
      }
    });
  });

  document.getElementById("sound-toggle").addEventListener("click", (e) => {
    const on = SFX.toggle();
    e.currentTarget.textContent = on ? "🔊 音效开" : "🔇 已静音";
  });

  // =========================================================================
  // 3. LV.1: NAND 创世开关
  // =========================================================================
  const l1 = { a: 0, b: 0, collected: new Set(), notOk: false, andOk: false };

  function updateL1(animate) {
    const before = E.getGateCounter();
    const y = E.NAND(l1.a, l1.b);
    addNands(E.getGateCounter() - before);

    document.getElementById("l1-led-y").classList.toggle("on", y === 1);
    document.getElementById("l1-out-val").textContent = y;
    if (lab3D) lab3D.updateLevel1(l1.a, l1.b, y, animate);

    const key = `${l1.a}${l1.b}`;
    l1.collected.add(key);
    document.querySelectorAll("#l1-truth-grid .truth-cell").forEach((c) => {
      c.classList.toggle("collected", l1.collected.has(c.dataset.pair));
      c.classList.toggle("current", c.dataset.pair === key);
    });
    document.getElementById("g1-truth-num").textContent = l1.collected.size;

    if (animate) {
      setGuide(
        y === 0
          ? "Aha！看到没？只有当 <strong>A=1 且 B=1</strong> 时，NAND 输出才会熄灭变成 0！"
          : `当前 A=${l1.a}, B=${l1.b} → 输出 <strong>Y=1</strong>（灯亮）。继续把 4 种组合收齐！`
      );
    }
    if (l1.collected.size === 4 && markGoalDone("g1-truth", "任务 A：已集齐 NAND 全部 4 种组合！")) {
      addScore(100);
      SFX.playCombo(2);
      checkL1();
    }
  }

  ["a", "b"].forEach((k) => {
    const btn = document.getElementById(`l1-sw-${k}`);
    btn.addEventListener("click", () => {
      l1[k] = l1[k] === 0 ? 1 : 0;
      btn.classList.toggle("on", l1[k] === 1);
      btn.querySelector(".sw-knob").textContent = l1[k];
      SFX.playSwitch(l1[k]);
      updateL1(true);
    });
  });

  document.querySelectorAll(".opt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const { puzzle, choice } = btn.dataset;
      if (puzzle === "not") {
        const s = document.getElementById("verify-not");
        if (choice === "short") {
          const b = E.getGateCounter();
          const t0 = E.NOT(0), t1 = E.NOT(1);
          addNands(E.getGateCounter() - b);
          btn.classList.add("correct");
          document.getElementById("puzzle-not").classList.add("solved");
          document.getElementById("status-not").textContent = "已通关 ✓";
          s.textContent = `✅ 验证通过！NAND(0,0)=${t0}，NAND(1,1)=${t1}！`;
          s.style.color = "#6ee7b7";
          l1.notOk = true;
          addScore(100);
          SFX.playCombo(3);
          setGuide("漂亮！把一根线拆成两股同时插进 NAND，就变出了【非门 NOT】！");
        } else {
          btn.classList.add("wrong");
          s.textContent = "❌ 固定接 0 的话输出永远是 1，翻转不了哦！再试另一个！";
          s.style.color = "#fda4af";
          SFX.playAlarm();
          setTimeout(() => btn.classList.remove("wrong"), 400);
        }
      } else if (puzzle === "and") {
        const s = document.getElementById("verify-and");
        if (choice === "double") {
          const b = E.getGateCounter();
          const r = [E.AND(0, 0), E.AND(0, 1), E.AND(1, 0), E.AND(1, 1)];
          addNands(E.getGateCounter() - b);
          btn.classList.add("correct");
          document.getElementById("puzzle-and").classList.add("solved");
          document.getElementById("status-and").textContent = "已通关 ✓";
          s.textContent = `✅ 全绿通过！输出序列：${r.join(", ")}（全 1 才亮！）`;
          s.style.color = "#6ee7b7";
          l1.andOk = true;
          addScore(100);
          SFX.playCombo(4);
          setGuide("太棒了！负负得正：NAND 后面再接个 NOT 门，就拼出了【与门 AND】！");
        } else {
          btn.classList.add("wrong");
          s.textContent = "❌ 并联两个 NAND 不会反转结果哦，想想怎么“负负得正”！";
          s.style.color = "#fda4af";
          SFX.playAlarm();
          setTimeout(() => btn.classList.remove("wrong"), 400);
        }
      }
      if (l1.notOk && l1.andOk) {
        markGoalDone("g1-craft", "任务 B：已用纯 NAND 拼出 NOT 与 AND 门！");
        checkL1();
      }
    });
  });

  function checkL1() {
    if (l1.collected.size === 4 && l1.notOk && l1.andOk) markLevelCleared(1, "LV.1 创世开关 NAND");
  }
  updateL1(false);

  // =========================================================================
  // 4. LV.2: 二进制能量炮（30秒秒懂二进制！）
  // =========================================================================
  const cannonTargets = [13, 6, 11, 15, 9, 5, 14, 7, 10, 12];
  const l2 = {
    bitsVal: 0,
    targetIdx: 0,
    target: 13,
    hits: 0,
    combo: 0,
  };

  function renderCannonUI() {
    document.getElementById("l2-target-val").textContent = l2.target;
    document.getElementById("l2-current-val").textContent = l2.bitsVal;
    const binStr = l2.bitsVal.toString(2).padStart(4, "0");
    document.getElementById("l2-bin-text").textContent = binStr;

    const terms = [8, 4, 2, 1].map((w, idx) => ((l2.bitsVal >> (3 - idx)) & 1 ? w : 0));
    document.getElementById("l2-formula-text").textContent = `${terms.join(" + ")} = ${l2.bitsVal}`;

    document.querySelectorAll(".tower-btn").forEach((btn) => {
      const bit = Number(btn.dataset.bit);
      const on = ((l2.bitsVal >> bit) & 1) === 1;
      btn.classList.toggle("on", on);
      document.getElementById(`cb-state-${bit}`).textContent = on ? "已充能 ⚡ (1)" : "关 (0)";
    });

    if (lab3D) lab3D.syncLevel2Cannon(l2.bitsVal, l2.target);
  }

  function toggleCannonBit(bitIndex) {
    l2.bitsVal ^= 1 << bitIndex;
    SFX.playSwitch((l2.bitsVal >> bitIndex) & 1);
    renderCannonUI();
    if (l2.bitsVal === l2.target) {
      setGuide(`🔥 完美！<code>${l2.bitsVal.toString(2).padStart(4, "0")}</code> 刚好等于 <strong>${l2.target}</strong>！快按【🔥 发射 3D 激光炮】轰碎它！`);
    }
  }

  document.querySelectorAll(".tower-btn").forEach((btn) => {
    btn.addEventListener("click", () => toggleCannonBit(Number(btn.dataset.bit)));
  });

  document.getElementById("l2-clear-btn").addEventListener("click", () => {
    l2.bitsVal = 0;
    SFX.playSwitch(0);
    renderCannonUI();
  });

  document.getElementById("l2-hint-btn").addEventListener("click", () => {
    const parts = [8, 4, 2, 1].filter((w, idx) => (l2.target >> (3 - idx)) & 1);
    setGuide(`💡 悄悄告诉你：把 <strong>${parts.join(" + ")}</strong> 这几座炮塔点亮，加起来正好是 ${l2.target}！`);
    SFX.playPulse(4, false);
  });

  document.getElementById("l2-fire-btn").addEventListener("click", () => {
    if (l2.bitsVal === 0) {
      setGuide("炮塔还没充能呢！先点击上面的 <strong>+8 / +4 / +2 / +1</strong> 能量塔！");
      SFX.playAlarm();
      return;
    }

    // 顺手用真实底层 XOR 比较器检查是否完全匹配目标！
    const before = E.getGateCounter();
    const aBits = E.intToBits(l2.bitsVal, 4);
    const tBits = E.intToBits(l2.target, 4);
    let diff = 0;
    for (let i = 0; i < 4; i++) diff = E.OR(diff, E.XOR(aBits[i], tBits[i]));
    addNands(E.getGateCounter() - before);

    const hit = diff === 0;
    SFX.playLaser();
    if (lab3D) lab3D.fireLevel2Cannon(l2.bitsVal, hit);

    if (hit) {
      l2.hits += 1;
      l2.combo += 1;
      const pts = 100 + l2.combo * 25;
      addScore(pts);
      SFX.playCombo(l2.combo);
      flashCombo(`🎯 轰碎目标 ${l2.target}! COMBO x${l2.combo} (+${pts})`, "#34d399");
      document.getElementById("g2-hit-num").textContent = Math.min(4, l2.hits);

      setGuide(
        `💥 漂亮！<strong>${l2.target}</strong> 在芯片眼里其实就是 <code>${l2.target.toString(2).padStart(4, "0")}</code>！你已经秒懂二进制编码啦！`
      );

      if (l2.hits >= 4) {
        markGoalDone("g2-hits", "任务完成：连续轰碎 4 个护盾，彻底秒懂二进制！");
        markLevelCleared(2, "LV.2 二进制能量炮");
      }

      // 刷下一个目标
      setTimeout(() => {
        l2.targetIdx = (l2.targetIdx + 1) % cannonTargets.length;
        l2.target = cannonTargets[l2.targetIdx];
        l2.bitsVal = 0;
        renderCannonUI();
      }, 650);
    } else {
      l2.combo = 0;
      SFX.playAlarm();
      const hint = l2.bitsVal < l2.target ? "火力太小了，再多开几座炮塔！" : "火力超标了，关掉一座大炮塔试试！";
      flashCombo(`❌ 火力 ${l2.bitsVal} ≠ 目标 ${l2.target}`, "#fb7185");
      setGuide(`差点打穿！当前总火力是 <strong>${l2.bitsVal}</strong>，但护盾需要精准 <strong>${l2.target}</strong>。${hint}`);
    }
  });

  renderCannonUI();

  // =========================================================================
  // 5. LV.3: 满 2 进 1 连击多米诺（4 位秒懂版 + 单步慢放！）
  // =========================================================================
  const l3 = {
    a: 5,
    b: 3,
    stepIdx: 0,
    trace: null,
    result: null,
    carryCombo: 0,
    maxCombo: 0,
    runningAuto: false,
    doneBasic: false,
    doneCombo: false,
  };

  function buildDominoUI() {
    const rowA = document.getElementById("l3-bits-a");
    const rowB = document.getElementById("l3-bits-b");
    const cells = document.getElementById("l3-cells");
    rowA.innerHTML = "";
    rowB.innerHTML = "";
    cells.innerHTML = "";

    // 高位 8 在左，低位 1 在右
    for (let i = 3; i >= 0; i--) {
      const w = 1 << i;
      const makeBtn = (which) => {
        const btn = document.createElement("button");
        btn.className = "bit-btn";
        btn.dataset.bit = i;
        btn.innerHTML = `<span class="b-val">0</span><span class="b-weight">(×${w})</span>`;
        btn.addEventListener("click", () => {
          l3[which] ^= w;
          SFX.playSwitch((l3[which] >> i) & 1);
          resetDominoRun();
          syncDominoInputs();
        });
        return btn;
      };
      rowA.appendChild(makeBtn("a"));
      rowB.appendChild(makeBtn("b"));

      const cell = document.createElement("div");
      cell.className = "fa-cell";
      cell.id = `d-cell-${i}`;
      cell.innerHTML = `
        <div class="fa-idx">第 ${i + 1} 档 (权重 ${w})</div>
        <div class="fa-math" id="d-math-${i}">等待通电</div>
        <div class="fa-carry" id="d-carry-${i}">进位: --</div>
        <div class="fa-sum" id="d-sum-${i}">-</div>
      `;
      cells.appendChild(cell);
    }
    syncDominoInputs();
  }

  function syncDominoInputs() {
    document.getElementById("l3-dec-a").textContent = l3.a;
    document.getElementById("l3-dec-b").textContent = l3.b;
    ["a", "b"].forEach((which) => {
      document.querySelectorAll(`#l3-bits-${which} .bit-btn`).forEach((btn) => {
        const i = Number(btn.dataset.bit);
        const v = (l3[which] >> i) & 1;
        btn.classList.toggle("on", v === 1);
        btn.querySelector(".b-val").textContent = v;
      });
    });
  }

  function resetDominoRun() {
    l3.stepIdx = 0;
    l3.trace = null;
    l3.result = null;
    l3.carryCombo = 0;
    l3.maxCombo = 0;
    for (let i = 0; i < 4; i++) {
      const c = document.getElementById(`d-cell-${i}`);
      c.classList.remove("active", "carry-hot");
      document.getElementById(`d-math-${i}`).textContent = "等待通电";
      const ce = document.getElementById(`d-carry-${i}`);
      ce.textContent = "进位: --";
      ce.classList.remove("hot");
      const se = document.getElementById(`d-sum-${i}`);
      se.textContent = "-";
      se.classList.remove("one");
    }
    document.getElementById("l3-ovf-led").classList.remove("alarm");
    document.getElementById("l3-ovf-val").textContent = "0";
    document.getElementById("l3-sum-dec").textContent = "--";
    document.getElementById("l3-sum-bin").textContent = "----";
    document.getElementById("l3-sum-formula").textContent = "";
    document.getElementById("l3-nand-used").textContent = "0";
    document.getElementById("l3-combo-max").textContent = "0x";
    if (lab3D) lab3D.resetLevel3Adder();
  }

  function prepareDominoCalc() {
    if (l3.trace) return;
    const before = E.getGateCounter();
    l3.result = E.nBitAdder(E.intToBits(l3.a, 4), E.intToBits(l3.b, 4));
    l3.totalNands = E.getGateCounter() - before;
    l3.trace = l3.result.trace;
    addNands(l3.totalNands);
  }

  function executeOneDominoStep() {
    if (l3.stepIdx >= 4) {
      resetDominoRun();
    }
    prepareDominoCalc();

    const i = l3.stepIdx;
    const st = l3.trace[i];
    const w = 1 << i;
    const rawSum = st.a + st.b + st.carryIn;

    for (let k = 0; k < 4; k++) document.getElementById(`d-cell-${k}`).classList.remove("active");
    const cell = document.getElementById(`d-cell-${i}`);
    cell.classList.add("active");

    document.getElementById(`d-math-${i}`).textContent = `${st.a} + ${st.b}${st.carryIn ? " + 进位1" : ""} = ${rawSum}`;
    const cEl = document.getElementById(`d-carry-${i}`);
    const sEl = document.getElementById(`d-sum-${i}`);
    sEl.textContent = st.sum;
    sEl.classList.toggle("one", st.sum === 1);

    if (st.carryOut === 1) {
      l3.carryCombo += 1;
      l3.maxCombo = Math.max(l3.maxCombo, l3.carryCombo);
      cEl.textContent = "🔥 满2进1! 弹火球→";
      cEl.classList.add("hot");
      cell.classList.add("carry-hot");
      SFX.playCombo(l3.carryCombo);
      flashCombo(i === 3 ? `💥 ${l3.carryCombo}x 爆表大满贯!!` : `🔥 ${l3.carryCombo}x CARRY COMBO!`, "#fbbf24");
    } else {
      l3.carryCombo = 0;
      cEl.textContent = "无进位";
      SFX.playPulse(i, false);
    }

    if (lab3D) lab3D.pulseLevel3Bit(i, st.sum, st.carryOut);

    // 超级大白话解说！
    const nextHint =
      st.carryOut === 1
        ? i < 3
          ? `<strong>满 2 进 1 💥！</strong>本档留下 <strong>${st.sum}</strong>，把多出来的 1 打包成金色火球弹给左边（权重 ${w * 2}）！`
          : `<strong>💥 4 位芯片装不下啦！</strong>多出来的火球冲进了左侧【16 爆表区】，这就是硬件溢出！`
        : `没满 2，直接在本档留下 <strong>${st.sum}</strong>，不需要往左进位！`;

    document.getElementById("l3-narration").innerHTML =
      `👣 <strong>第 ${i + 1} 步（权重 ×${w} 档）</strong>：A 是 ${st.a}，B 是 ${st.b}${st.carryIn ? "，加上右边弹来的金色进位 1" : ""} → 一共是 <strong>${rawSum}</strong>。${nextHint}`;
    setGuide(`第 ${i + 1} 档：${st.a} + ${st.b}${st.carryIn ? " + 1" : ""} = ${rawSum} → 本档留 ${st.sum}，进位 ${st.carryOut}！`);

    document.getElementById("l3-nand-used").textContent = (i + 1) * 15;
    document.getElementById("l3-combo-max").textContent = `${l3.maxCombo}x`;

    l3.stepIdx += 1;

    // 4 步全部走完，汇总答案！
    if (l3.stepIdx === 4) {
      const decOut = E.bitsToInt(l3.result.bits);
      document.getElementById("l3-sum-dec").textContent = decOut;
      document.getElementById("l3-sum-bin").textContent = E.formatBits(l3.result.bits);
      const activeWeights = [8, 4, 2, 1].filter((wt, idx) => l3.result.bits[3 - idx] === 1);
      document.getElementById("l3-sum-formula").textContent =
        activeWeights.length > 0 ? `(${activeWeights.join(" + ")} = ${decOut})` : "(全 0 = 0)";

      if (l3.result.overflow === 1) {
        document.getElementById("l3-ovf-led").classList.add("alarm");
        document.getElementById("l3-ovf-val").textContent = "1";
        SFX.playAlarm();
        addScore(120);
        if (l3.maxCombo >= 4) {
          l3.doneCombo = true;
          markGoalDone("g3-combo", "任务 B：成功打出 4 连进位大爆表！");
        }
      } else {
        addScore(80);
      }

      if (l3.a === 5 && l3.b === 3 && decOut === 8) {
        l3.doneBasic = true;
        markGoalDone("g3-basic", "任务 A：亲眼看完 5 + 3 = 8 的 3 连进位！");
      }

      if (l3.doneBasic && l3.doneCombo) {
        markLevelCleared(3, "LV.3 满 2 进 1 多米诺");
      }
    }
  }

  async function runDominoAuto() {
    if (l3.runningAuto) return;
    l3.runningAuto = true;
    resetDominoRun();
    for (let k = 0; k < 4; k++) {
      executeOneDominoStep();
      await new Promise((r) => setTimeout(r, 420));
    }
    l3.runningAuto = false;
  }

  document.getElementById("l3-step-btn").addEventListener("click", () => {
    if (!l3.runningAuto) executeOneDominoStep();
  });
  document.getElementById("l3-auto-btn").addEventListener("click", runDominoAuto);

  document.querySelectorAll("[data-add-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [a, b] = btn.dataset.addPreset.split(",").map(Number);
      l3.a = a; l3.b = b;
      SFX.playSwitch(1);
      syncDominoInputs();
      resetDominoRun();
      document.getElementById("l3-narration").innerHTML =
        `已加载 <strong>${a} + ${b}</strong>！你可以点 <strong>【👣 单步慢放】</strong> 慢慢看懂每一格，也可以点 <strong>【⚡ 连击全速发射】</strong> 爽看多米诺！`;
    });
  });

  document.getElementById("l3-rand-add").addEventListener("click", () => {
    l3.a = Math.floor(Math.random() * 16);
    l3.b = Math.floor(Math.random() * 16);
    SFX.playSwitch(1);
    syncDominoInputs();
    resetDominoRun();
  });

  buildDominoUI();

  // =========================================================================
  // 6. LV.4: BOSS — AI 芯片过热大作战（5 波 AI 订单生存挑战！）
  // =========================================================================
  const waves = [
    {
      tag: "第 1 波 · 常规热身",
      title: "☔ 天气小助手：判断今天要不要带伞",
      desc: "输入都是温和的小数字（总分 105 ≤ 255），没有任何陷阱。直接用当前配置点击【⚡ 执行本波计算】热个身吧！",
      pairs: [[7, 6], [9, 5], [4, 2], [1, 10]],
      check: (cfg, res) => ({ ok: !res.overflow, reason: "热身任务完美通过！" }),
      tip: "第一波很轻松，直接点【⚡ 执行本波计算】体验纯 NAND 门算 AI 神经元！",
    },
    {
      tag: "第 2 波 · 🔥 高温警报！",
      title: "🌡️ 大模型高并发请求：芯片温度飙到 88°C！",
      desc: "再按 8-bit 满功耗算下去，芯片会直接过热烧毁（超过 100°C）！快把左侧【输入位宽】切到 4-bit 降温省电！",
      pairs: [[6, 5], [7, 4], [5, 3], [2, 6]],
      baseTemp: 88,
      check: (cfg, res) =>
        cfg.inputWidth === 4
          ? { ok: true, reason: "❄️ 4-bit 量化立大功！能耗暴降 46%，芯片成功降温至 56°C！" }
          : { ok: false, reason: "🔥 糟糕！8-bit 满载算力让温度冲破 100°C 过热警报！快切到【4-bit 降温省电】再试！" },
      tip: "高温危机！赶紧把右边 ① 输入位宽 切到【4-bit ❄️降温省电】，看 3D 核心缩小降温！",
    },
    {
      tag: "第 3 波 · 🛡️ 稀疏 0 数据潮！",
      title: "🖼️ AI 夜间图像识别：75% 的画面都是纯黑（数值 0）！",
      desc: "这波 4 个特征里有 3 个都是 0！如果傻傻硬算会白白耗光电池。快开启【② 零值跳过护盾】白嫖零耗电！",
      pairs: [[0, 9], [8, 0], [0, 7], [6, 5]],
      baseTemp: 72,
      check: (cfg, res) =>
        cfg.zeroSkip
          ? { ok: true, reason: `🛡️ 翡翠护盾生效！3 次 0 乘法直接跳过，本波仅触发 ${res.nands} 次 NAND 门！` }
          : { ok: false, reason: `⚡ 浪费电啦！你硬算了 3 个 0，白白消耗了 ${res.nands} 次 NAND 门！快打开【② 零值跳过】再试！` },
      tip: "发现大量 0 值数据！打开右边【② 零值跳过】开关，让 3D 芯片张开翡翠护盾省电！",
    },
    {
      tag: "第 4 波 · 💥 大数爆缸危机！",
      title: "🚨 高权重计算来袭：20 × 20 = 400！",
      desc: "8-bit 累加器上限只有 255！现在直接算会当场爆缸算出离谱的 144。快把【③ 累加器位宽】升级到 16-bit 升起金色防爆模块！",
      pairs: [[20, 20]],
      require8BitInput: true, // 20 > 15，演示 8-bit 乘 + 16-bit 累加的“混合精度”真谛！
      baseTemp: 65,
      check: (cfg, res) => {
        if (cfg.accWidth < 16 || res.overflow) {
          return {
            ok: false,
            reason: `💥 爆缸事故！数学答案 400，但 8-bit 累加器溢出了，硬件算成了离谱的 ${res.accValue}！快把 ③ 升级到【16-bit 防爆缸】！`,
          };
        }
        if (cfg.inputWidth < 8) {
          return {
            ok: false,
            reason: "⚠️ 注意：数字 20 超过了 4-bit 的输入上限(15)！请用【8-bit 输入 + 16-bit 累加器】的经典混合精度组合！",
          };
        }
        return { ok: true, reason: "🟢 危机解除！8-bit 输入 × 16-bit 宽累加器精准算出 400，误差归零！" };
      },
      tip: "数字 20 超过 4-bit 上限(15)，乘积 400 超过 8-bit 上限(255) → 必须用【8-bit 输入 + 16-bit 累加器】混合精度！",
    },
    {
      tag: "第 5 波 · 👑 终极混合大考！",
      title: "🌌 终极 AI 推理波：高并发大数 + 含大量 0 值！",
      desc: "同时来了大数 20×15=300 和三个 0 特征！要求：既不能爆缸（算出精准 300），又必须跳过所有 0 值省电！",
      pairs: [[20, 15], [0, 12], [0, 8], [14, 0]],
      baseTemp: 76,
      check: (cfg, res) => {
        if (cfg.inputWidth < 8) {
          return { ok: false, reason: "⚠️ 输入里有 20（大于 4-bit 最大值 15），输入位宽需要切回 8-bit 哦！" };
        }
        if (cfg.accWidth < 16 || res.overflow) {
          return { ok: false, reason: `💥 300 爆缸了（算成 ${res.accValue}）！需要 16-bit 宽累加器！` };
        }
        if (!cfg.zeroSkip) {
          return { ok: false, reason: "⚡ 算对了 300，但没开【零值跳过】，3 个 0 白白耗电超时了！打开它再战！" };
        }
        return { ok: true, reason: "👑 完美指挥！8-bit 输入 + 16-bit 宽累加 + 零值护盾，精准算出 300 且省电 75%！" };
      },
      tip: "终极三连招：8-bit 输入（装下 20）+ 16-bit 累加器（防 300 爆缸）+ 开启零值跳过（白嫖 3 个 0）！",
    },
  ];

  const l4 = {
    started: false,
    waveIdx: 0,
    clearedWaves: 0,
    inputWidth: 8,
    zeroSkip: false,
    accWidth: 8,
    temp: 42,
  };

  function syncL4To3D(customTitle, customSub, accent, overheat = false) {
    if (!lab3D) return;
    lab3D.syncLevel4Config({
      inputWidth: l4.inputWidth,
      zeroSkip: l4.zeroSkip,
      accWidth: l4.accWidth,
      titleText: customTitle || `芯片温度 ${l4.temp}°C`,
      subText: customSub || `${l4.inputWidth}-bit乘 · ${l4.accWidth}-bit加${l4.zeroSkip ? " · 🛡️护盾" : ""}`,
      accent: accent || (overheat ? "#fb7185" : l4.accWidth >= 16 ? "#34d399" : "#a78bfa"),
      overheat,
    });
  }

  function updateTempUI(temp) {
    l4.temp = temp;
    const bar = document.getElementById("l4-temp-bar");
    const val = document.getElementById("l4-temp-val");
    bar.style.width = `${Math.min(100, temp)}%`;
    if (temp >= 85) {
      val.textContent = `${temp}°C · 🔥 过热危险!`;
      val.style.color = "#fb7185";
    } else if (temp >= 65) {
      val.textContent = `${temp}°C · 🟡 偏热`;
      val.style.color = "#fbbf24";
    } else {
      val.textContent = `${temp}°C · 🟢 凉爽安全`;
      val.style.color = "#34d399";
    }
  }

  function appendBattleLog(msg, cls = "") {
    const box = document.getElementById("l4-battle-log");
    const line = document.createElement("div");
    line.className = "log-line " + cls;
    line.textContent = msg;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function loadWave(idx) {
    l4.waveIdx = idx;
    const w = waves[idx];
    document.getElementById("l4-wave-badge").textContent = `第 ${idx + 1} / ${waves.length} 波`;
    document.getElementById("l4-order-tag").textContent = w.tag;
    document.getElementById("l4-order-title").textContent = w.title;
    document.getElementById("l4-order-desc").textContent = w.desc;
    document.getElementById("l4-order-math").textContent =
      "本波乘累加负载：" + w.pairs.map(([x, wt]) => `${x}×${wt}`).join(" + ");

    const card = document.getElementById("l4-order-card");
    card.classList.remove("danger", "safe");
    if (w.baseTemp && w.baseTemp >= 80) card.classList.add("danger");

    updateTempUI(w.baseTemp || 48);
    setGuide(w.tip);
    syncL4To3D(w.tag, `温度 ${w.baseTemp || 48}°C · 等待指挥`, w.baseTemp >= 80 ? "#fb7185" : "#38bdf8", (w.baseTemp || 48) >= 85);
    document.getElementById("l4-action-btn").textContent = `⚡ 执行第 ${idx + 1} 波芯片计算！`;
  }

  document.querySelectorAll("#l4-width-seg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      l4.inputWidth = Number(btn.dataset.w);
      document.querySelectorAll("#l4-width-seg .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      SFX.playSwitch(1);
      syncL4To3D();
    });
  });

  document.getElementById("l4-zskip-btn").addEventListener("click", (e) => {
    l4.zeroSkip = !l4.zeroSkip;
    e.currentTarget.classList.toggle("on", l4.zeroSkip);
    e.currentTarget.textContent = l4.zeroSkip ? "ON 🛡️" : "OFF";
    SFX.playSwitch(l4.zeroSkip ? 1 : 0);
    syncL4To3D();
  });

  document.querySelectorAll("#l4-acc-seg .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      l4.accWidth = Number(btn.dataset.acc);
      document.querySelectorAll("#l4-acc-seg .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      SFX.playSwitch(1);
      syncL4To3D();
    });
  });

  document.getElementById("l4-action-btn").addEventListener("click", () => {
    if (!l4.started) {
      l4.started = true;
      l4.clearedWaves = 0;
      document.getElementById("victory-card").classList.add("hidden");
      document.getElementById("l4-battle-log").innerHTML = "";
      SFX.playSwitch(1);
      loadWave(0);
      return;
    }

    const w = waves[l4.waveIdx];
    const mac = new E.HardwareMAC(l4.inputWidth, l4.accWidth, l4.zeroSkip);
    let nands = 0;
    let lastInfo = null;
    w.pairs.forEach(([x, wt]) => {
      lastInfo = mac.step(x, wt);
      nands += lastInfo.nandCalls;
    });
    addNands(nands);

    const res = {
      accValue: lastInfo.accValue,
      overflow: mac.overflowed,
      nands,
    };

    const verdict = w.check(l4, res);
    const card = document.getElementById("l4-order-card");
    card.classList.remove("danger", "safe");

    if (verdict.ok) {
      card.classList.add("safe");
      updateTempUI(52);
      addScore(200);
      SFX.playCombo(l4.waveIdx + 2);
      if (lab3D) lab3D.triggerLevel4Burst(true);
      syncL4To3D(`✅ 第 ${l4.waveIdx + 1} 波通关!`, `消耗 ${nands} 次 NAND`, "#34d399", false);
      flashCombo(`✅ 第 ${l4.waveIdx + 1} 波危机化解! +200`, "#34d399");
      appendBattleLog(`[第 ${l4.waveIdx + 1} 波成功] ${verdict.reason}`, "ok");

      l4.clearedWaves = Math.max(l4.clearedWaves, l4.waveIdx + 1);
      document.getElementById("g4-wave-num").textContent = l4.clearedWaves;

      if (l4.waveIdx + 1 < waves.length) {
        const nextIdx = l4.waveIdx + 1;
        setTimeout(() => loadWave(nextIdx), 1100);
      } else {
        markGoalDone("g4-waves", "生存挑战完成：成功化解全部 5 波 AI 芯片危机！");
        markLevelCleared(4, "BOSS AI 芯片过热大作战");
        const vic = document.getElementById("victory-card");
        vic.classList.remove("hidden");
        document.getElementById("vic-stats").textContent =
          `最终街机得分：${state.score.toLocaleString()} 分 | 真实驱动底层 NAND 门：${state.nands.toLocaleString()} 次`;
        document.getElementById("l4-action-btn").textContent = "🏆 全部 5 波已通关！";
      }
    } else {
      card.classList.add("danger");
      updateTempUI(100);
      SFX.playAlarm();
      if (lab3D) lab3D.triggerLevel4Burst(false);
      syncL4To3D("💥 芯片告警!", "快调整右侧硬件开关!", "#fb7185", true);
      flashCombo("🚨 芯片告警！请调右侧硬件参数！", "#fb7185");
      appendBattleLog(`[第 ${l4.waveIdx + 1} 波失败] ${verdict.reason}`, "fail");
      setGuide(verdict.reason);
    }
  });

  document.getElementById("l4-replay-btn").addEventListener("click", () => {
    l4.started = true;
    document.getElementById("victory-card").classList.add("hidden");
    document.getElementById("l4-battle-log").innerHTML = "";
    loadWave(0);
  });
})();
