@echo off
chcp 65001 >nul
title 青苹果短剧 - 大作业
cd /d %~dp0backend
echo [青苹果短剧] 正在启动后端服务（端口 8206）...
start "greenapple-server-8206" cmd /k node server.js
timeout /t 2 /nobreak >nul
start "" http://localhost:8206
echo 已在浏览器打开 http://localhost:8206
exit
