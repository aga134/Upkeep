# Локальный запуск Upkeep (Windows / PowerShell)
# Создаёт venv, ставит зависимости и поднимает сервер на http://127.0.0.1:8000

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

if (-not (Test-Path ".venv")) {
    python -m venv .venv
}
.\.venv\Scripts\python.exe -m pip install -q -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
