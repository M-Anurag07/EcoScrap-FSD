Write-Host "====================================================" -ForegroundColor Green
Write-Host " EcoScrap AI - Turning E-Waste into Opportunities" -ForegroundColor Green
Write-Host "====================================================" -ForegroundColor Green

Write-Host "`n[1/3] Initializing and Seeding Database..." -ForegroundColor Cyan
python backend/seed.py

Write-Host "`n[2/3] Starting FastAPI Backend on http://localhost:8000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

Write-Host "`n[3/3] Starting Vite Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm.cmd run dev"

Write-Host "`n====================================================" -ForegroundColor Yellow
Write-Host "EcoScrap AI is running!" -ForegroundColor Yellow
Write-Host "Frontend:        http://localhost:5173" -ForegroundColor White
Write-Host "Backend API:     http://localhost:8000/docs" -ForegroundColor White
Write-Host "`nDemo Accounts (One-Click buttons also available in UI):" -ForegroundColor White
Write-Host "  Collector: collector@ecoscrap.ai / Collector@123" -ForegroundColor Gray
Write-Host "  Recycler:  recycler@ecoscrap.ai  / Recycler@123" -ForegroundColor Gray
Write-Host "  Admin:     admin@ecoscrap.ai     / Admin@123" -ForegroundColor Gray
Write-Host "====================================================" -ForegroundColor Yellow
