// ============================================================================
// 真实世界里的芯片代码长什么样？
// 这是一份标准可综合的 Verilog HDL (RTL) 硬件描述代码：
// 实现了你在第一幕亲手学过的：带时钟寄存器的 MAC 单元 + 2x2 脉动阵列核心！
// 真实芯片厂（如台积电）的 EDA 工具会把它自动翻译成成千上万颗 NAND 逻辑门。
// ============================================================================

module mac_pe #(
    parameter IN_WIDTH  = 8,
    parameter ACC_WIDTH = 16
)(
    input  wire                        clk,      // 时钟节拍（Clock）
    input  wire                        rst_n,    // 复位信号
    input  wire                        load_w,   // 权重装填使能（LOAD_W 指令）
    input  wire signed [IN_WIDTH-1:0]  w_in,     // 待锁存的权重（盐罐子）
    input  wire signed [IN_WIDTH-1:0]  x_in,     // 左侧传来的输入 x
    input  wire signed [ACC_WIDTH-1:0] p_in,     // 上方传来的部分和 p
    output reg  signed [IN_WIDTH-1:0]  x_out,    // 下一拍向右传给邻居的 x
    output reg  signed [ACC_WIDTH-1:0] p_out     // 下一拍向下传给邻居的新部分和
);
    // 权重驻留寄存器（Weight Stationary Register）
    reg signed [IN_WIDTH-1:0] weight_reg;

    // 每敲一次时钟上升沿（posedge clk），芯片硬件同步动作！
    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            weight_reg <= 0;
            x_out      <= 0;
            p_out      <= 0;
        end else if (load_w) begin
            // 装填指令：把权重锁死在寄存器里
            weight_reg <= w_in;
        end else begin
            // 核心乘累加 + 脉动传球：x 往右传，p_in + x*w 往下传！
            x_out <= x_in;
            p_out <= p_in + (x_in * weight_reg);
        end
    end
endmodule
