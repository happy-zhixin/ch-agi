/**
 * B 计划：亲手造芯片（Chip Builder Lab）· 核心电路仿真引擎与 6 大原理关卡
 * 原则：极简、无黑盒、所有模块全部基于真实逻辑运算与拓扑求值，支持环路保护。
 */
(function (global) {
  // 底层唯一真实逻辑门函数（每个解锁模块都是玩家亲手拼出来的！）
  const GATE_SPECS = {
    INPUT: {
      label: "IN",
      inputs: [],
      outputs: ["out"],
      color: "#22d3ee",
      eval: (_ins, node) => [node.value ? 1 : 0],
    },
    OUTPUT: {
      label: "OUT",
      inputs: ["in"],
      outputs: [],
      color: "#34d399",
      eval: (ins) => [ins[0] ? 1 : 0],
    },
    NAND: {
      label: "NAND",
      sub: "全1才灭",
      inputs: ["A", "B"],
      outputs: ["Y"],
      color: "#38bdf8",
      eval: ([a, b]) => [a === 1 && b === 1 ? 0 : 1],
    },
    NOT: {
      label: "NOT",
      sub: "0变1 · 1变0",
      inputs: ["A"],
      outputs: ["Y"],
      color: "#a78bfa",
      eval: ([a]) => [a === 1 ? 0 : 1],
    },
    AND: {
      label: "AND",
      sub: "全1才亮",
      inputs: ["A", "B"],
      outputs: ["Y"],
      color: "#fbbf24",
      eval: ([a, b]) => [a === 1 && b === 1 ? 1 : 0],
    },
    OR: {
      label: "OR",
      sub: "有1就亮",
      inputs: ["A", "B"],
      outputs: ["Y"],
      color: "#fb923c",
      eval: ([a, b]) => [a === 1 || b === 1 ? 1 : 0],
    },
    XOR: {
      label: "XOR",
      sub: "不同才亮",
      inputs: ["A", "B"],
      outputs: ["Y"],
      color: "#f472b6",
      eval: ([a, b]) => [a !== b ? 1 : 0],
    },
    HALF_ADDER: {
      label: "半加器",
      sub: "满2进1",
      inputs: ["A", "B"],
      outputs: ["和", "进"],
      color: "#34d399",
      eval: ([a, b]) => [a !== b ? 1 : 0, a === 1 && b === 1 ? 1 : 0],
    },
  };

  // 6 个环环相扣、真正让人顿悟原理的搭建关卡
  const LEVELS = [
    {
      id: 1,
      name: "NOT 非门",
      shortName: "1. 造 NOT",
      unlocks: "NOT",
      tagline: "用 1 颗 NAND 门，把输入信号反过来（0变1，1变0）",
      principle:
        "NAND 只有两个引脚全是 1 时才输出 0。如果你把同一根输入线 A 同时接到 NAND 的两个输入口，会怎样？试试拉线连上去！",
      hint: "点输入 A 右边的圆点，拉到 NAND 的上引脚；再点一次输入 A，拉到 NAND 的下引脚；最后把 NAND 右边连到输出 Y！",
      palette: ["NAND"],
      inputs: [{ id: "in_a", name: "A", x: 95, y: 190 }],
      outputs: [{ id: "out_y", name: "Y", x: 565, y: 190 }],
      starterNodes: [{ id: "g1", type: "NAND", x: 325, y: 190 }],
      truthTable: [
        { in: [0], out: [1] },
        { in: [1], out: [0] },
      ],
    },
    {
      id: 2,
      name: "AND 与门",
      shortName: "2. 造 AND",
      unlocks: "AND",
      tagline: "只有 A 和 B 同时为 1 时，输出 Y 才为 1",
      principle:
        "你刚造好的 NOT 门已经放进下方零件栏了！NAND 的意思是“与非”（正好和 AND 相反），只要在 NAND 后面串联一个 NOT 门——负负得正！",
      hint: "把 A 和 B 连进 NAND，再把 NAND 的输出连进 NOT，最后把 NOT 连到输出 Y！",
      palette: ["NAND", "NOT"],
      inputs: [
        { id: "in_a", name: "A", x: 85, y: 135 },
        { id: "in_b", name: "B", x: 85, y: 255 },
      ],
      outputs: [{ id: "out_y", name: "Y", x: 585, y: 195 }],
      starterNodes: [
        { id: "g1", type: "NAND", x: 260, y: 195 },
        { id: "g2", type: "NOT", x: 430, y: 195 },
      ],
      truthTable: [
        { in: [0, 0], out: [0] },
        { in: [0, 1], out: [0] },
        { in: [1, 0], out: [0] },
        { in: [1, 1], out: [1] },
      ],
    },
    {
      id: 3,
      name: "OR 或门",
      shortName: "3. 造 OR",
      unlocks: "OR",
      tagline: "只要 A 或 B 有任意一个是 1，输出 Y 就为 1",
      principle:
        "德摩根定律的魔法：如果先把 A 和 B 各自用 NOT 翻转，再送进 NAND 门——只有当 A 和 B 全是 0（翻成全 1）时，NAND 才输出 0！",
      hint: "A 连进上面的 NOT，B 连进下面的 NOT，再把两个 NOT 的输出一起连进 NAND，最后连到 Y！",
      palette: ["NAND", "NOT", "AND"],
      inputs: [
        { id: "in_a", name: "A", x: 80, y: 125 },
        { id: "in_b", name: "B", x: 80, y: 265 },
      ],
      outputs: [{ id: "out_y", name: "Y", x: 585, y: 195 }],
      starterNodes: [
        { id: "g1", type: "NOT", x: 235, y: 125 },
        { id: "g2", type: "NOT", x: 235, y: 265 },
        { id: "g3", type: "NAND", x: 420, y: 195 },
      ],
      truthTable: [
        { in: [0, 0], out: [0] },
        { in: [0, 1], out: [1] },
        { in: [1, 0], out: [1] },
        { in: [1, 1], out: [1] },
      ],
    },
    {
      id: 4,
      name: "XOR 异或门",
      shortName: "4. 造 XOR",
      unlocks: "XOR",
      tagline: "加法的核心！A 和 B 不相同时才亮（1+1=0，0+1=1）",
      principle:
        "仔细想：什么时候“A 和 B 不同”？就是【至少有一个是 1（OR）】并且【不能两个全是 1（NAND）】！把 OR 和 NAND 的结果一起送进 AND 门试试！",
      hint: "A 和 B 同时连给 OR 和 NAND；再把 OR 的输出和 NAND 的输出一起连进 AND；最后 AND 连到 Y！",
      palette: ["NAND", "NOT", "AND", "OR"],
      inputs: [
        { id: "in_a", name: "A", x: 75, y: 125 },
        { id: "in_b", name: "B", x: 75, y: 265 },
      ],
      outputs: [{ id: "out_y", name: "Y", x: 590, y: 195 }],
      starterNodes: [
        { id: "g1", type: "OR", x: 255, y: 125 },
        { id: "g2", type: "NAND", x: 255, y: 265 },
        { id: "g3", type: "AND", x: 435, y: 195 },
      ],
      truthTable: [
        { in: [0, 0], out: [0] },
        { in: [0, 1], out: [1] },
        { in: [1, 0], out: [1] },
        { in: [1, 1], out: [0] },
      ],
    },
    {
      id: 5,
      name: "半加器（芯片学会 1+1=10！）",
      shortName: "5. 造加法器",
      unlocks: "HALF_ADDER",
      tagline: "亲手造出第一颗会算数的芯片：输出【本位和 Sum】与【进位 Carry】",
      principle:
        "见证奇迹的时刻！二进制加法 1+1=满2进1（本位留0，进位1）。你看真值表：【本位和】其实就是 XOR，【进位】其实就是全 1 才亮的 AND！",
      hint: "把 A 和 B 同时连给 XOR 和 AND；XOR 的输出连到【和 Sum】，AND 的输出连到【进位 Carry】！",
      palette: ["XOR", "AND", "OR", "NOT", "NAND"],
      inputs: [
        { id: "in_a", name: "A", x: 85, y: 130 },
        { id: "in_b", name: "B", x: 85, y: 260 },
      ],
      outputs: [
        { id: "out_sum", name: "和 Sum", x: 575, y: 130 },
        { id: "out_carry", name: "进位 Carry", x: 575, y: 260 },
      ],
      starterNodes: [
        { id: "g1", type: "XOR", x: 330, y: 130 },
        { id: "g2", type: "AND", x: 330, y: 260 },
      ],
      truthTable: [
        { in: [0, 0], out: [0, 0] },
        { in: [0, 1], out: [1, 0] },
        { in: [1, 0], out: [1, 0] },
        { in: [1, 1], out: [0, 1] },
      ],
    },
    {
      id: 6,
      name: "AI 最小细胞 · 1-Bit MAC",
      shortName: "6. 造 AI 细胞",
      unlocks: "MINI_MAC",
      tagline: "把乘法与累加焊在一起：计算 Acc_new = (x × w) + old_acc！",
      principle:
        "AI 芯片最核心的乘累加 MAC，拆到 1 位居然简单到难以置信：二进制里 1 位乘法 x × w 就是一颗 AND 门（只有 1×1=1）！再把乘积和旧累加值送进你刚造的【半加器】就成了！",
      hint: "把 x 和 w 连进 AND 算出乘积；再把 AND 的输出和【旧累加 Acc】一起连进【半加器】；半加器的【和】与【进位】分别连到右侧输出！",
      palette: ["AND", "HALF_ADDER", "XOR", "OR", "NOT", "NAND"],
      inputs: [
        { id: "in_x", name: "输入 x", x: 75, y: 95 },
        { id: "in_w", name: "权重 w", x: 75, y: 195 },
        { id: "in_acc", name: "旧累加", x: 75, y: 295 },
      ],
      outputs: [
        { id: "out_sum", name: "新累加", x: 585, y: 145 },
        { id: "out_carry", name: "进位", x: 585, y: 255 },
      ],
      starterNodes: [
        { id: "g1", type: "AND", x: 245, y: 145 },
        { id: "g2", type: "HALF_ADDER", x: 420, y: 205 },
      ],
      truthTable: [
        { in: [0, 1, 0], out: [0, 0] }, // 0*1 + 0 = 00
        { in: [1, 1, 0], out: [1, 0] }, // 1*1 + 0 = 01
        { in: [0, 1, 1], out: [1, 0] }, // 0*1 + 1 = 01
        { in: [1, 0, 1], out: [1, 0] }, // 1*0 + 1 = 01
        { in: [1, 1, 1], out: [0, 1] }, // 1*1 + 1 = 10 (满2进1!)
      ],
    },
  ];

  /**
   * 组合逻辑电路求值器（迭代松弛 + 环路检测）
   * @param {Array} nodes
   * @param {Array} wires  { id, fromNode, fromPort, toNode, toPort }
   * @param {Object} inputValues  { nodeId: 0|1 }
   */
  function evaluateCircuit(nodes, wires, inputValues) {
    const nodeMap = new Map();
    const outVals = new Map(); // nodeId -> [val0, val1, ...]

    nodes.forEach((n) => {
      nodeMap.set(n.id, n);
      const spec = GATE_SPECS[n.type];
      if (n.type === "INPUT") {
        const v = inputValues[n.id] !== undefined ? inputValues[n.id] : (n.value || 0);
        outVals.set(n.id, [v ? 1 : 0]);
      } else {
        outVals.set(n.id, new Array(Math.max(1, spec.outputs.length)).fill(0));
      }
    });

    // 构建目标输入连线查询表：`${toNode}:${toPort}` -> wire
    const inWireMap = new Map();
    wires.forEach((w) => {
      inWireMap.set(`${w.toNode}:${w.toPort}`, w);
    });

    // 迭代传播直到稳定（最多 nodes.length + 3 轮，超限说明有反馈回路）
    const maxIters = nodes.length + 4;
    let changed = true;
    let iter = 0;

    while (changed && iter < maxIters) {
      changed = false;
      iter += 1;
      for (const n of nodes) {
        if (n.type === "INPUT") continue;
        const spec = GATE_SPECS[n.type];
        const ins = spec.inputs.map((_, pIdx) => {
          const w = inWireMap.get(`${n.id}:${pIdx}`);
          if (!w) return 0;
          const srcArr = outVals.get(w.fromNode);
          return srcArr ? (srcArr[w.fromPort] || 0) : 0;
        });
        const nextOut = spec.eval(ins, n);
        const prevOut = outVals.get(n.id);
        for (let k = 0; k < nextOut.length; k++) {
          if (nextOut[k] !== prevOut[k]) {
            changed = true;
            break;
          }
        }
        outVals.set(n.id, nextOut);
      }
    }

    return {
      outVals,
      hasCycle: changed,
    };
  }

  /**
   * 用当前关卡全部真值表向量自动验收玩家搭好的电路
   */
  function verifyLevel(level, nodes, wires) {
    const rows = level.truthTable.map((row) => {
      const inputMap = {};
      level.inputs.forEach((inp, idx) => {
        inputMap[inp.id] = row.in[idx];
      });
      const res = evaluateCircuit(nodes, wires, inputMap);
      const actual = level.outputs.map((o) => {
        const arr = res.outVals.get(o.id);
        return arr ? arr[0] : 0;
      });
      const pass = !res.hasCycle && actual.every((v, idx) => v === row.out[idx]);
      return { expected: row.out, actual, in: row.in, pass, hasCycle: res.hasCycle };
    });

    // 确保所有输出端至少被连上线（防止全 0 空电路误判通过某些全 0 行）
    const allOutputsWired = level.outputs.every((o) => wires.some((w) => w.toNode === o.id));
    const allPassed = allOutputsWired && rows.every((r) => r.pass);

    return { rows, allPassed, allOutputsWired };
  }

  global.CircuitCore = {
    GATE_SPECS,
    LEVELS,
    evaluateCircuit,
    verifyLevel,
  };
})(window);
