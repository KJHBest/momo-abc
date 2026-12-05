@echo off
chcp 65001 > nul
rem ==== 모모의 ABC 산책: Qwen3-TTS 음성 생성 ====
rem  사용법: make_voices.bat            (없는 음성만 생성)
rem         make_voices.bat --force    (전부 다시)
rem         make_voices.bat --match en/snd/   (일부만 다시)
set "PY=D:\sd\ComfyUI_v044\ComfyUI_windows_portable\python_embeded\python.exe"
set "QWEN_TTS_DIR=D:\sd\qwen3-tts"
cd /d "%~dp0"
node export_voice_jobs.js || goto :err
"%PY%" -s make_voices.py %*
goto :eof
:err
echo [오류] node 가 필요합니다.
pause
