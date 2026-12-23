@echo off
chcp 65001 > nul
rem ==== 모모의 ABC 산책: Qwen3-TTS 음성 생성 ====
rem  사용법: make_voices.bat                          (없는 음성만 생성)
rem         make_voices.bat --only ko/word/egg       (고른 음성만 다시)
rem         make_voices.bat --match ko/word/         (경로에 글자가 든 것만 다시)
rem         make_voices.bat --audit                  (전부 듣고 검사만)
rem         make_voices.bat --audit --fix --weak     (검사해서 나쁜 것, 애매한 것만 다시)
rem         make_voices.bat --level                  (음성 크기 고르게)
rem         make_voices.bat --manifest               (목록 파일만 다시)
rem         make_voices.bat --force                  (전부 다시. 손으로 만든 en/snd, en/tok/a, en/tok/the 는 제외)
set "PY=D:\sd\ComfyUI_v044\ComfyUI_windows_portable\python_embeded\python.exe"
set "QWEN_TTS_DIR=D:\sd\qwen3-tts"
cd /d "%~dp0"
node export_voice_jobs.js || goto :err
"%PY%" -s make_voices.py %*
goto :eof
:err
echo [오류] node 가 필요합니다.
pause
