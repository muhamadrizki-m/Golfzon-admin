"""Run GolfzonAnalyst locally on port 8002 against the local Golfzon-Services.

Reads the tokens from GolfzonAnalyst/.env and only overrides ANALYST_API_URL,
so the local Analyst reads http://127.0.0.1:8000 instead of production.
"""
import os
import sys
from pathlib import Path

import uvicorn

ANALYST_DIR = Path(r"C:\Users\pc\GolfzonAnalyst")

for line in (ANALYST_DIR / ".env").read_text(encoding="utf-8").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))
os.environ["ANALYST_API_URL"] = "http://127.0.0.1:8000/app/analyst"

os.chdir(ANALYST_DIR)
sys.path.insert(0, str(ANALYST_DIR))
uvicorn.run("analyst_api:app", host="127.0.0.1", port=8002, log_level="info")
