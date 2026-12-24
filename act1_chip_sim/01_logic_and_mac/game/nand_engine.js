/**
 * 硅基创世纪 · 底层真实 NAND 硬件模拟引擎
 * 与 lab01_nand_to_mac.py 保持 100% 一致的硬件原则：
 * 所有逻辑门、加法器、乘法器、MAC 单元全部严格基于唯一底层积木 NAND(a, b) 运算！
 */
(function (global) {
  let nandCalls = 0;

  function resetGateCounter() {
    nandCalls = 0;
  }

  function getGateCounter() {
    return nandCalls;
  }

  // 宇宙的起点：唯一的底层硬件开关 NAND（真实芯片仅需 4 个晶体管）
  function NAND(a, b) {
    nandCalls += 1;
    return a === 1 && b === 1 ? 0 : 1;
  }

  // 完全由 NAND 搭出的基础逻辑门
  function NOT(a) {
    return NAND(a, a);
  }

  function AND(a, b) {
    return NOT(NAND(a, b));
  }

  function OR(a, b) {
    return NAND(NOT(a), NOT(b));
  }

  function XOR(a, b) {
    const t = NAND(a, b);
    return NAND(NAND(a, t), NAND(b, t));
  }

  function halfAdder(a, b) {
    return { sum: XOR(a, b), carry: AND(a, b) };
  }

  function fullAdder(a, b, carryIn) {
    const h1 = halfAdder(a, b);
    const h2 = halfAdder(h1.sum, carryIn);
    const carryOut = OR(h1.carry, h2.carry);
    return { sum: h2.sum, carryOut };
  }

  function intToBits(value, width) {
    const v = Math.max(0, Math.floor(value));
    const bits = [];
    for (let i = 0; i < width; i++) {
      bits.push((v >> i) & 1);
    }
    return bits;
  }

  function bitsToInt(bits) {
    let total = 0;
    for (let i = 0; i < bits.length; i++) {
      if (bits[i]) total += Math.pow(2, i);
    }
    return total;
  }

  function formatBits(bits) {
    return bits.slice().reverse().join("");
  }

  // N 位行波进位加法器（返回每一位的详细进位轨迹，方便游戏做多米诺骨牌动画！）
  function nBitAdder(bitsA, bitsB) {
    const width = bitsA.length;
    const result = [];
    const trace = [];
    let carry = 0;

    for (let i = 0; i < width; i++) {
      const before = nandCalls;
      const carryIn = carry;
      const res = fullAdder(bitsA[i], bitsB[i], carryIn);
      result.push(res.sum);
      carry = res.carryOut;
      trace.push({
        bitIndex: i,
        a: bitsA[i],
        b: bitsB[i],
        carryIn,
        sum: res.sum,
        carryOut: carry,
        nands: nandCalls - before,
      });
    }

    return { bits: result, overflow: carry, trace };
  }

  // 纯逻辑门硬件乘法器
  function nBitMultiplier(bitsA, bitsB, outWidth) {
    const width = bitsA.length;
    let acc = new Array(outWidth).fill(0);
    let overflow = 0;

    for (let i = 0; i < width; i++) {
      const partial = new Array(outWidth).fill(0);
      for (let j = 0; j < width; j++) {
        const bitVal = AND(bitsA[j], bitsB[i]);
        const pos = i + j;
        if (pos < outWidth) {
          partial[pos] = bitVal;
        } else if (bitVal === 1) {
          overflow = 1;
        }
      }
      const addRes = nBitAdder(acc, partial);
      acc = addRes.bits;
      if (addRes.overflow === 1) {
        overflow = 1;
      }
    }

    return { bits: acc, overflow };
  }

  // 硬件 MAC 单元（支持自定义输入位宽、累加器位宽、以及未来彩蛋：零值跳过 Zero-Skipping）
  class HardwareMAC {
    constructor(inputWidth = 8, accWidth = 16, zeroSkip = false) {
      this.inputWidth = inputWidth;
      this.accWidth = accWidth;
      this.zeroSkip = zeroSkip;
      this.clear();
    }

    clear() {
      this.accBits = new Array(this.accWidth).fill(0);
      this.overflowed = false;
      this.totalNands = 0;
    }

    step(x, w) {
      const before = getGateCounter();
      const maxIn = Math.pow(2, this.inputWidth) - 1;
      const clampedX = Math.max(0, Math.min(maxIn, Math.floor(x)));
      const clampedW = Math.max(0, Math.min(maxIn, Math.floor(w)));

      const xBits = intToBits(clampedX, this.inputWidth);
      const wBits = intToBits(clampedW, this.inputWidth);

      // 彩蛋特性：零值跳过（检测输入或权重为 0 时，用极简检测电路直接门控时钟，省掉整套乘法累加！）
      if (this.zeroSkip && (clampedX === 0 || clampedW === 0)) {
        // 仅花费极少量 NAND 门做零值检测（OR 树检测是否全 0）
        for (let i = 0; i < this.inputWidth; i++) {
          NAND(xBits[i], xBits[i]);
        }
        const usedNands = getGateCounter() - before;
        this.totalNands += usedNands;
        return {
          x: clampedX,
          w: clampedW,
          xBits: formatBits(xBits),
          wBits: formatBits(wBits),
          product: 0,
          accValue: bitsToInt(this.accBits),
          accBits: formatBits(this.accBits),
          nandCalls: usedNands,
          transistors: usedNands * 4,
          overflow: this.overflowed,
          skipped: true,
        };
      }

      const mul = nBitMultiplier(xBits, wBits, this.accWidth);
      const add = nBitAdder(this.accBits, mul.bits);
      this.accBits = add.bits;
      if (mul.overflow === 1 || add.overflow === 1) {
        this.overflowed = true;
      }

      const usedNands = getGateCounter() - before;
      this.totalNands += usedNands;

      return {
        x: clampedX,
        w: clampedW,
        xBits: formatBits(xBits),
        wBits: formatBits(wBits),
        product: bitsToInt(mul.bits),
        accValue: bitsToInt(this.accBits),
        accBits: formatBits(this.accBits),
        nandCalls: usedNands,
        transistors: usedNands * 4,
        overflow: this.overflowed,
        skipped: false,
      };
    }
  }

  global.NandEngine = {
    resetGateCounter,
    getGateCounter,
    NAND,
    NOT,
    AND,
    OR,
    XOR,
    halfAdder,
    fullAdder,
    intToBits,
    bitsToInt,
    formatBits,
    nBitAdder,
    nBitMultiplier,
    HardwareMAC,
  };
})(window);
