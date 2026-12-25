@echo off
chcp 65001 >nul
set "PATH=C:\iverilog\bin;C:\iverilog\gtkwave\bin;%PATH%"
cd /d "%~dp0"

echo [1/3] 正在用 Icarus Verilog 编译真实芯片代码 mini_tpu_2x2.v ...
iverilog -o mini_tpu.vvp mini_tpu_2x2.v tb_mini_tpu_2x2.v
if errorlevel 1 (
    echo 编译失败，请检查 Verilog 语法！
    pause
    exit /b 1
)

echo [2/3] 正在运行 100MHz 硬件时序仿真 ...
vvp mini_tpu.vvp

echo [3/3] 正在打开真实数字波形软件 GTKWave ...
start "" gtkwave mini_tpu_wave.vcd
pause
