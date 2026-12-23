"""
第一幕 · 第 1 关：从 1 个逻辑门（NAND）到 AI 芯片的心脏（MAC 乘累加器）

本实验的核心目的：
1. 打破“芯片很神秘”的黑盒：整颗 AI 芯片最底层，只需要一种开关 —— NAND（与非门）。
2. 逐层往上搭积木：
   NAND 门 -> 基础逻辑门(NOT/AND/OR/XOR) -> 加法器 -> 乘法器 -> MAC(乘累加单元)
3. 亲眼见证：用最底层的 0 和 1 开关，算出一个真实 AI 神经元的前向计算！
4. 顺带统计：算一次简单的神经元，底层居然要翻动多少次逻辑门（初识硬件成本与能耗）。

运行方式：
    python lab01_nand_to_mac.py
"""

# =============================================================================
# 统计器：记录底层 NAND 门一共被触发了多少次（模拟芯片的晶体管开关开销 / 功耗直觉）
# =============================================================================
NAND_CALLS = 0


def reset_gate_counter() -> None:
    global NAND_CALLS
    NAND_CALLS = 0


def get_gate_counter() -> int:
    return NAND_CALLS


# =============================================================================
# 第 1 层：宇宙的起点 —— 唯一的底层硬件积木：NAND（与非门）
# 规则：只有当输入 a 和 b 同时为 1 时，输出才为 0；其余情况都输出 1。
# 真实芯片里，1 个 NAND 门只需要 4 个晶体管。
# =============================================================================
def NAND(a: int, b: int) -> int:
    global NAND_CALLS
    NAND_CALLS += 1
    return 0 if (a == 1 and b == 1) else 1


# =============================================================================
# 第 2 层：完全只用 NAND，搭出所有基础逻辑门
# （注意：下面不允许使用 Python 的 not / and / or / ^ / + / * 运算符！）
# =============================================================================
def NOT(a: int) -> int:
    """非门：把 0 变 1，1 变 0"""
    return NAND(a, a)


def AND(a: int, b: int) -> int:
    """与门：两个都是 1 才输出 1"""
    return NOT(NAND(a, b))


def OR(a: int, b: int) -> int:
    """或门：只要有一个 1 就输出 1（德摩根定律）"""
    return NAND(NOT(a), NOT(b))


def XOR(a: int, b: int) -> int:
    """异或门：两个输入不同时输出 1（二进制加法的核心！）"""
    t = NAND(a, b)
    return NAND(NAND(a, t), NAND(b, t))


# =============================================================================
# 第 3 层：用逻辑门造出「加法器」
# =============================================================================
def half_adder(a: int, b: int) -> tuple[int, int]:
    """半加器：两个 1 位二进制数相加 -> 返回 (本位和 sum, 进位 carry)"""
    s = XOR(a, b)
    c = AND(a, b)
    return s, c


def full_adder(a: int, b: int, carry_in: int) -> tuple[int, int]:
    """全加器：带上游进位的 1 位加法 -> 返回 (本位和 sum, 进位 carry_out)"""
    s1, c1 = half_adder(a, b)
    s2, c2 = half_adder(s1, carry_in)
    c_out = OR(c1, c2)
    return s2, c_out


def int_to_bits(value: int, width: int) -> list[int]:
    """辅助函数（测试仪）：把十进制整数转为低位在前的二进制列表（模拟电线上的高低电平）"""
    if value < 0:
        raise ValueError("第 1 关先玩非负整数，负数的补码表示我们下一关解锁！")
    return [(value >> i) & 1 for i in range(width)]


def bits_to_int(bits: list[int]) -> int:
    """辅助函数（测试仪）：把电线上的 0/1 电平还原成人类可读的十进制数"""
    total = 0
    for i, bit in enumerate(bits):
        total += bit * (1 << i)
    return total


def format_bits(bits: list[int]) -> str:
    """把低位在前的比特列表，按人类习惯的高位在前打印出来，比如 '00001010'"""
    return "".join(str(b) for b in reversed(bits))


def n_bit_adder(bits_a: list[int], bits_b: list[int]) -> tuple[list[int], int]:
    """
    N 位行波进位加法器（Ripple-Carry Adder）
    把 N 个全加器像多米诺骨牌一样串联起来！
    返回: (结果比特列表, 最高位溢出标志 overflow)
    """
    assert len(bits_a) == len(bits_b), "两根总线的位宽必须一致！"
    width = len(bits_a)
    result = []
    carry = 0
    for i in range(width):
        s, carry = full_adder(bits_a[i], bits_b[i], carry)
        result.append(s)
    return result, carry


# =============================================================================
# 第 4 层：用加法器 + 与门造出「硬件乘法器」
# 原理就是小学列竖式乘法，只不过在二进制里，“乘以 0 或 1”刚好就是一个 AND 门！
# =============================================================================
def n_bit_multiplier(bits_a: list[int], bits_b: list[int], out_width: int) -> tuple[list[int], int]:
    """
    纯逻辑门硬件乘法器：计算 a * b，结果保存在 out_width 位总线里
    """
    width = len(bits_a)
    acc = [0] * out_width
    overflow_flag = 0

    for i in range(width):
        # 生成第 i 行“部分积”：用 bits_b[i] 去和 bits_a 的每一位做 AND，并左移 i 位
        partial = [0] * out_width
        for j in range(width):
            bit_val = AND(bits_a[j], bits_b[i])
            pos = i + j
            if pos < out_width:
                partial[pos] = bit_val
            elif bit_val == 1:
                overflow_flag = 1
        acc, c_out = n_bit_adder(acc, partial)
        if c_out == 1:
            overflow_flag = 1

    return acc, overflow_flag


# =============================================================================
# 第 5 层：AI 芯片真正的心脏 —— MAC 单元（Multiply-Accumulate，乘累加器）
# 几乎所有 AI 大模型 90% 以上的算力，都在疯狂重复做这一件事：
#     acc_new = acc_old + (x * w)
# =============================================================================
class HardwareMAC:
    """
    一颗由纯 NAND 门搭出来的极简 MAC 单元。
    - input_width: 输入数据 x 和权重 w 的位宽（比如 8-bit，类似 INT8 量化！）
    - acc_width:   累加器寄存器位宽（通常更宽，比如 16-bit，防止连续累加溢出）
    """

    def __init__(self, input_width: int = 8, acc_width: int = 16):
        self.input_width = input_width
        self.acc_width = acc_width
        self.acc_bits = [0] * acc_width
        self.overflowed = False

    def clear(self) -> None:
        self.acc_bits = [0] * self.acc_width
        self.overflowed = False

    def step(self, x: int, w: int) -> dict:
        """执行一次乘累加：acc = acc + x * w，全部通过底层 NAND 门完成"""
        before_calls = get_gate_counter()

        x_bits = int_to_bits(x, self.input_width)
        w_bits = int_to_bits(w, self.input_width)

        # 1) 硬件乘法：x * w
        prod_bits, mul_ovf = n_bit_multiplier(x_bits, w_bits, self.acc_width)

        # 2) 硬件累加：acc + prod
        self.acc_bits, add_ovf = n_bit_adder(self.acc_bits, prod_bits)

        if mul_ovf or add_ovf:
            self.overflowed = True

        used_nands = get_gate_counter() - before_calls
        return {
            "x": x,
            "w": w,
            "x_bits": format_bits(x_bits),
            "w_bits": format_bits(w_bits),
            "product": bits_to_int(prod_bits),
            "acc_value": bits_to_int(self.acc_bits),
            "acc_bits": format_bits(self.acc_bits),
            "nand_calls": used_nands,
            "overflow": self.overflowed,
        }


# =============================================================================
# 交互演示：亲眼看看 0/1 开关怎么算出一个 AI 神经元！
# =============================================================================
def run_lab_demo() -> None:
    print("=" * 68)
    print("  第一幕 · 第 1 关：从 1 个 NAND 门到 AI 芯片心脏（MAC 单元）")
    print("=" * 68)

    # 实验 1：验证基础逻辑门真值表
    print("\n[实验 1] 验证由唯一积木 NAND 搭出的基础逻辑门：")
    print("  a  b | NAND NOT(a) AND  OR  XOR")
    print("  -----+-------------------------")
    for a in (0, 1):
        for b in (0, 1):
            print(f"  {a}  {b} |  {NAND(a, b)}     {NOT(a)}     {AND(a, b)}    {OR(a, b)}    {XOR(a, b)}")

    # 实验 2：8 位硬件加法器
    reset_gate_counter()
    a_val, b_val = 23, 19
    sum_bits, ovf = n_bit_adder(int_to_bits(a_val, 8), int_to_bits(b_val, 8))
    print("\n[实验 2] 8 位纯逻辑门加法器：")
    print(f"  {a_val} ({format_bits(int_to_bits(a_val, 8))}) + "
          f"{b_val} ({format_bits(int_to_bits(b_val, 8))}) = "
          f"{bits_to_int(sum_bits)} ({format_bits(sum_bits)}) | 溢出={ovf}")
    print(f"  -> 本次 8 位加法一共触发了 {get_gate_counter()} 次 NAND 门（约 {get_gate_counter() * 4} 次晶体管开关）")

    # 实验 3：用纯 NAND 门搭出来的 MAC 单元，计算一个迷你 AI 神经元！
    # 假设一个 AI 神经元用来判断“今天要不要带伞”，收到 3 个特征输入：
    #   x = [云量=7, 湿度=9, 风速=4]
    #   w = [权重1=6, 权重2=5, 权重3=2]
    #   偏置 bias = 10（看作输入=1，权重=10）
    # 计算：score = 7*6 + 9*5 + 4*2 + 1*10 = 42 + 45 + 8 + 10 = 105
    print("\n[实验 3] 用我们的纯 NAND 门 MAC 心脏，跑通第一个 AI 神经元！")
    print("  场景：判断【出门要不要带伞】的迷你神经元")
    features = [
        ("云量特征 x1", 7, 6),
        ("湿度特征 x2", 9, 5),
        ("风速特征 x3", 4, 2),
        ("偏置项 bias", 1, 10),
    ]

    reset_gate_counter()
    mac = HardwareMAC(input_width=8, acc_width=16)

    for name, x, w in features:
        info = mac.step(x, w)
        print(
            f"  Step [{name}] x={x:<2} ({info['x_bits']}) * w={w:<2} ({info['w_bits']}) "
            f"= {info['product']:<3} -> 累加器={info['acc_value']:<3} "
            f"| 触发 {info['nand_calls']} 次 NAND"
        )

    final_score = bits_to_int(mac.acc_bits)
    threshold = 80
    decision = "带伞！(激活=1)" if final_score >= threshold else "不用带伞 (激活=0)"
    print(f"\n  >>> 神经元最终输出得分: {final_score} (阈值={threshold}) -> 决策: {decision}")
    print(f"  >>> 算完这 1 个极小神经元，底层一共翻动了 {get_gate_counter()} 次 NAND 门！")

    # 实验 4：体验芯片“位宽溢出”事故（为什么 AI 芯片累加器必须比输入位宽更宽？）
    print("\n[实验 4] 硬件位宽对比实验（如果把累加器砍窄成 8-bit 会怎样？）：")
    narrow_mac = HardwareMAC(input_width=8, acc_width=8)
    big_x, big_w = 20, 20  # 正确结果应为 400，但 8-bit 最大只能装 255！
    res = narrow_mac.step(big_x, big_w)
    print(f"  用 8-bit 窄累加器算 {big_x} * {big_w}：")
    print(f"  -> 数学正确答案: {big_x * big_w}")
    print(f"  -> 硬件实际输出: {res['acc_value']} ({res['acc_bits']}) | 溢出警报={res['overflow']}！")
    print("  -> 结论：这就是为什么英伟达 GPU 用 INT8/FP8 乘，却必须用 INT32/FP32 累加！")
    print("=" * 68)


if __name__ == "__main__":
    run_lab_demo()
