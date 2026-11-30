@echo off
chcp 65001 >nul
title 青苹果优选商城 - 大作业
cd /d %~dp0backend
echo [青苹果优选商城] 正在启动后端服务（端口 3206）...
start "greenapple-server-3206" cmd /k node server.js
timeout /t 2 /nobreak >nul
start "" http://localhost:3206
echo 已在浏览器打开 http://localhost:3206
exit
