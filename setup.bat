@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11 or newer and add it to PATH. & exit /b 1)
where npm.cmd >nul 2>nul || (echo Install Node.js 22.12 or newer and add it to PATH. & exit /b 1)
if not exist ".env" copy ".env.example" ".env" >nul
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv || exit /b 1
)
".venv\Scripts\python.exe" -m pip install -r backend\requirements.txt || exit /b 1
call npm.cmd ci --prefix frontend || exit /b 1
call npm.cmd run build --prefix frontend || exit /b 1
".venv\Scripts\python.exe" -m alembic -c backend\alembic.ini upgrade head || exit /b 1
echo Setup complete. Run start.bat to open the dashboard.
