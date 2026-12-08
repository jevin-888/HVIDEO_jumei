@echo off
setlocal
rem Fixed target: task-created screenshots, tests and temporary compiler output only.
rem Never accepts a path argument and never deletes the project or release archives.
set "DOC13_TEMP=C:\Users\T14S\.codex\tmp\jumei-doc13-20260923"
if not exist "%DOC13_TEMP%\" (
    echo Temporary directory is already absent.
    pause
    exit /b 0
)
echo This will delete ONLY:
echo %DOC13_TEMP%
echo Project source and release archives will not be deleted.
choice /c YN /n /m "Delete this temporary directory? [Y/N] "
if errorlevel 2 exit /b 0
rd /s /q "%DOC13_TEMP%"
if exist "%DOC13_TEMP%\" (
    echo Cleanup incomplete. Close programs using this folder and try again.
    pause
    exit /b 1
)
echo Cleanup completed.
pause
exit /b 0
