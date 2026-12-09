@echo off
echo ====================================================
echo  EcoScrap AI - Turning E-Waste into Opportunities
echo ====================================================
echo.

echo [1/3] Initializing and Seeding Database...
python backend/seed.py
if %ERRORLEVEL% NEQ 0 (
    echo Error during database seed. Continuing...
)

echo.
echo [2/3] Starting FastAPI Backend on http://localhost:8000 ...
start "EcoScrap AI Backend" cmd /k "python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

echo.
echo [3/3] Starting Vite Frontend on http://localhost:5173 ...
cd frontend
start "EcoScrap AI Frontend" cmd /k "npm.cmd run dev"

echo.
echo ====================================================
echo EcoScrap AI is now launching!
echo Frontend: http://localhost:5173
echo Backend API Docs: http://localhost:8000/docs
echo Demo Logins:
echo   Collector: collector@ecoscrap.ai / Collector@123
echo   Recycler:  recycler@ecoscrap.ai  / Recycler@123
echo   Admin:     admin@ecoscrap.ai     / Admin@123
echo ====================================================
pause
