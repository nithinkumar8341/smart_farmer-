@echo off
echo.
echo ============================================
echo   Smart Farmer Marketplace v2.0
echo ============================================
echo.

:: Kill any existing node processes on ports 3000/5000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5000 " 2^>nul') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " 2^>nul') do taskkill /PID %%a /F >nul 2>&1

echo [1/2] Starting Backend on http://localhost:5000 ...
start "SmartFarmer Backend" cmd /k "cd /d %~dp0backend && node src/index.js"

timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend on http://localhost:3000 ...
start "SmartFarmer Frontend" cmd /k "cd /d %~dp0frontend && node_modules\.bin\next dev"

echo.
echo ✓ Both servers started!
echo.
echo   Frontend  -^>  http://localhost:3000
echo   Backend   -^>  http://localhost:5000/api/health
echo.
echo === TEST ACCOUNTS ===
echo   Admin:   phone +919999999999  (role: ADMIN)
echo   Farmer:  phone +919876543210  (role: FARMER, verified)
echo   Buyer:   phone +919123456789  (role: BUYER)
echo   OTP shown in browser in dev mode
echo =====================
echo.
echo Opening browser in 5 seconds...
timeout /t 5 /nobreak >nul
start http://localhost:3000
