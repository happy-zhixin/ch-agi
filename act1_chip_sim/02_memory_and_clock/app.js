/**
 * 第一幕 · 第 2 关：记忆（寄存器）、时钟闭环 MAC、内存墙（SRAM vs DRAM）
 */
(function () {
  const SFX = window.SoundFX;

  const progress = { 1: false, 2: false, 3: false };

  function markStepDone(stepNum) {
    if (progress[stepNum]) return;
    progress[stepNum] = true;
    const tab = document.querySelector(`.step-tab[data-step="${stepNum}"]`);
    const mark = document.getElementById(`mark-${stepNum}`);
    if (tab) tab.classList.add("done");
    if (mark) mark.textContent = "已通透 ✓";
    const total = Object.values(progress).filter(Boolean).length;
    document.getElementById("cleared-num").textContent = total;
    if (SFX) SFX.playSuccess();
  }

  function switchStep(stepNum) {
    if (SFX) SFX.playSwitch(1);
    document.querySelectorAll(".step-tab").forEach((t) => {
      t.classList.toggle("active", Number(t.dataset.step) === stepNum);
    });
    document.querySelectorAll(".panel").forEach((p) => {
      p.classList.toggle("active", p.id === `step-${stepNum}`);
    });
  }

  document.querySelectorAll(".step-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchStep(Number(tab.dataset.step)));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => switchStep(Number(btn.dataset.goto)));
  });

  // =========================================================================
  // 实验 1：1-Bit 寄存器（锁住 1，再改输入为 0 验证它没忘）
  // =========================================================================
  const s1 = { data: 0, stored: 0, lockedOne: false };

  function renderS1() {
    const btn = document.getElementById("s1-data-btn");
    btn.classList.toggle("on", s1.data === 1);
    document.getElementById("s1-data-val").textContent = s1.data;
    document.getElementById("s1-wire-in").classList.toggle("high", s1.data === 1);

    const core = document.getElementById("s1-core");
    core.classList.toggle("stored-one", s1.stored === 1);
    document.getElementById("s1-stored-val").textContent = s1.stored;
  }

  document.getElementById("s1-data-btn").addEventListener("click", () => {
    s1.data = s1.data === 0 ? 1 : 0;
    if (SFX) SFX.playSwitch(s1.data);
    renderS1();

    if (s1.stored === 1 && s1.data === 0) {
      document.getElementById("s1-explain").innerHTML =
        "🎉 <strong>看到没！</strong>外部输入 <code>Data</code> 已经变成了 <strong>0</strong>，但只要没敲时钟，右边寄存器里依然牢牢锁着 <strong>1</strong>！这就是计算机“内存”的起点！";
      const goal = document.getElementById("goal-1");
      goal.classList.add("done");
      goal.textContent = "✅ 已验证：断掉外部输入后，寄存器依然牢牢记住了 1！";
      document.getElementById("s1-next-row").classList.remove("hidden");
      markStepDone(1);
    } else if (s1.data === 1 && s1.stored === 0) {
      document.getElementById("s1-explain").innerHTML =
        "👍 输入 <code>Data</code> 已经是 <strong>1</strong> 了，但右边寄存器还没变——因为时钟闸门关着！快按中间 <strong>【⏱️ 敲一拍 Clock】</strong> 把它写进去！";
    }
  });

  document.getElementById("s1-clock-btn").addEventListener("click", () => {
    s1.stored = s1.data;
    if (SFX) SFX.playPulse(5, true);
    const midWire = document.getElementById("s1-wire-mid");
    midWire.classList.add("pulse");
    setTimeout(() => midWire.classList.remove("pulse"), 260);
    renderS1();

    if (s1.stored === 1) {
      s1.lockedOne = true;
      document.getElementById("s1-state-text").textContent = "已锁入 1！现在试试把左边改回 0";
      document.getElementById("s1-explain").innerHTML =
        "⚡ <strong>咔哒！写入成功！</strong>现在再点一下左边的 <code>Data</code> 把它改回 <strong>0</strong>，见证芯片真正“记住”了它！";
    } else {
      document.getElementById("s1-state-text").textContent = "已锁入 0";
    }
  });

  renderS1();

  // =========================================================================
  // 实验 2：MAC + Register 时钟闭环自动算神经元
  // =========================================================================
  const neuronSteps = [
    { label: "云量", x: 7, w: 6 },
    { label: "湿度", x: 9, w: 5 },
    { label: "风速", x: 4, w: 2 },
    { label: "偏置", x: 1, w: 10 },
  ];
  const s2 = { idx: 0, acc: 0 };

  function renderS2Queue() {
    const box = document.getElementById("s2-queue");
    box.innerHTML = "";
    neuronSteps.forEach((st, i) => {
      const el = document.createElement("div");
      el.className = "q-item" + (i < s2.idx ? " done" : i === s2.idx ? " current" : "");
      el.textContent = `第 ${i + 1} 拍 [${st.label}] ${st.x} × ${st.w} = ${st.x * st.w}`;
      box.appendChild(el);
    });
  }

  function resetS2() {
    s2.idx = 0;
    s2.acc = 0;
    document.getElementById("s2-in-val").textContent = "等待第 1 拍";
    document.getElementById("s2-in-sub").textContent = "第 0 / 4 拍";
    document.getElementById("s2-mac-formula").textContent = "old + x×w";
    document.getElementById("s2-reg-val").textContent = "0";
    document.getElementById("s2-fb-val").textContent = "0";
    document.getElementById("s2-tick-btn").textContent = "⏱️ 敲下一拍时钟（第 1 拍）";
    document.getElementById("s2-tick-btn").disabled = false;
    renderS2Queue();
  }

  document.getElementById("s2-tick-btn").addEventListener("click", () => {
    if (s2.idx >= neuronSteps.length) return;
    const st = neuronSteps[s2.idx];
    const oldAcc = s2.acc;
    const prod = st.x * st.w;
    s2.acc = oldAcc + prod;
    s2.idx += 1;

    if (SFX) SFX.playPulse(s2.idx + 2, true);

    document.getElementById("s2-in-val").textContent = `${st.x} × ${st.w} = ${prod}`;
    document.getElementById("s2-in-sub").textContent = `第 ${s2.idx} / 4 拍（${st.label}）`;
    document.getElementById("s2-mac-formula").textContent = `${oldAcc} + ${prod} = ${s2.acc}`;
    document.getElementById("s2-reg-val").textContent = s2.acc;
    document.getElementById("s2-fb-val").textContent = s2.acc;

    ["s2-node-in", "s2-node-mac", "s2-node-reg"].forEach((id, k) => {
      const node = document.getElementById(id);
      setTimeout(() => {
        node.classList.add("pulse");
        setTimeout(() => node.classList.remove("pulse"), 240);
      }, k * 90);
    });

    renderS2Queue();

    if (s2.idx < neuronSteps.length) {
      document.getElementById("s2-tick-btn").textContent = `⏱️ 敲下一拍时钟（第 ${s2.idx + 1} 拍）`;
    } else {
      document.getElementById("s2-tick-btn").textContent = "✅ 4 拍全部算完（总分 105）";
      document.getElementById("s2-tick-btn").disabled = true;
      const g = document.getElementById("goal-2");
      g.classList.add("done");
      g.textContent = "✅ 已跑通时钟闭环：4 拍自动累加出 105！";
      document.getElementById("s2-next-row").classList.remove("hidden");
      markStepDone(2);
    }
  });

  document.getElementById("s2-reset-btn").addEventListener("click", () => {
    if (SFX) SFX.playSwitch(0);
    resetS2();
  });

  resetS2();

  // =========================================================================
  // 实验 3：SRAM vs DRAM 内存墙实测对比
  // =========================================================================
  const s3 = { arch: "dram", running: false, ranDram: false, ranSram: false };

  document.querySelectorAll("#s3-arch-tabs .arch-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (s3.running) return;
      s3.arch = btn.dataset.arch;
      document.querySelectorAll("#s3-arch-tabs .arch-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (SFX) SFX.playSwitch(1);
    });
  });

  async function animatePacket(pktId, durationMs) {
    const pkt = document.getElementById(pktId);
    pkt.classList.remove("hidden");
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      pkt.style.left = `${(i / steps) * 100}%`;
      await new Promise((r) => setTimeout(r, durationMs / steps));
    }
    pkt.classList.add("hidden");
  }

  document.getElementById("s3-run-btn").addEventListener("click", async () => {
    if (s3.running) return;
    s3.running = true;
    const runBtn = document.getElementById("s3-run-btn");
    runBtn.disabled = true;

    const timeline = document.getElementById("s3-timeline");
    timeline.innerHTML = "";
    const dramBox = document.getElementById("s3-dram-box");
    const sramBox = document.getElementById("s3-sram-box");
    const macBox = document.getElementById("s3-mac-box");
    const sramStatus = document.getElementById("s3-sram-status");
    const macState = document.getElementById("s3-mac-state");

    let cycles = 0;
    let macCycles = 0;
    let energy = 0;
    const totalTasks = 8;
    sramStatus.textContent = "缓存：空";

    for (let i = 1; i <= totalTasks; i++) {
      document.getElementById("s3-step-prog").textContent = `进度：${i} / ${totalTasks} 次计算`;

      if (s3.arch === "dram") {
        // 方案 A：每次都从片外 DRAM 搬运（20拍，耗能100）
        dramBox.classList.add("hot");
        macState.textContent = "😴 干瞪眼等 DRAM...";
        await animatePacket("s3-pkt-dram", 240);
        dramBox.classList.remove("hot");

        cycles += 20;
        energy += 100;
        const b1 = document.createElement("div");
        b1.className = "tl-blk tl-dram";
        b1.title = "等 DRAM 搬数据：20 拍";
        timeline.appendChild(b1);
      } else {
        // 方案 B：仅第 1 次从 DRAM 预载到片上 SRAM，其余 7 次直接秒读片上 SRAM！
        if (i === 1) {
          dramBox.classList.add("hot");
          macState.textContent = "📦 首次预载权重进片上 SRAM...";
          await animatePacket("s3-pkt-dram", 240);
          dramBox.classList.remove("hot");
          sramStatus.textContent = "缓存：权重已驻留 ✅";
          cycles += 20;
          energy += 100;
          const b0 = document.createElement("div");
          b0.className = "tl-blk tl-dram";
          b0.title = "首次从 DRAM 加载到片上 SRAM：20 拍";
          timeline.appendChild(b0);
        }

        sramBox.classList.add("hot");
        macState.textContent = "⚡ 秒读片上 SRAM...";
        await animatePacket("s3-pkt-sram", 90);
        sramBox.classList.remove("hot");
        cycles += 2;
        energy += 5;
        const bS = document.createElement("div");
        bS.className = "tl-blk tl-sram";
        bS.title = "读片上 SRAM：2 拍";
        timeline.appendChild(bS);
      }

      // MAC 真正计算（仅 1 拍，耗能 1！）
      macBox.classList.add("hot");
      macState.textContent = `🔥 MAC 1 拍算完 #${i}！`;
      if (SFX) SFX.playPulse(i, s3.arch === "sram");
      await new Promise((r) => setTimeout(r, 70));
      macBox.classList.remove("hot");

      cycles += 1;
      macCycles += 1;
      energy += 1;
      const bM = document.createElement("div");
      bM.className = "tl-blk tl-mac";
      bM.title = "MAC 算力执行：1 拍";
      timeline.appendChild(bM);
    }

    const util = ((macCycles / cycles) * 100).toFixed(1) + "%";
    if (s3.arch === "dram") {
      s3.ranDram = true;
      document.getElementById("m-dram-cycles").textContent = `${cycles} 拍`;
      document.getElementById("m-dram-util").textContent = util;
      document.getElementById("m-dram-energy").textContent = energy;
      document.getElementById("s3-explain").innerHTML =
        `😱 <strong>撞上内存墙了！</strong>看上面那条全是红色的进度条：你的 MAC 心脏只有 <strong>${util}</strong> 的时间在干活，其余 95% 全在等片外显存 DRAM 搬数据，还白白烧掉 <strong>${energy}</strong> 能耗！现在切到 <strong>【方案 B：片上 SRAM 复用】</strong> 再跑一遍对比！`;
    } else {
      s3.ranSram = true;
      document.getElementById("m-sram-cycles").textContent = `${cycles} 拍`;
      document.getElementById("m-sram-util").textContent = util;
      document.getElementById("m-sram-energy").textContent = energy;
      document.getElementById("s3-explain").innerHTML =
        `🚀 <strong>破墙成功！</strong>仅仅因为把权重留在片上 SRAM 复用：总耗时从 168 拍暴降到 <strong>${cycles} 拍（提速 3.8 倍！）</strong>，能耗从 808 狂降到 <strong>${energy}（省电 81%！）</strong>——这就是英伟达芯片花大价钱堆片上 SRAM 和 HBM 带宽的终极原因！`;
    }

    macState.textContent = "全部 8 次计算完成 ✓";
    if (s3.ranDram && s3.ranSram) {
      const g = document.getElementById("goal-3");
      g.classList.add("done");
      g.textContent = "✅ 已亲眼实测内存墙与片上 SRAM 破墙提速！";
      document.getElementById("s3-next-row").classList.remove("hidden");
      markStepDone(3);
    }

    runBtn.disabled = false;
    s3.running = false;
  });
})();
