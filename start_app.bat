@echo off
setlocal
set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend"
set "FRONTEND_DIR=%ROOT_DIR%frontend"

echo.
echo ==============================================================
echo   Student Learning Progress - Repeated Measures ANOVA App
echo ==============================================================

python -c "import fastapi, uvicorn, pandas, numpy, scipy, multipart" >nul 2>&1
if errorlevel 1 (
    echo [0/3] Installing Python backend dependencies...
    python -m pip install -r "%BACKEND_DIR%\requirements.txt"
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies. Make sure Python 3.10+ is installed.
        pause
        exit /b 1
    )
)

rem Serve the bundled dashboard and API together on an available port.
if exist "%FRONTEND_DIR%\out\index.html" (
    call "%ROOT_DIR%Start-Dashboard.cmd"
    exit /b
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [1/3] Installing frontend dependencies...
    pushd "%FRONTEND_DIR%"
    call npm ci
    popd
)

if not exist "%FRONTEND_DIR%\.next\BUILD_ID" (
    echo [2/3] Building Next.js production bundle...
    pushd "%FRONTEND_DIR%"
    call npm run build
    popd
)

echo [3/3] Launching FastAPI Backend ^(:8000^) and Next.js Frontend ^(:3000^)...
start "RM-ANOVA Backend (:8000)" /D "%BACKEND_DIR%" cmd /k python -m uvicorn main:app --host 127.0.0.1 --port 8000
start "RM-ANOVA Frontend (:3000)" /D "%FRONTEND_DIR%" cmd /k npm run start -- -p 3000

echo.
echo Waiting 3 seconds, then opening http://localhost:3000 ...
timeout /t 3 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo Servers launched:
echo   Dashboard UI : http://localhost:3000
echo   Swagger Docs : http://localhost:8000/docs
echo   API Health   : http://localhost:8000/api/health
echo.
echo Close the two server windows when finished.
pause
endlocal
