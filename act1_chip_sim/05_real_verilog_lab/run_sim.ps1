# 真实 Verilog 硬件编译与仿真脚本（Windows PowerShell 5.1 原生版）
$ErrorActionPreference = "Stop"
$env:PATH = "C:\iverilog\bin;C:\iverilog\gtkwave\bin;" + $env:PATH
$labDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $labDir

Write-Host "[1/3] 正在用真实 Icarus Verilog 编译 mini_tpu_2x2.v ..." -ForegroundColor Cyan
& iverilog -o mini_tpu.vvp mini_tpu_2x2.v tb_mini_tpu_2x2.v

Write-Host "[2/3] 正在运行 100MHz 硬件时序仿真 (vvp) ..." -ForegroundColor Cyan
& vvp mini_tpu.vvp

Write-Host "[3/3] 真实波形文件已生成: $(Join-Path $labDir 'mini_tpu_wave.vcd')" -ForegroundColor Green
Write-Host "      可直接访问网页波形器: http://127.0.0.1:8767/05_real_verilog_lab/view_wave.html" -ForegroundColor Yellow
Write-Host "      或尝试启动桌面版 GTKWave..." -ForegroundColor Yellow

# 规避老版 GTKWave 中文路径闪退：切换到当前目录后仅传纯英文文件名
Start-Process -FilePath "C:\iverilog\gtkwave\bin\gtkwave.exe" -ArgumentList "mini_tpu_wave.vcd" -WorkingDirectory $labDir
