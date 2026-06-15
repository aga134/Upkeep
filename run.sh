#!/usr/bin/env bash
# Локальный запуск Upkeep (Linux / macOS)
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d .venv ]; then
  python3 -m venv .venv
fi
./.venv/bin/python -m pip install -q -r requirements.txt
./.venv/bin/python -m uvicorn app.main:app --reload --port 8000
