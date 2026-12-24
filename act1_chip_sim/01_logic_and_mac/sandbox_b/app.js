/**
 * B 计划：亲手造芯片（Chip Builder Lab）· 交互电路画布与实时 3D 同步控制器
 */
(function () {
  const Core = window.CircuitCore;
  const SFX = window.SoundFX;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const state = {
    levelIdx: 0,
    cleared: new Set(),
    nodes: [],
    wires: [],
    nextNodeId: 10,
    nextWireId: 1,
    // 正在连线的起点：{ nodeId, portIdx, x, y }
    wiringFrom: null,
    // 正在拖动的节点：{ nodeId, dx, dy }
    dragging: null,
  };

  const svg = document.getElementById("circuit-svg");
  const layerWires = document.getElementById("layer-wires");
  const layerDraft = document.getElementById("layer-draft");
  const layerNodes = document.getElementById("layer-nodes");

  const live3D = window.LiveChip3D
    ? new window.LiveChip3D(document.getElementById("live-3d-mount"))
    : null;

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  function clientToSvg(clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    return ctm ? pt.matrixTransform(ctm.inverse()) : { x: 0, y: 0 };
  }

  // 计算节点宽高与各个输入/输出引脚的精确坐标
  function getNodeBox(node) {
    if (node.type === "INPUT" || node.type === "OUTPUT") {
      return { w: 98, h: 48 };
    }
    const spec = Core.GATE_SPECS[node.type];
    const maxPorts = Math.max(spec.inputs.length, spec.outputs.length);
    return { w: 124, h: maxPorts > 1 ? 72 : 54 };
  }

  function getPortPos(node, dir, portIdx) {
    const box = getNodeBox(node);
    const spec = Core.GATE_SPECS[node.type];
    const count = dir === "in" ? spec.inputs.length : spec.outputs.length;
    const x = dir === "in" ? node.x - box.w / 2 : node.x + box.w / 2;
    const spacing = box.h / (count + 1);
    const y = node.y - box.h / 2 + spacing * (portIdx + 1);
    return { x, y };
  }

  function bezierPath(x1, y1, x2, y2) {
    const dx = Math.max(42, Math.abs(x2 - x1) * 0.48);
    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  }

  // =========================================================================
  // 关卡加载与导航渲染
  // =========================================================================
  function renderLevelStrip() {
    const strip = document.getElementById("level-strip");
    strip.innerHTML = "";
    Core.LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement("button");
      btn.className =
        "lvl-tab" +
        (idx === state.levelIdx ? " active" : "") +
        (state.cleared.has(lvl.id) ? " done" : "");
      btn.innerHTML = `<span>${lvl.shortName}</span><span>${state.cleared.has(lvl.id) ? "✓" : ""}</span>`;
      btn.addEventListener("click", () => {
        if (SFX) SFX.playSwitch(1);
        loadLevel(idx);
      });
      strip.appendChild(btn);
    });
    document.getElementById("cleared-num").textContent = state.cleared.size;
  }

  function loadLevel(idx) {
    state.levelIdx = idx;
    state.wiringFrom = null;
    state.dragging = null;
    state.wires = [];
    const lvl = Core.LEVELS[idx];

    state.nodes = [
      ...lvl.inputs.map((inp) => ({ id: inp.id, type: "INPUT", name: inp.name, x: inp.x, y: inp.y, value: 0, locked: true })),
      ...lvl.outputs.map((o) => ({ id: o.id, type: "OUTPUT", name: o.name, x: o.x, y: o.y, locked: true })),
      ...lvl.starterNodes.map((n) => ({ id: n.id, type: n.type, x: n.x, y: n.y, locked: false })),
    ];

    document.getElementById("lvl-title").textContent = `${lvl.id}. ${lvl.name}`;
    document.getElementById("lvl-tagline").textContent = lvl.tagline;
    document.getElementById("lvl-principle").textContent = lvl.principle;

    const hintBox = document.getElementById("lvl-hint-box");
    hintBox.textContent = "💡 " + lvl.hint;
    hintBox.classList.add("hidden");

    document.getElementById("clear-banner").classList.add("hidden");
    renderPalette(lvl);
    renderLevelStrip();
    recomputeAndRender();
  }

  function renderPalette(lvl) {
    const box = document.getElementById("palette-items");
    box.innerHTML = "";
    lvl.palette.forEach((gateType) => {
      const spec = Core.GATE_SPECS[gateType];
      const btn = document.createElement("button");
      btn.className = "pal-btn";
      btn.style.borderColor = spec.color;
      btn.textContent = `+ ${spec.label}`;
      btn.title = `添加一颗 ${spec.label} (${spec.sub || ""})`;
      btn.addEventListener("click", () => {
        const offset = (state.nodes.length % 5) * 24;
        state.nodes.push({
          id: `n_${state.nextNodeId++}`,
          type: gateType,
          x: 280 + offset,
          y: 140 + offset,
          locked: false,
        });
        if (SFX) SFX.playSwitch(1);
        recomputeAndRender();
      });
      box.appendChild(btn);
    });
  }

  // =========================================================================
  // 核心：电路求值、真值表验收、SVG 渲染、3D 同步
  // =========================================================================
  function recomputeAndRender() {
    const lvl = Core.LEVELS[state.levelIdx];
    const currentInputMap = {};
    state.nodes.forEach((n) => {
      if (n.type === "INPUT") currentInputMap[n.id] = n.value ? 1 : 0;
    });

    const liveEval = Core.evaluateCircuit(state.nodes, state.wires, currentInputMap);
    const verify = Core.verifyLevel(lvl, state.nodes, state.wires);

    document.getElementById("cycle-warn").classList.toggle("hidden", !liveEval.hasCycle);

    renderWires(liveEval.outVals);
    renderNodes(liveEval.outVals);
    renderTruthTable(lvl, verify);

    if (live3D) {
      live3D.sync(state.nodes, state.wires, liveEval.outVals, Core.GATE_SPECS);
    }

    // 检查是否刚刚通关！
    const banner = document.getElementById("clear-banner");
    if (verify.allPassed) {
      const firstTime = !state.cleared.has(lvl.id);
      state.cleared.add(lvl.id);
      if (firstTime) {
        if (SFX) SFX.playSuccess();
        renderLevelStrip();
      }
      document.getElementById("cb-title").textContent = `🎉 恭喜！你亲手造出了【${lvl.name}】！`;
      document.getElementById("cb-sub").textContent =
        state.levelIdx + 1 < Core.LEVELS.length
          ? `原理彻底打通！它已封装为新积木，下一关可直接调用！`
          : `🏆 全部 6 关通关！你已经亲手从 1 颗 NAND 门一路搭出了 AI 芯片的最小乘累加细胞！`;
      const nextBtn = document.getElementById("btn-next-level");
      nextBtn.style.display = state.levelIdx + 1 < Core.LEVELS.length ? "inline-block" : "none";
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }
  }

  function renderWires(outVals) {
    layerWires.innerHTML = "";
    const nodeMap = new Map(state.nodes.map((n) => [n.id, n]));

    state.wires.forEach((w) => {
      const fromNode = nodeMap.get(w.fromNode);
      const toNode = nodeMap.get(w.toNode);
      if (!fromNode || !toNode) return;
      const p1 = getPortPos(fromNode, "out", w.fromPort);
      const p2 = getPortPos(toNode, "in", w.toPort);
      const srcVal = (outVals.get(w.fromNode) || [0])[w.fromPort] === 1;

      const path = svgEl("path", {
        d: bezierPath(p1.x, p1.y, p2.x, p2.y),
        class: "wire-path" + (srcVal ? " high" : ""),
      });
      path.addEventListener("click", (e) => {
        e.stopPropagation();
        state.wires = state.wires.filter((item) => item.id !== w.id);
        if (SFX) SFX.playSwitch(0);
        recomputeAndRender();
      });
      layerWires.appendChild(path);
    });
  }

  function renderNodes(outVals) {
    layerNodes.innerHTML = "";

    state.nodes.forEach((node) => {
      const spec = Core.GATE_SPECS[node.type];
      const box = getNodeBox(node);
      const outs = outVals.get(node.id) || [0];
      const isHigh = outs.some((v) => v === 1);

      const g = svgEl("g", { class: "node-group", transform: `translate(${node.x}, ${node.y})` });

      // 节点主体矩形
      const body = svgEl("rect", {
        x: -box.w / 2,
        y: -box.h / 2,
        width: box.w,
        height: box.h,
        rx: 10,
        class: "node-body" + (isHigh ? " high" : ""),
        stroke: isHigh ? "#22d3ee" : spec.color,
      });

      if (node.type === "INPUT") {
        body.classList.add("io-switch");
        body.addEventListener("click", (e) => {
          e.stopPropagation();
          node.value = node.value ? 0 : 1;
          if (SFX) SFX.playSwitch(node.value);
          recomputeAndRender();
        });
      } else if (!node.locked) {
        body.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          e.stopPropagation();
          const pt = clientToSvg(e.clientX, e.clientY);
          state.dragging = { nodeId: node.id, dx: pt.x - node.x, dy: pt.y - node.y };
        });
      }
      g.appendChild(body);

      // 标题文字
      if (node.type === "INPUT") {
        const t = svgEl("text", { x: 0, y: -3, "text-anchor": "middle", class: "node-title" });
        t.textContent = `${node.name} = ${node.value}`;
        const sub = svgEl("text", { x: 0, y: 14, "text-anchor": "middle", class: "node-sub" });
        sub.textContent = "点此切换";
        g.appendChild(t);
        g.appendChild(sub);
      } else if (node.type === "OUTPUT") {
        const t = svgEl("text", { x: 0, y: -3, "text-anchor": "middle", class: "node-title" });
        t.textContent = `${node.name}`;
        const val = svgEl("text", {
          x: 0,
          y: 16,
          "text-anchor": "middle",
          class: "node-title",
          fill: isHigh ? "#34d399" : "#64748b",
        });
        val.textContent = `= ${outs[0]}`;
        g.appendChild(t);
        g.appendChild(val);
      } else {
        const t = svgEl("text", { x: 0, y: -3, "text-anchor": "middle", class: "node-title" });
        t.textContent = spec.label;
        const sub = svgEl("text", { x: 0, y: 14, "text-anchor": "middle", class: "node-sub" });
        sub.textContent = spec.sub || "";
        g.appendChild(t);
        g.appendChild(sub);

        // 右上角删除小叉
        const del = svgEl("text", {
          x: box.w / 2 - 12,
          y: -box.h / 2 + 13,
          "text-anchor": "middle",
          fill: "#94a3b8",
          "font-size": "12",
          class: "node-del",
        });
        del.textContent = "×";
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          state.nodes = state.nodes.filter((n) => n.id !== node.id);
          state.wires = state.wires.filter((w) => w.fromNode !== node.id && w.toNode !== node.id);
          if (SFX) SFX.playSwitch(0);
          recomputeAndRender();
        });
        g.appendChild(del);
      }

      // 输入引脚（左侧）
      spec.inputs.forEach((pName, pIdx) => {
        const pos = getPortPos(node, "in", pIdx);
        const lx = pos.x - node.x;
        const ly = pos.y - node.y;
        const connectedWire = state.wires.find((w) => w.toNode === node.id && w.toPort === pIdx);
        const wireHigh =
          connectedWire && (outVals.get(connectedWire.fromNode) || [0])[connectedWire.fromPort] === 1;

        const dot = svgEl("circle", {
          cx: lx,
          cy: ly,
          r: 7.5,
          class: "port-dot" + (wireHigh ? " high" : ""),
        });

        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          if (state.wiringFrom) {
            if (state.wiringFrom.nodeId !== node.id) {
              // 替换目标输入口已有连线
              state.wires = state.wires.filter((w) => !(w.toNode === node.id && w.toPort === pIdx));
              state.wires.push({
                id: `w_${state.nextWireId++}`,
                fromNode: state.wiringFrom.nodeId,
                fromPort: state.wiringFrom.portIdx,
                toNode: node.id,
                toPort: pIdx,
              });
              if (SFX) SFX.playPulse(4, true);
            }
            state.wiringFrom = null;
            layerDraft.innerHTML = "";
            recomputeAndRender();
          } else if (connectedWire) {
            // 没在拉线时点已有连线的输入口，直接拆掉该线
            state.wires = state.wires.filter((w) => w.id !== connectedWire.id);
            if (SFX) SFX.playSwitch(0);
            recomputeAndRender();
          }
        });
        g.appendChild(dot);

        if (node.type !== "OUTPUT") {
          const pl = svgEl("text", { x: lx + 12, y: ly + 3.5, class: "port-label" });
          pl.textContent = pName;
          g.appendChild(pl);
        }
      });

      // 输出引脚（右侧）
      spec.outputs.forEach((pName, pIdx) => {
        const pos = getPortPos(node, "out", pIdx);
        const lx = pos.x - node.x;
        const ly = pos.y - node.y;
        const portHigh = outs[pIdx] === 1;
        const isSelected =
          state.wiringFrom &&
          state.wiringFrom.nodeId === node.id &&
          state.wiringFrom.portIdx === pIdx;

        const dot = svgEl("circle", {
          cx: lx,
          cy: ly,
          r: 8,
          class: "port-dot" + (portHigh ? " high" : "") + (isSelected ? " selected" : ""),
        });

        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          if (isSelected) {
            state.wiringFrom = null;
            layerDraft.innerHTML = "";
          } else {
            state.wiringFrom = { nodeId: node.id, portIdx: pIdx, x: pos.x, y: pos.y };
            if (SFX) SFX.playSwitch(1);
          }
          renderNodes(outVals);
        });
        g.appendChild(dot);

        if (node.type !== "INPUT" && spec.outputs.length > 1) {
          const pl = svgEl("text", { x: lx - 12, y: ly + 3.5, "text-anchor": "end", class: "port-label" });
          pl.textContent = pName;
          g.appendChild(pl);
        }
      });

      layerNodes.appendChild(g);
    });
  }

  function renderTruthTable(lvl, verify) {
    const head = document.getElementById("tt-head");
    const body = document.getElementById("tt-body");

    head.innerHTML =
      lvl.inputs.map((i) => `<th>${i.name}</th>`).join("") +
      lvl.outputs.map((o) => `<th>目标 ${o.name}</th>`).join("") +
      lvl.outputs.map((o) => `<th>你的 ${o.name}</th>`).join("") +
      `<th>状态</th>`;

    body.innerHTML = "";
    verify.rows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.className = (row.pass && verify.allOutputsWired ? "pass" : "fail") + " clickable";
      tr.title = "点击此行可把这组输入直接通电到电路板上观察！";
      tr.innerHTML =
        row.in.map((v) => `<td>${v}</td>`).join("") +
        row.expected.map((v) => `<td><strong>${v}</strong></td>`).join("") +
        row.actual.map((v) => `<td>${verify.allOutputsWired ? v : "-"}</td>`).join("") +
        `<td>${row.pass && verify.allOutputsWired ? "✅" : "⬜"}</td>`;

      tr.addEventListener("click", () => {
        lvl.inputs.forEach((inp, idx) => {
          const node = state.nodes.find((n) => n.id === inp.id);
          if (node) node.value = row.in[idx];
        });
        if (SFX) SFX.playSwitch(1);
        recomputeAndRender();
      });
      body.appendChild(tr);
    });
  }

  // =========================================================================
  // 画布鼠标移动（预览正在拉出的虚线 / 拖动芯片）与取消连线
  // =========================================================================
  svg.addEventListener("pointermove", (e) => {
    const pt = clientToSvg(e.clientX, e.clientY);

    if (state.dragging) {
      const node = state.nodes.find((n) => n.id === state.dragging.nodeId);
      if (node) {
        node.x = Math.max(115, Math.min(565, pt.x - state.dragging.dx));
        node.y = Math.max(45, Math.min(345, pt.y - state.dragging.dy));
        recomputeAndRender();
      }
      return;
    }

    if (state.wiringFrom) {
      layerDraft.innerHTML = "";
      const draft = svgEl("path", {
        d: bezierPath(state.wiringFrom.x, state.wiringFrom.y, pt.x, pt.y),
        class: "draft-wire",
      });
      layerDraft.appendChild(draft);
    }
  });

  window.addEventListener("pointerup", () => {
    state.dragging = null;
  });

  svg.addEventListener("click", () => {
    if (state.wiringFrom) {
      state.wiringFrom = null;
      layerDraft.innerHTML = "";
      recomputeAndRender();
    }
  });

  // 顶部与操作按钮
  document.getElementById("btn-clear-wires").addEventListener("click", () => {
    state.wires = [];
    state.wiringFrom = null;
    layerDraft.innerHTML = "";
    if (SFX) SFX.playSwitch(0);
    recomputeAndRender();
  });

  document.getElementById("btn-reset-level").addEventListener("click", () => {
    if (SFX) SFX.playSwitch(0);
    loadLevel(state.levelIdx);
  });

  document.getElementById("btn-toggle-hint").addEventListener("click", () => {
    const box = document.getElementById("lvl-hint-box");
    box.classList.toggle("hidden");
    if (SFX) SFX.playSwitch(1);
  });

  document.getElementById("btn-next-level").addEventListener("click", () => {
    if (state.levelIdx + 1 < Core.LEVELS.length) {
      loadLevel(state.levelIdx + 1);
    }
  });

  document.getElementById("sound-btn").addEventListener("click", (e) => {
    if (!SFX) return;
    const on = SFX.toggle();
    e.currentTarget.textContent = on ? "🔊 音效" : "🔇 静音";
  });

  // 启动第 1 关！
  loadLevel(0);
})();
