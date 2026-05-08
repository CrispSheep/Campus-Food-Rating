@echo off
echo === 校园食堂评分系统启动脚本 ===
echo.

echo 启动后端服务...
cd backend
start "Backend" cmd /c "npm run dev"
cd ..

timeout /t 3 /nobreak >nul

echo 启动前端服务...
cd frontend
start "Frontend" cmd /c "npm run dev"
cd ..

echo.
echo === 服务已启动 ===
echo 后端: http://localhost:3001
echo 前端: http://localhost:3000
echo.
echo 管理员登录:
echo   用户名: admin
echo   密码: admin123
echo.
echo 关闭此窗口不会停止服务，请手动关闭 Backend 和 Frontend 窗口
pause
