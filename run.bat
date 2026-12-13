@echo off
rem 姓名：朱泊旭 | 学号：206 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
rem 一键启动项目：检查 Node.js -> 安装依赖 -> 启动后端 -> 自动打开首页
chcp 936 >nul
title 青苹果短剧 - 一键启动
cd /d "%~dp0backend"

echo ==========================================
echo    青苹果短剧 - 一键启动
echo ==========================================
echo.

rem 端口已被占用时，说明服务已在运行，直接打开浏览器
netstat -ano | findstr ":8206" | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 goto opened

where node >nul 2>nul
if errorlevel 1 goto no_node

if not exist "node_modules" goto install
goto run

:install
echo [提示] 未找到依赖，正在安装...
where cnpm >nul 2>nul
if errorlevel 1 goto npm_install
call cnpm i
if errorlevel 1 goto install_fail
goto run

:npm_install
call npm i
if errorlevel 1 goto install_fail
goto run

:run
echo [1/2] 启动后端服务：http://localhost:8206
echo [2/2] 3 秒后自动打开首页
echo.
echo 提示：请确保 MySQL 服务已启动；按 Ctrl+C 可停止服务。
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://localhost:8206'"
node server.js
pause
exit /b 0

:opened
echo [提示] 检测到 8206 端口已在运行，直接打开首页...
start "" "http://localhost:8206"
timeout /t 2 >nul
exit /b 0

:no_node
echo [错误] 未检测到 Node.js，请先安装 Node.js 后重试。
pause
exit /b 1

:install_fail
echo [错误] 依赖安装失败，请手动在后端目录执行 npm i
pause
exit /b 1
