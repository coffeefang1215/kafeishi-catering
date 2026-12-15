@echo off
chcp 65001 >nul
echo ==========================================
echo   咖飞狮 KAFEISHI 餐饮后台管理系统启动中
echo   管理端地址: http://127.0.0.1:3880/admin
echo   默认账号: admin   密码: 123456
echo ==========================================
start "" http://127.0.0.1:3880/admin
cd /d "%~dp0"
node server\index.js
pause
