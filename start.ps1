# Start SDLC Agent (frontend + backend)
Write-Host "Starting SDLC Agent..." -ForegroundColor Cyan

# Start FastAPI backend in background
$backend = Start-Process powershell -ArgumentList "-NoExit", "-Command", "python -m uvicorn backend.main:app --reload --port 3001" -PassThru

Write-Host "Backend starting on http://localhost:3001" -ForegroundColor Green

# Small delay so backend can bind
Start-Sleep -Seconds 2

# Start Vite frontend
Write-Host "Frontend starting on http://localhost:5173" -ForegroundColor Green
npm run dev
