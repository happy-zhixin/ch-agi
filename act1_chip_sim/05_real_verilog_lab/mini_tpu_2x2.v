// ============================================================================
// 真实可综合 Verilog HDL 硬件代码：2x2 脉动阵列迷你 AI 芯片 (Mini-TPU v1.0)
// 可以直接用 Icarus Verilog 仿真，也可以用 Yosys 综合，甚至烧录到 FPGA 芯片里！
// ============================================================================
`timescale 1ns/1ps

// 1. 单个 MAC 算力心脏（带权重驻留寄存器）
module mac_pe #(
    parameter IN_WIDTH  = 8,
    parameter ACC_WIDTH = 16
)(
    input  wire                        clk,      // 时钟节拍
    input  wire                        rst_n,    // 低电平复位
    input  wire                        load_w,   // 1=装填权重, 0=正常脉动计算
    input  wire signed [IN_WIDTH-1:0]  w_in,     // 待锁存的权重
    input  wire signed [IN_WIDTH-1:0]  x_in,     // 左侧传来的输入 x
    input  wire signed [ACC_WIDTH-1:0] p_in,     // 上方传来的部分和 p
    output reg  signed [IN_WIDTH-1:0]  x_out,    // 向右传给邻居的 x
    output reg  signed [ACC_WIDTH-1:0] p_out     // 向下传给邻居的新部分和
);
    reg signed [IN_WIDTH-1:0] weight_reg;

    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            weight_reg <= 0;
            x_out      <= 0;
            p_out      <= 0;
        end else if (load_w) begin
            weight_reg <= w_in;
            x_out      <= 0;
            p_out      <= 0;
        end else begin
            x_out <= x_in;
            p_out <= p_in + (x_in * weight_reg);
        end
    end
endmodule

// 2. 顶层芯片模块：把 4 颗 MAC 物理互连成 2x2 脉动阵列！
module mini_tpu_2x2 #(
    parameter IN_WIDTH  = 8,
    parameter ACC_WIDTH = 16
)(
    input  wire                        clk,
    input  wire                        rst_n,
    input  wire                        load_w,
    // 4 个权重装填口（对应 2x2 权重矩阵 W）
    input  wire signed [IN_WIDTH-1:0]  w00, w01, w10, w11,
    // 左侧两路输入口（第 2 路需在外部晚 1 拍错拍进场）
    input  wire signed [IN_WIDTH-1:0]  x_row0,
    input  wire signed [IN_WIDTH-1:0]  x_row1,
    // 底部两列最终结果输出总线
    output wire signed [ACC_WIDTH-1:0] y_col0,
    output wire signed [ACC_WIDTH-1:0] y_col1
);
    // 芯片内部真实互连铜线（wire）
    wire signed [IN_WIDTH-1:0]  x_00_to_01;   // 上排：左 -> 右传数量
    wire signed [IN_WIDTH-1:0]  x_10_to_11;   // 下排：左 -> 右传数量
    wire signed [ACC_WIDTH-1:0] p_00_to_10;   // 左列：上 -> 下传小票
    wire signed [ACC_WIDTH-1:0] p_01_to_11;   // 右列：上 -> 下传小票
    wire signed [IN_WIDTH-1:0]  x_unused_01, x_unused_11;

    // 左上角：A 超市苹果员 PE(0,0)
    mac_pe #(.IN_WIDTH(IN_WIDTH), .ACC_WIDTH(ACC_WIDTH)) pe00 (
        .clk(clk), .rst_n(rst_n), .load_w(load_w),
        .w_in(w00), .x_in(x_row0), .p_in(16'sd0),
        .x_out(x_00_to_01), .p_out(p_00_to_10)
    );

    // 右上角：B 超市苹果员 PE(0,1)
    mac_pe #(.IN_WIDTH(IN_WIDTH), .ACC_WIDTH(ACC_WIDTH)) pe01 (
        .clk(clk), .rst_n(rst_n), .load_w(load_w),
        .w_in(w01), .x_in(x_00_to_01), .p_in(16'sd0),
        .x_out(x_unused_01), .p_out(p_01_to_11)
    );

    // 左下角：A 超市香蕉员 PE(1,0)
    mac_pe #(.IN_WIDTH(IN_WIDTH), .ACC_WIDTH(ACC_WIDTH)) pe10 (
        .clk(clk), .rst_n(rst_n), .load_w(load_w),
        .w_in(w10), .x_in(x_row1), .p_in(p_00_to_10),
        .x_out(x_10_to_11), .p_out(y_col0)
    );

    // 右下角：B 超市香蕉员 PE(1,1)
    mac_pe #(.IN_WIDTH(IN_WIDTH), .ACC_WIDTH(ACC_WIDTH)) pe11 (
        .clk(clk), .rst_n(rst_n), .load_w(load_w),
        .w_in(w11), .x_in(x_10_to_11), .p_in(p_01_to_11),
        .x_out(x_unused_11), .p_out(y_col1)
    );
endmodule
