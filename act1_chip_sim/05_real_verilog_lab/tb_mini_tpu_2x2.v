// ============================================================================
// 真实硬件测试平台 (Testbench)：给 mini_tpu_2x2 通上 100MHz 时钟并自动验收！
// 仿真结束后会自动生成真实波形文件 mini_tpu_wave.vcd（可用 GTKWave 打开查看）
// ============================================================================
`timescale 1ns/1ps

module tb_mini_tpu_2x2;
    reg               clk;
    reg               rst_n;
    reg               load_w;
    reg signed [7:0]  w00, w01, w10, w11;
    reg signed [7:0]  x_row0, x_row1;
    wire signed [15:0] y_col0, y_col1;

    // 实例化被测芯片 (DUT = Device Under Test)
    mini_tpu_2x2 dut (
        .clk(clk), .rst_n(rst_n), .load_w(load_w),
        .w00(w00), .w01(w01), .w10(w10), .w11(w11),
        .x_row0(x_row0), .x_row1(x_row1),
        .y_col0(y_col0), .y_col1(y_col1)
    );

    // 生成真实时钟方波：每 5ns 翻转一次 -> 周期 10ns (100 MHz 主频!)
    initial clk = 0;
    always #5 clk = ~clk;

    integer pass_count = 0;

    initial begin
        // 导出真实数字信号波形文件 (.vcd)
        $dumpfile("mini_tpu_wave.vcd");
        $dumpvars(0, tb_mini_tpu_2x2);

        $display("============================================================");
        $display("  REAL VERILOG HARDWARE SIMULATION: mini_tpu_2x2 (100MHz)");
        $display("  Weight W = [[2, 1], [3, 4]]  |  Input X = [[1, 2], [3, 1]]");
        $display("  Expected Output Y = [[8, 9], [9, 7]]");
        $display("============================================================");

        // 0) 复位清零
        rst_n = 0; load_w = 0;
        w00 = 2; w01 = 1; w10 = 3; w11 = 4;
        x_row0 = 0; x_row1 = 0;
        #12;
        rst_n = 1;

        // 1) 执行 LOAD_W 指令：把 4 个权重锁进 4 颗物理 MAC 寄存器
        @(negedge clk);
        load_w = 1;
        @(posedge clk); #1;
        $display("[t=%3tns] LOAD_W -> 4 weights latched into PE registers!", $time);

        // 2) 拍 1：送入顾客 1 的苹果 (x_row0 = 1)，香蕉晚 1 拍 (x_row1 = 0)
        @(negedge clk);
        load_w = 0;
        x_row0 = 8'sd1;
        x_row1 = 8'sd0;
        @(posedge clk); #1;
        $display("[t=%3tns] Cycle 1 | x_row0=%2d, x_row1=%2d | y_col0=%3d, y_col1=%3d", $time, x_row0, x_row1, y_col0, y_col1);

        // 3) 拍 2：送入顾客 2 的苹果 (3) + 顾客 1 的香蕉 (2) -> 底部左列应吐出 Y[0,0] = 8 !
        @(negedge clk);
        x_row0 = 8'sd3;
        x_row1 = 8'sd2;
        @(posedge clk); #1;
        $display("[t=%3tns] Cycle 2 | x_row0=%2d, x_row1=%2d | y_col0=%3d (expect Y[0,0]=8), y_col1=%3d", $time, x_row0, x_row1, y_col0, y_col1);
        if (y_col0 === 16'sd8) pass_count = pass_count + 1;

        // 4) 拍 3：送入顾客 2 的香蕉 (1) -> 底部应同时吐出 Y[1,0] = 9 和 Y[0,1] = 9 !
        @(negedge clk);
        x_row0 = 8'sd0;
        x_row1 = 8'sd1;
        @(posedge clk); #1;
        $display("[t=%3tns] Cycle 3 | x_row0=%2d, x_row1=%2d | y_col0=%3d (expect Y[1,0]=9), y_col1=%3d (expect Y[0,1]=9)", $time, x_row0, x_row1, y_col0, y_col1);
        if (y_col0 === 16'sd9) pass_count = pass_count + 1;
        if (y_col1 === 16'sd9) pass_count = pass_count + 1;

        // 5) 拍 4：清空输入，等待最后一张小票从右下角吐出 Y[1,1] = 7 !
        @(negedge clk);
        x_row0 = 8'sd0;
        x_row1 = 8'sd0;
        @(posedge clk); #1;
        $display("[t=%3tns] Cycle 4 | x_row0=%2d, x_row1=%2d | y_col0=%3d, y_col1=%3d (expect Y[1,1]=7)", $time, x_row0, x_row1, y_col0, y_col1);
        if (y_col1 === 16'sd7) pass_count = pass_count + 1;

        #10;
        $display("------------------------------------------------------------");
        if (pass_count == 4)
            $display("  PASS! 4/4 hardware outputs matched [[8, 9], [9, 7]]!");
        else
            $display("  FAIL! Only %0d/4 outputs matched.", pass_count);
        $display("  Waveform saved to: mini_tpu_wave.vcd");
        $display("============================================================");
        $finish;
    end
endmodule
