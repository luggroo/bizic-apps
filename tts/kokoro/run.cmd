@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 18+ required. & exit /b 1)
if not exist ".venv\Scripts\python.exe" (
 py -3.12 -m venv .venv || exit /b 1
)
.venv\Scripts\python.exe -c "import numpy, scipy, onnxruntime, parselmouth, soundfile" 2>nul
if errorlevel 1 (
 .venv\Scripts\python.exe -m pip install --disable-pip-version-check -r requirements.txt || exit /b 1
)
.venv\Scripts\python.exe -X utf8 say.py %*
