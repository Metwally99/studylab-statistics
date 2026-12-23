@echo off
cd /d "%~dp0"
set "ANOVA_STATIC_UI_DIR=%CD%\frontend\out"
if not exist "frontend\out\index.html" (
  echo The static dashboard is missing. Run start_app.bat for development.
  pause
  exit /b 1
)
python backend\portable_entry.py
if errorlevel 1 pause
