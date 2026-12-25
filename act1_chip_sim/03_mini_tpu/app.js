/**
 * 第一幕 · 第 3 关：迷你 AI 芯片 v1.0（2×2 脉动阵列 + 极简指令集）
 */
(function () {
  const SFX = window.SoundFX;

  const progress = { 1: false, 2: false, 3: false };
  // 全局共享的 2×2 权重矩阵 W 与输入矩阵 X
  let W = [
    [2, 1],
    [3, 4],
  ];
  const X = [
    [1, 2],
    [3, 1],
  ];

  function markStepDone(n) {
    if (progress[n]) return;
    progress[n] = true;
    const tab = document.querySelector(`.step-tab[data-step="${n}"]`);
    const mark = document.getElementById(`mark-${n}`);
    if (tab) tab.classList.add("done");
    if (mark) mark.textContent = "已通透 ✓";
    document.getElementById("cleared-num").textContent = Object.values(progress).filter(Boolean).length;
    if (SFX) SFX.playSuccess();
  }

  function switchStep(n) {
    if (SFX) SFX.playSwitch(1);
    document.querySelectorAll(".step-tab").forEach((t) => t.classList.toggle("active", Number(t.dataset.step) === n));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `step-${n}`));
    if (n === 2) resetStep2();
  }

  document.querySelectorAll(".step-tab").forEach((t) => {
    t.addEventListener("click", () => switchStep(Number(t.dataset.step)));
  });
  document.querySelectorAll("[data-goto]").forEach((b) => {
    b.addEventListener("click", () => switchStep(Number(b.dataset.goto)));
  });

  // =========================================================================
  // 第 1 步：装填权重（权重驻留 LOAD_W）
  // =========================================================================
  function readWeights() {
    W = [
      [Number(document.getElementById("w00").value) || 0, Number(document.getElementById("w01").value) || 0],
      [Number(document.getElementById("w10").value) || 0, Number(document.getElementById("w11").value) || 0],
    ];
  }

  document.getElementById("s1-load-btn").addEventListener("click", () => {
    readWeights();
    if (SFX) SFX.playPulse(5, true);
    const coords = [
      ["00", W[0][0]],
      ["01", W[0][1]],
      ["10", W[1][0]],
      ["11", W[1][1]],
    ];
    coords.forEach(([id, val], idx) => {
      setTimeout(() => {
        document.getElementById(`s1-pe-${id}`).classList.add("loaded");
        document.getElementById(`s1-w-${id}`).textContent = `w = ${val}`;
      }, idx * 80);
    });

    document.getElementById("s1-explain").innerHTML =
      `⚡ <strong>LOAD_W 完成！</strong>4 个权重 <code>[${W[0][0]}, ${W[0][1]}; ${W[1][0]}, ${W[1][1]}]</code> 已经全部锁死在 4 颗 MAC 自己的寄存器里，接下来整场矩阵乘法再也不用跑去显存搬权重！`;
    const g = document.getElementById("goal-1");
    g.classList.add("done");
    g.textContent = "✅ 权重已驻留进 2×2 脉动阵列！";
    document.getElementById("s1-next-row").classList.remove("hidden");
    markStepDone(1);
  });

  // =========================================================================
  // 第 2 步前置：🎬 3 秒慢动作动画讲解（只追顾客 1：1 个苹果 + 2 根香蕉！）
  // =========================================================================
  const SVG_NS = "http://www.w3.org/2000/svg";
  const animState = { sec: 0, playing: false };

  function spawnFlyingToken(text, colorClass, x1, y1, x2, y2, keepAtEnd = false) {
    const layer = document.getElementById("anim-tokens");
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", "fly-pill");
    g.style.transform = `translate(${x1}px, ${y1}px)`;

    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", -42);
    rect.setAttribute("y", -14);
    rect.setAttribute("width", 84);
    rect.setAttribute("height", 28);
    rect.setAttribute("rx", 14);
    rect.setAttribute("class", colorClass);

    const txt = document.createElementNS(SVG_NS, "text");
    txt.setAttribute("x", 0);
    txt.setAttribute("y", 4);
    txt.setAttribute("text-anchor", "middle");
    txt.setAttribute("class", "fly-txt");
    txt.textContent = text;

    g.appendChild(rect);
    g.appendChild(txt);
    layer.appendChild(g);

    // 下一帧启动平滑飞行动画
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        g.style.transform = `translate(${x2}px, ${y2}px)`;
      });
    });

    if (!keepAtEnd) {
      setTimeout(() => {
        g.style.opacity = "0";
        setTimeout(() => g.remove(), 260);
      }, 760);
    }
    return g;
  }

  function resetAppleBananaAnim() {
    animState.sec = 0;
    document.getElementById("anim-tokens").innerHTML = "";
    ["00", "01", "10", "11"].forEach((id) => {
      document.getElementById(`an-cell-${id}`).classList.remove("lit", "done");
    });
    document.getElementById("an-txt-00").textContent = "等待苹果...";
    document.getElementById("an-txt-01").textContent = "等待邻居传球...";
    document.getElementById("an-txt-10").textContent = "等小票 + 香蕉...";
    document.getElementById("an-txt-11").textContent = "等小票 + 香蕉...";
    document.getElementById("an-out-a").classList.remove("done");
    document.getElementById("an-out-b").classList.remove("done");
    document.getElementById("an-out-a-txt").textContent = "A 超市小票：?";
    document.getElementById("an-out-b-txt").textContent = "B 超市小票：?";
    document.getElementById("anim-step-btn").textContent = "👣 看下一秒 (1/3)";
    document.getElementById("anim-caption").innerHTML =
      "👆 点击右上角 <strong>【▶ 自动慢放讲解】</strong> 或 <strong>【👣 看下一秒】</strong>，亲眼看着苹果、香蕉和小票怎么在 4 个收银员之间飞来飞去！";
  }

  async function runAnimSecond(sec) {
    const cap = document.getElementById("anim-caption");
    document.getElementById("anim-tokens").innerHTML = "";
    ["00", "01", "10", "11"].forEach((id) => document.getElementById(`an-cell-${id}`).classList.remove("lit"));

    if (sec === 1) {
      if (SFX) SFX.playPulse(3, false);
      cap.innerHTML =
        "⏱️ <strong>第 1 秒</strong>：顾客 1 把「🍎 1个苹果」送进左上角 → 算出 <strong>1×2 = 2元</strong>！紧接着它把 <strong>🧾 2元小票往下递</strong>，同时把 <strong>🍎 1个苹果往右传给隔壁 B 超市</strong>！";
      spawnFlyingToken("🍎 1个", "fly-rect-cyan", 90, 84, 290, 84);
      await new Promise((r) => setTimeout(r, 700));

      document.getElementById("an-cell-00").classList.add("lit");
      document.getElementById("an-txt-00").textContent = "1×2 = 2元";
      if (SFX) SFX.playPulse(5, true);
      await new Promise((r) => setTimeout(r, 380));

      // 同时飞出两颗球停在半路，一眼看出传给谁！
      spawnFlyingToken("🧾 2元", "fly-rect-green", 290, 118, 290, 152, true);
      spawnFlyingToken("🍎 1个", "fly-rect-cyan", 355, 84, 420, 84, true);
      document.getElementById("anim-step-btn").textContent = "👣 看下一秒 (2/3)";
    } else if (sec === 2) {
      if (SFX) SFX.playPulse(4, false);
      cap.innerHTML =
        "⏱️ <strong>第 2 秒（精准碰头！）</strong>：晚 1 秒进场的「🍌 2根香蕉」正好在左下角撞上楼上掉来的「🧾 2元」→ 算出 <strong>2 + 2×3 = 8元（A 超市结账完成！）</strong>；同时右上角接住隔壁传来的「🍎 1个」算出 <strong>1元</strong> 往下递！";
      document.getElementById("an-cell-00").classList.add("done");
      spawnFlyingToken("🍌 2根", "fly-rect-amber", 90, 206, 290, 206);
      spawnFlyingToken("🧾 2元", "fly-rect-green", 290, 146, 290, 198);
      spawnFlyingToken("🍎 1个", "fly-rect-cyan", 420, 84, 550, 84);
      await new Promise((r) => setTimeout(r, 720));

      document.getElementById("an-cell-10").classList.add("lit");
      document.getElementById("an-txt-10").textContent = "2 + 2×3 = 8元";
      document.getElementById("an-out-a").classList.add("done");
      document.getElementById("an-out-a-txt").textContent = "✅ A 超市：8元";

      document.getElementById("an-cell-01").classList.add("lit");
      document.getElementById("an-txt-01").textContent = "1×1 = 1元";
      if (SFX) SFX.playPulse(6, true);
      await new Promise((r) => setTimeout(r, 420));

      // 传给右下角！
      spawnFlyingToken("🍌 2根", "fly-rect-amber", 355, 206, 420, 206, true);
      spawnFlyingToken("🧾 1元", "fly-rect-green", 550, 118, 550, 152, true);
      document.getElementById("anim-step-btn").textContent = "👣 看下一秒 (3/3)";
    } else if (sec === 3) {
      if (SFX) SFX.playPulse(5, false);
      cap.innerHTML =
        "🎉 <strong>第 3 秒（B 超市收尾！）</strong>：右下角同时接住头顶的「🧾 1元」和左边递来的「🍌 2根」→ 算出 <strong>1 + 2×4 = 9元（B 超市结账完成！）</strong> 看明白了吧：每个输入只读一次，像接力传球一样喂饱整排！";
      document.getElementById("an-cell-10").classList.add("done");
      document.getElementById("an-cell-01").classList.add("done");
      spawnFlyingToken("🍌 2根", "fly-rect-amber", 420, 206, 550, 206);
      spawnFlyingToken("🧾 1元", "fly-rect-green", 550, 146, 550, 198);
      await new Promise((r) => setTimeout(r, 720));

      document.getElementById("an-cell-11").classList.add("lit", "done");
      document.getElementById("an-txt-11").textContent = "1 + 2×4 = 9元";
      document.getElementById("an-out-b").classList.add("done");
      document.getElementById("an-out-b-txt").textContent = "✅ B 超市：9元";
      if (SFX) SFX.playSuccess();
      document.getElementById("anim-step-btn").textContent = "🔄 再看一遍 (1/3)";
    }
  }

  document.getElementById("anim-step-btn").addEventListener("click", async () => {
    if (animState.playing) return;
    animState.playing = true;
    if (animState.sec >= 3) resetAppleBananaAnim();
    animState.sec += 1;
    await runAnimSecond(animState.sec);
    animState.playing = false;
  });

  document.getElementById("anim-play-btn").addEventListener("click", async () => {
    if (animState.playing) return;
    animState.playing = true;
    const btn = document.getElementById("anim-play-btn");
    btn.disabled = true;
    resetAppleBananaAnim();
    for (let s = 1; s <= 3; s++) {
      animState.sec = s;
      await runAnimSecond(s);
      if (s < 3) await new Promise((r) => setTimeout(r, 1100));
    }
    btn.disabled = false;
    animState.playing = false;
  });

  document.getElementById("anim-reset-btn").addEventListener("click", () => {
    if (animState.playing) return;
    if (SFX) SFX.playSwitch(0);
    resetAppleBananaAnim();
  });

  // =========================================================================
  // 第 2 步：2×2 脉动阵列（5 拍周期精确仿真：x 向右传，部分和 p 向下传！）
  // =========================================================================
  // 错拍输入安排：
  //   Row 0 (喂给 PE(0,0)): 拍1送 X[0][0], 拍2送 X[1][0], 拍3~5送空
  //   Row 1 (喂给 PE(1,0)): 拍1送空(晚1拍!), 拍2送 X[0][1], 拍3送 X[1][1], 拍4~5送空
  // 让我们验证 5 拍轨迹（Y = X × W）：
  //   拍1: PE(0,0) 收到 x=X00, p_in=0 -> p_out = X00*W00 (下传给 PE(1,0)), x_out = X00 (右传给 PE(0,1))
  //   拍2: PE(0,0) 收到 x=X10, p_in=0 -> p_out = X10*W00, x_out = X10
  //        PE(0,1) 收到 x=X00, p_in=0 -> p_out = X00*W01 (下传给 PE(1,1))
  //        PE(1,0) 收到 x=X01, p_in=X00*W00 -> p_out = X00*W00 + X01*W10 = Y[0,0] !! (底部输出!)
  //   拍3: PE(0,1) 收到 x=X10, p_in=0 -> p_out = X10*W01 (下传给 PE(1,1))
  //        PE(1,0) 收到 x=X11, p_in=X10*W00 -> p_out = X10*W00 + X11*W10 = Y[1,0] !! (底部输出!)
  //        PE(1,1) 收到 x=X01, p_in=X00*W01 -> p_out = X00*W01 + X01*W11 = Y[0,1] !! (底部输出!)
  //   拍4: PE(1,1) 收到 x=X11, p_in=X10*W01 -> p_out = X10*W01 + X11*W11 = Y[1,1] !! (底部输出!)
  const s2 = {
    tick: 0,
    // 保存上一拍传递到各 PE 边界的寄存器值
    xPipe: { "01": null, "11": null }, // 从左列传到右列的 x
    pPipe: { "10": null, "11": null }, // 从上排传到下排的部分和 p
  };

  function matMul2x2(A, B) {
    return [
      [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
      [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
    ];
  }

  function renderMiniMat(id, M) {
    document.getElementById(id).innerHTML =
      `<span>${M[0][0]}</span><span>${M[0][1]}</span><span>${M[1][0]}</span><span>${M[1][1]}</span>`;
  }

  function renderFeeders() {
    const r0 = [X[0][0], X[1][0]];
    const r1 = ["等1拍", X[0][1], X[1][1]];
    document.getElementById("feed-row-0").innerHTML = r0
      .map((v, i) => `<div class="f-slot ${i < s2.tick ? "sent" : "ready"}">${v}</div>`)
      .join("");
    document.getElementById("feed-row-1").innerHTML = r1
      .map((v, i) => {
        const isBubble = typeof v === "string";
        const cls = isBubble ? "bubble" : i < s2.tick ? "sent" : "ready";
        return `<div class="f-slot ${cls}">${v}</div>`;
      })
      .join("");
  }

  function resetStep2() {
    readWeights();
    s2.tick = 0;
    s2.xPipe = { "01": null, "11": null };
    s2.pPipe = { "10": null, "11": null };

    const ans = matMul2x2(X, W);
    renderMiniMat("s2-mat-x", X);
    renderMiniMat("s2-mat-w", W);
    renderMiniMat("s2-mat-ans", ans);

    [
      ["00", W[0][0]],
      ["01", W[0][1]],
      ["10", W[1][0]],
      ["11", W[1][1]],
    ].forEach(([id, val]) => {
      document.getElementById(`pe-${id}`).classList.remove("active");
      document.getElementById(`pl-w-${id}`).textContent = `w=${val}`;
      document.getElementById(`pl-c-${id}`).textContent = "待命";
      document.getElementById(`pl-f-${id}`).textContent = "右传 x:-- | 下传和:--";
    });

    ["00", "01", "10", "11"].forEach((id) => {
      const el = document.getElementById(`out-${id}`);
      el.classList.remove("done");
      el.textContent = `Y[${id[0]},${id[1]}]=?`;
    });

    const btn = document.getElementById("s2-tick-btn");
    btn.disabled = false;
    btn.textContent = "⏱️ 敲下一拍时钟（第 1 / 4 拍）";
    renderFeeders();
  }

  document.getElementById("s2-tick-btn").addEventListener("click", () => {
    if (s2.tick >= 4) return;
    s2.tick += 1;
    const t = s2.tick;
    if (SFX) SFX.playPulse(t + 2, true);

    // 本拍各 PE 入口数据（读取上一拍锁存好的管道值）
    const in00_x = t === 1 ? X[0][0] : t === 2 ? X[1][0] : null;
    const in10_x = t === 2 ? X[0][1] : t === 3 ? X[1][1] : null;
    const in01_x = s2.xPipe["01"];
    const in11_x = s2.xPipe["11"];
    const in10_p = s2.pPipe["10"];
    const in11_p = s2.pPipe["11"];

    // 下一拍的新管道值
    const nextX = { "01": null, "11": null };
    const nextP = { "10": null, "11": null };

    function runPE(id, xIn, pIn, wVal) {
      const box = document.getElementById(`pe-${id}`);
      if (xIn === null || xIn === undefined) {
        box.classList.remove("active");
        document.getElementById(`pl-c-${id}`).textContent = "空闲";
        document.getElementById(`pl-f-${id}`).textContent = "右传 x:-- | 下传和:--";
        return null;
      }
      box.classList.add("active");
      const pBase = pIn === null || pIn === undefined ? 0 : pIn;
      const pOut = pBase + xIn * wVal;
      document.getElementById(`pl-c-${id}`).textContent = `${pBase} + ${xIn}×${wVal} = ${pOut}`;
      document.getElementById(`pl-f-${id}`).textContent = `右传 x:${xIn} | 下传和:${pOut}`;
      return { xOut: xIn, pOut };
    }

    const r00 = runPE("00", in00_x, 0, W[0][0]);
    const r01 = runPE("01", in01_x, 0, W[0][1]);
    const r10 = runPE("10", in10_x, in10_p, W[1][0]);
    const r11 = runPE("11", in11_x, in11_p, W[1][1]);

    if (r00) {
      nextX["01"] = r00.xOut;
      nextP["10"] = r00.pOut;
    }
    if (r01) {
      nextP["11"] = r01.pOut;
    }
    if (r10) {
      nextX["11"] = r10.xOut;
      const outId = t === 2 ? "00" : "10";
      const pill = document.getElementById(`out-${outId}`);
      pill.textContent = `Y[${outId[0]},${outId[1]}]=${r10.pOut} ✓`;
      pill.classList.add("done");
    }
    if (r11) {
      const outId = t === 3 ? "01" : "11";
      const pill = document.getElementById(`out-${outId}`);
      pill.textContent = `Y[${outId[0]},${outId[1]}]=${r11.pOut} ✓`;
      pill.classList.add("done");
    }

    s2.xPipe = nextX;
    s2.pPipe = nextP;
    renderFeeders();

    let narrText = "";
    if (t === 1) {
      narrText = `⏱️ <strong>第 1 拍</strong>：输入 <code>${X[0][0]}</code> 进入左上角 MAC(0,0)，算出半成品 <strong>${r00.pOut}</strong> 向下传，并把 <code>${X[0][0]}</code> 向右递给邻居！`;
    } else if (t === 2) {
      narrText = `⏱️ <strong>第 2 拍（见证奇迹！）</strong>：左下角 MAC(1,0) 刚好接住上面掉下来的 <strong>${in10_p}</strong> 和晚 1 拍进场的 <code>${X[0][1]}</code>，算出第一个完整结果 <strong>Y[0,0] = ${r10.pOut}</strong> 直接从底部吐出！`;
    } else if (t === 3) {
      narrText = `⏱️ <strong>第 3 拍（全速流水线！）</strong>：3 颗 MAC 同时火力全开，底部一口气吐出 <strong>Y[1,0] = ${r10.pOut}</strong> 和 <strong>Y[0,1] = ${r11.pOut}</strong>！`;
    } else if (t === 4) {
      narrText = `🎉 <strong>第 4 拍（完美收官！）</strong>：右下角吐出最后一个结果 <strong>Y[1,1] = ${r11.pOut}</strong>！整场 2×2 矩阵乘法仅用 4 拍全部算完，和手算答案 100% 吻合！`;
    }
    document.getElementById("s2-explain").innerHTML = narrText;

    const btn = document.getElementById("s2-tick-btn");
    if (t < 4) {
      btn.textContent = `⏱️ 敲下一拍时钟（第 ${t + 1} / 4 拍）`;
    } else {
      btn.textContent = "✅ 4 拍全部算完！";
      btn.disabled = true;
      const g = document.getElementById("goal-2");
      g.classList.add("done");
      g.textContent = "✅ 已亲手敲完 4 拍，彻底看透 2×2 脉动阵列！";
      document.getElementById("s2-next-row").classList.remove("hidden");
      markStepDone(2);
    }
  });

  document.getElementById("s2-reset-btn").addEventListener("click", () => {
    if (SFX) SFX.playSwitch(0);
    resetStep2();
  });

  // =========================================================================
  // 第 3 步：跑通 4 行迷你 TPU 指令程序（LOAD_W -> LOAD_X -> MATMUL -> RELU）
  // =========================================================================
  let isaRunning = false;
  document.getElementById("s3-run-btn").addEventListener("click", async () => {
    if (isaRunning) return;
    isaRunning = true;
    const btn = document.getElementById("s3-run-btn");
    btn.disabled = true;

    const lines = [0, 1, 2, 3].map((i) => document.getElementById(`isa-${i}`));
    lines.forEach((l) => l.classList.remove("running", "done"));
    document.getElementById("s3-mon-w").textContent = "等待...";
    document.getElementById("s3-mon-x").textContent = "等待...";
    document.getElementById("s3-mon-raw").textContent = "等待...";
    document.getElementById("s3-mon-relu").textContent = "等待...";

    const progW = [
      [2, 1],
      [3, 4],
    ];
    const progX = [
      [1, 2],
      [3, -4],
    ];
    const raw = matMul2x2(progX, progW); // [[8, 9], [-6, -13]]
    const relu = raw.map((row) => row.map((v) => Math.max(0, v))); // [[8, 9], [0, 0]]

    const fmt = (m) => `[ ${m[0][0]},  ${m[0][1]} ]\n[ ${m[1][0]},  ${m[1][1]} ]`;

    // 01 LOAD_W
    lines[0].classList.add("running");
    if (SFX) SFX.playPulse(3, false);
    document.getElementById("s3-mon-w").textContent = fmt(progW);
    document.getElementById("s3-explain").innerHTML = "执行 <code>01 LOAD_W</code>：把 4 个权重锁进 2×2 脉动阵列寄存器！";
    await new Promise((r) => setTimeout(r, 550));
    lines[0].classList.replace("running", "done");

    // 02 LOAD_X
    lines[1].classList.add("running");
    if (SFX) SFX.playPulse(4, false);
    document.getElementById("s3-mon-x").textContent = fmt(progX);
    document.getElementById("s3-explain").innerHTML = "执行 <code>02 LOAD_X</code>：把 2 条输入样本载入片上输入缓存（注意里面有个负数 -4）！";
    await new Promise((r) => setTimeout(r, 550));
    lines[1].classList.replace("running", "done");

    // 03 MATMUL
    lines[2].classList.add("running");
    if (SFX) SFX.playPulse(6, true);
    document.getElementById("s3-mon-raw").textContent = fmt(raw);
    document.getElementById("s3-explain").innerHTML =
      "执行 <code>03 MATMUL</code>：脉动阵列 4 拍并行算出矩阵乘法结果 <code>[[8, 9], [-6, -13]]</code>！";
    await new Promise((r) => setTimeout(r, 650));
    lines[2].classList.replace("running", "done");

    // 04 RELU
    lines[3].classList.add("running");
    if (SFX) SFX.playPulse(7, true);
    document.getElementById("s3-mon-relu").textContent = fmt(relu);
    document.getElementById("s3-explain").innerHTML =
      "执行 <code>04 RELU</code>：激活电路把负数 <code>-6</code> 和 <code>-13</code> 瞬间归零 → 输出 <code>[[8, 9], [0, 0]]</code>！这就是真实神经网络一层的完整硬件前向推理！";
    await new Promise((r) => setTimeout(r, 500));
    lines[3].classList.replace("running", "done");

    const g = document.getElementById("goal-3");
    g.classList.add("done");
    g.textContent = "✅ 4 行指令完美跑通！第一幕正式结业！";
    document.getElementById("act1-victory").classList.remove("hidden");
    markStepDone(3);

    btn.disabled = false;
    isaRunning = false;
  });

  resetStep2();
})();
