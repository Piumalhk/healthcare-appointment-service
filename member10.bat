@echo off
setlocal EnableExtensions DisableDelayedExpansion
title GitSim member10 - Frontend scaffold, routing and shared types
rem ==========================================================================
rem  GitHub collaboration workflow simulation - member10
rem  Feature area : Frontend scaffold, routing and shared types
rem  Branch       : frontend-setup
rem
rem  HOW TO USE: copy this file into the extracted
rem  "healthcare-appointment-service" folder (next to README.md) and
rem  double-click it. No Git commands need to be typed.
rem
rem  The script replays EXISTING project files as staged commits on its own
rem  feature branch, pushes the branch, then merges it into main. The history
rem  it creates is a SIMULATION, not the original development history.
rem  It never force-pushes, never rewrites remote history and never deletes
rem  remote branches. It works in its own clone (%LOCALAPPDATA%\GitSim\member10)
rem  and does not change the extracted project files.
rem ==========================================================================

rem ----------------------------- CONFIGURATION ------------------------------
rem Shared GitHub repository (HTTPS). Authentication is handled by Git
rem Credential Manager: a GitHub sign-in window opens on first use.
set "REPO_URL=https://github.com/Piumalhk/healthcare-appointment-service.git"

rem Author identity written into the commits:
rem   ACCOUNT    = your own Git name and email (recommended; use the email of
rem                your GitHub account so the commits link to your profile)
rem   SIMULATION = a clearly labelled test identity, "member10 (simulation identity)"
set "IDENTITY_MODE=ACCOUNT"

rem Optional. Leave empty to use "git config --global user.name / user.email";
rem if those are not set either, the script asks for them.
set "GIT_USER_NAME="
set "GIT_USER_EMAIL="
rem --------------------------------------------------------------------------

rem Overrides for automated testing (normally not set)
if defined GITSIM_REPO_URL set "REPO_URL=%GITSIM_REPO_URL%"
if defined GITSIM_IDENTITY_MODE set "IDENTITY_MODE=%GITSIM_IDENTITY_MODE%"
if defined GITSIM_USER_NAME set "GIT_USER_NAME=%GITSIM_USER_NAME%"
if defined GITSIM_USER_EMAIL set "GIT_USER_EMAIL=%GITSIM_USER_EMAIL%"

set "MEMBER=member10"
set "AREA=Frontend scaffold, routing and shared types"
set "BRANCH=frontend-setup"
set "SIM_NOTE=Simulation: staged replay of existing project files for a Git workflow exercise; not the original development history."
set "EXIT_CODE=1"
set "PROJECT="

echo.
echo ==========================================================================
echo  GitSim %MEMBER% - %AREA%
echo  Feature branch: %BRANCH%
echo ==========================================================================

rem ---------------------------------------------------------------- step 1
echo.
echo [1/11] Locating the project directory
set "PROJECT=%~dp0"
if "%PROJECT:~-1%"=="\" set "PROJECT=%PROJECT:~0,-1%"
if not exist "%PROJECT%\backend\src\server.js" if exist "%PROJECT%\healthcare-appointment-service\backend\src\server.js" set "PROJECT=%PROJECT%\healthcare-appointment-service"
if not exist "%PROJECT%\backend\src\server.js" goto :err_project
if not exist "%PROJECT%\.gitsim\README.md" goto :err_project
set "GS_MISSING=0"
call :need "frontend\package.json"
call :need "frontend\package-lock.json"
call :need "frontend\tsconfig.json"
call :need "frontend\vite.config.ts"
call :need "frontend\index.html"
call :need "frontend\src\main.tsx"
call :need "frontend\src\types.ts"
call :need "frontend\src\App.tsx"
if not "%GS_MISSING%"=="0" goto :err_project_files
echo        Project: "%PROJECT%"

rem ---------------------------------------------------------------- step 2
echo.
echo [2/11] Checking the Git installation
where git >nul 2>nul || goto :err_nogit
for /f "tokens=*" %%v in ('git --version') do echo        %%v

rem ---------------------------------------------------------------- step 3
echo.
echo [3/11] Configuring the commit author identity
if /i "%IDENTITY_MODE%"=="SIMULATION" goto :identity_sim
if /i not "%IDENTITY_MODE%"=="ACCOUNT" goto :err_identity_mode
if not defined GIT_USER_NAME for /f "delims=" %%n in ('git config --global --get user.name 2^>nul') do set "GIT_USER_NAME=%%n"
if not defined GIT_USER_EMAIL for /f "delims=" %%e in ('git config --global --get user.email 2^>nul') do set "GIT_USER_EMAIL=%%e"
if not defined GIT_USER_NAME set /p "GIT_USER_NAME=       Your name for Git commits: "
if not defined GIT_USER_EMAIL set /p "GIT_USER_EMAIL=       E-mail of your GitHub account: "
if not defined GIT_USER_NAME goto :err_identity
if not defined GIT_USER_EMAIL goto :err_identity
set "IDENTITY_LABEL=participant's own Git account identity"
goto :identity_done
:identity_sim
set "GIT_USER_NAME=%MEMBER% (simulation identity)"
set "GIT_USER_EMAIL=%MEMBER%@simulation.invalid"
set "IDENTITY_LABEL=labelled simulation identity, not a real author"
:identity_done
echo        Author: "%GIT_USER_NAME% <%GIT_USER_EMAIL%>"
echo        Mode  : %IDENTITY_LABEL%

rem ---------------------------------------------------------------- step 4
echo.
echo [4/11] Connecting to the remote repository
echo        "%REPO_URL%"
git ls-remote --heads "%REPO_URL%" >nul || goto :err_remote

rem ---------------------------------------------------------------- step 5
echo.
echo [5/11] Preparing a fresh workspace clone
rem A short path outside the project avoids the Windows 260-character path limit
set "WSROOT=%LOCALAPPDATA%\GitSim"
if not defined LOCALAPPDATA set "WSROOT=%TEMP%\GitSim"
if defined GITSIM_WORKSPACE_ROOT set "WSROOT=%GITSIM_WORKSPACE_ROOT%"
set "WORK=%WSROOT%\%MEMBER%"
if not exist "%WSROOT%\" mkdir "%WSROOT%"
if not exist "%WSROOT%\" goto :err_workspace
rem A workspace left by an earlier run of this script is only a disposable clone
if exist "%WORK%\" if exist "%WSROOT%\%MEMBER%.owner" rmdir /s /q "%WORK%"
if exist "%WORK%\" goto :err_workspace_busy
>"%WSROOT%\%MEMBER%.owner" echo Workspace clone created by %MEMBER%.bat - safe to delete after the run.
rem Line-ending conversion must be off BEFORE checkout. Git for Windows usually
rem has core.autocrlf=true globally; switching it off after the clone makes
rem already-committed files look modified.
git -c core.longpaths=true -c core.autocrlf=false -c core.safecrlf=false -c core.eol=lf clone --quiet -c core.longpaths=true -c core.autocrlf=false -c core.safecrlf=false -c core.eol=lf "%REPO_URL%" "%WORK%" || goto :err_clone
cd /d "%WORK%" || goto :err_workspace
git config core.autocrlf false || goto :fail_git
git config core.safecrlf false || goto :fail_git
git config user.name "%GIT_USER_NAME%" || goto :fail_git
git config user.email "%GIT_USER_EMAIL%" || goto :fail_git
echo        Workspace: "%WORK%"

rem ---------------------------------------------------------------- step 6
echo.
echo [6/11] Inspecting the shared repository state
git rev-parse --verify --quiet refs/remotes/origin/main >nul && goto :have_main
set "GS_REMOTE_BRANCHES=0"
for /f %%c in ('git branch -r ^| find /c /v ""') do set "GS_REMOTE_BRANCHES=%%c"
if not "%GS_REMOTE_BRANCHES%"=="0" goto :err_no_main
call :bootstrap_main || goto :fail
:have_main
git rev-parse --verify --quiet "refs/remotes/origin/%BRANCH%" >nul && goto :branch_exists
echo        main is present; %BRANCH% does not exist yet.

rem ---------------------------------------------------------------- step 7
echo.
echo [7/11] Creating %BRANCH% from origin/main
git checkout -q -b "%BRANCH%" refs/remotes/origin/main || goto :fail_git
rem None of this area's files may exist on main yet - otherwise someone else's
rem work would be overwritten, so stop before committing anything.
set "GS_PRESENT=0"
call :not_on_main "frontend/package.json"
call :not_on_main "frontend/package-lock.json"
call :not_on_main "frontend/tsconfig.json"
call :not_on_main "frontend/vite.config.ts"
call :not_on_main "frontend/index.html"
call :not_on_main "frontend/src/main.tsx"
call :not_on_main "frontend/src/types.ts"
call :not_on_main "frontend/src/App.tsx"
call :not_on_main ".gitsim/%MEMBER%.md"
if not "%GS_PRESENT%"=="0" goto :err_present

rem ---------------------------------------------------------------- step 8
echo.
echo [8/11] Replaying the feature-area commit sequence (6 commits)
echo        Commits are spaced out at random over up to 15 minutes.
echo        Keep this window open until it says SUCCESS.
echo   (1/6) Add session note for the frontend setup
call :write_record || goto :err_copy
git add -- ".gitsim/%MEMBER%.md" || goto :fail_git
call :commit "Add session note for the frontend setup" || goto :fail

call :human_pause
echo   (2/6) Set up the frontend with React, Vite and TypeScript
call :put_full "frontend\package.json" || goto :err_copy
call :put_full "frontend\package-lock.json" || goto :err_copy
git add -- "frontend/package.json" "frontend/package-lock.json" || goto :fail_git
call :commit "Set up the frontend with React, Vite and TypeScript" || goto :fail

call :human_pause
echo   (3/6) Configure TypeScript and proxy /api and /soap in Vite
call :put_full "frontend\tsconfig.json" || goto :err_copy
call :put_full "frontend\vite.config.ts" || goto :err_copy
git add -- "frontend/tsconfig.json" "frontend/vite.config.ts" || goto :fail_git
call :commit "Configure TypeScript and proxy /api and /soap in Vite" || goto :fail

call :human_pause
echo   (4/6) Add index.html and the React entry point
call :put_full "frontend\index.html" || goto :err_copy
call :put_full "frontend\src\main.tsx" || goto :err_copy
git add -- "frontend/index.html" "frontend/src/main.tsx" || goto :fail_git
call :commit "Add index.html and the React entry point" || goto :fail

call :human_pause
echo   (5/6) Add shared types
call :put_full "frontend\src\types.ts" || goto :err_copy
git add -- "frontend/src/types.ts" || goto :fail_git
call :commit "Add shared types" || goto :fail

call :human_pause
echo   (6/6) Add the app layout with protected routes
call :put_full "frontend\src\App.tsx" || goto :err_copy
git add -- "frontend/src/App.tsx" || goto :fail_git
call :commit "Add the app layout with protected routes" || goto :fail

rem Every file of the area must now match the extracted project byte for byte
call :verify_same "frontend\package.json" || goto :err_mismatch
call :verify_same "frontend\package-lock.json" || goto :err_mismatch
call :verify_same "frontend\tsconfig.json" || goto :err_mismatch
call :verify_same "frontend\vite.config.ts" || goto :err_mismatch
call :verify_same "frontend\index.html" || goto :err_mismatch
call :verify_same "frontend\src\main.tsx" || goto :err_mismatch
call :verify_same "frontend\src\types.ts" || goto :err_mismatch
call :verify_same "frontend\src\App.tsx" || goto :err_mismatch
git status --porcelain >"%WSROOT%\%MEMBER%-status.txt" || goto :fail_git
for %%s in ("%WSROOT%\%MEMBER%-status.txt") do if not "%%~zs"=="0" goto :err_dirty
echo        All files of the feature area committed and identical to the project.

rem ---------------------------------------------------------------- step 9
echo.
echo [9/11] Pushing %BRANCH%
git push -u origin "%BRANCH%" || goto :err_push_feature

rem --------------------------------------------------------------- step 10
:merge_phase
echo.
echo [10/11] Fetching the latest main and merging %BRANCH% into it
git fetch --quiet origin || goto :err_fetch
git checkout -q main || goto :fail_git
git merge --ff-only --quiet refs/remotes/origin/main || goto :err_main_diverged
git merge --no-ff --no-edit -m "Merge branch '%BRANCH%'" -m "%SIM_NOTE%" -m "Simulation-Member: %MEMBER%" "%BRANCH%" || goto :err_conflict

rem --------------------------------------------------------------- step 11
echo.
echo [11/11] Pushing the updated main branch
set "GS_ATTEMPT=0"
:push_main
set /a GS_ATTEMPT+=1
git push origin main && goto :pushed_main
git fetch --quiet origin || goto :err_fetch
rem If the remote main did not move, the rejection was not caused by another participant
git merge-base --is-ancestor refs/remotes/origin/main main && goto :err_push_main
if %GS_ATTEMPT% GEQ 21 goto :err_push_main
echo        Another participant updated main meanwhile - synchronising, retry %GS_ATTEMPT% of 20
rem Random 2-5 second pause so simultaneous participants do not collide again
set /a GS_WAIT=%RANDOM% %% 4 + 3
ping -n %GS_WAIT% 127.0.0.1 >nul
git merge --no-edit -m "Merge remote-tracking branch 'origin/main'" -m "%SIM_NOTE%" -m "Simulation-Member: %MEMBER%" refs/remotes/origin/main || goto :err_conflict
goto :push_main

:pushed_main
git fetch --quiet origin || goto :err_fetch
git merge-base --is-ancestor "%BRANCH%" refs/remotes/origin/main || goto :err_verify
echo.
echo ==========================================================================
echo  SUCCESS: %BRANCH% was pushed and merged into main.
echo ==========================================================================
echo  Commits on the feature branch:
git --no-pager log --oneline --no-decorate -n 6 "%BRANCH%"
echo  Latest main:
git --no-pager log --oneline --no-decorate -n 1 refs/remotes/origin/main
set "EXIT_CODE=0"
goto :end

rem ==========================================================================
rem  Resume / already-done handling
rem ==========================================================================
:branch_exists
git merge-base --is-ancestor "refs/remotes/origin/%BRANCH%" refs/remotes/origin/main && goto :already_done
echo        %BRANCH% already exists on the remote but is not merged yet.
echo        Resuming at the merge step - no new commits are created.
git checkout -q -b "%BRANCH%" "refs/remotes/origin/%BRANCH%" || goto :fail_git
goto :merge_phase

:already_done
echo.
echo ==========================================================================
echo  %BRANCH% is already pushed and merged into main.
echo  Nothing to do - the repository was not changed.
echo ==========================================================================
set "EXIT_CODE=0"
goto :end

rem ==========================================================================
rem  Subroutines
rem ==========================================================================
:bootstrap_main
rem First participant ever: create main with one deterministic commit, so that
rem two participants starting at the same moment produce the identical commit.
echo        The remote has no main branch yet - creating the shared main branch.
git symbolic-ref HEAD refs/heads/main || exit /b 1
if not exist ".gitsim\" mkdir ".gitsim"
copy /y /b "%PROJECT%\.gitsim\README.md" ".gitsim\README.md" >nul || exit /b 1
git add -- ".gitsim/README.md" || exit /b 1
setlocal
set "GIT_AUTHOR_NAME=GitSim bootstrap (simulation identity)"
set "GIT_AUTHOR_EMAIL=bootstrap@simulation.invalid"
set "GIT_AUTHOR_DATE=2026-01-01T00:00:00+0000"
set "GIT_COMMITTER_NAME=GitSim bootstrap (simulation identity)"
set "GIT_COMMITTER_EMAIL=bootstrap@simulation.invalid"
set "GIT_COMMITTER_DATE=2026-01-01T00:00:00+0000"
git commit -q -m "Initial commit" -m "%SIM_NOTE%"
set "GS_RC=%ERRORLEVEL%"
endlocal & set "GS_RC=%GS_RC%"
if not "%GS_RC%"=="0" exit /b 1
git push -u origin main && exit /b 0
git fetch --quiet origin || exit /b 1
git rev-parse --verify --quiet refs/remotes/origin/main >nul || exit /b 1
git merge-base --is-ancestor main refs/remotes/origin/main && exit /b 0
echo   Another participant created main at the same moment. Run this file again.
exit /b 1

:human_pause
rem Real random wait of 50-170 seconds before a commit, drawn afresh every time,
rem so the six commits span about 4-14 minutes with no fixed rhythm.
if defined GITSIM_NO_DELAY exit /b 0
set /a GS_GAP=%RANDOM% %% 121 + 50
set /a GS_MIN=GS_GAP / 60
set /a GS_SEC=GS_GAP %% 60
echo          ... next commit in %GS_MIN% min %GS_SEC% s
set /a GS_PINGS=GS_GAP + 1
ping -n %GS_PINGS% 127.0.0.1 >nul
exit /b 0

:need
if exist "%PROJECT%\%~1" exit /b 0
echo   missing: %~1
set "GS_MISSING=1"
exit /b 0

:not_on_main
git cat-file -e "HEAD:%~1" 2>nul || exit /b 0
echo   already on main: %~1
set "GS_PRESENT=1"
exit /b 0

:put_full
for %%D in ("%WORK%\%~1") do if not exist "%%~dpD" mkdir "%%~dpD"
copy /y /b "%PROJECT%\%~1" "%WORK%\%~1" >nul || exit /b 1
exit /b 0

:put_lines
rem Writes only the first N lines of a project file (staged partial version)
set "GS_SRC=%PROJECT%\%~1"
set "GS_DST=%WORK%\%~1"
set "GS_LINES=%~2"
for %%D in ("%GS_DST%") do if not exist "%%~dpD" mkdir "%%~dpD"
powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$b=[IO.File]::ReadAllBytes($env:GS_SRC);$n=[int]$env:GS_LINES;$c=0;$i=0;while($i -lt $b.Length){if($b[$i] -eq 10){$c++;if($c -eq $n){break}};$i++};if($c -lt $n){exit 3};$o=New-Object byte[] ($i+1);[Array]::Copy($b,$o,$i+1);[IO.File]::WriteAllBytes($env:GS_DST,$o);exit 0"
if errorlevel 1 exit /b 1
exit /b 0

:commit
git diff --cached --quiet
if not errorlevel 1 goto :commit_empty
git commit -q -m "%~1" -m "%SIM_NOTE%" -m "Simulation-Member: %MEMBER%" || exit /b 1
git --no-pager log -1 --oneline --no-decorate
exit /b 0
:commit_empty
echo   ERROR: nothing new to commit - these files are already on main.
exit /b 1

:write_record
if not exist ".gitsim\" mkdir ".gitsim"
set "GS_REC=.gitsim\%MEMBER%.md"
>"%GS_REC%" echo # Simulation record: %MEMBER%
>>"%GS_REC%" echo.
>>"%GS_REC%" echo - Feature area: %AREA%
>>"%GS_REC%" echo - Feature branch: %BRANCH%
>>"%GS_REC%" echo - Commits on the branch: 6 (this record, then the staged feature commits)
>>"%GS_REC%" echo - Author identity: %IDENTITY_LABEL%
>>"%GS_REC%" echo - Recorded: %DATE% %TIME%
>>"%GS_REC%" echo - Files replayed from the completed project:
>>"%GS_REC%" echo   - frontend/package.json
>>"%GS_REC%" echo   - frontend/package-lock.json
>>"%GS_REC%" echo   - frontend/tsconfig.json
>>"%GS_REC%" echo   - frontend/vite.config.ts
>>"%GS_REC%" echo   - frontend/index.html
>>"%GS_REC%" echo   - frontend/src/main.tsx
>>"%GS_REC%" echo   - frontend/src/types.ts
>>"%GS_REC%" echo   - frontend/src/App.tsx
>>"%GS_REC%" echo.
>>"%GS_REC%" echo These commits belong to a Git/GitHub collaboration workflow simulation.
>>"%GS_REC%" echo They replay files of the already-completed MediBook project in stages and
>>"%GS_REC%" echo do not represent the original development history of those files.
exit /b 0

:verify_same
fc /b "%PROJECT%\%~1" "%WORK%\%~1" >nul 2>nul || exit /b 1
exit /b 0

rem ==========================================================================
rem  Errors: every path stops safely without touching the remote main branch
rem ==========================================================================
:err_project
echo.
echo   ERROR: the project files were not found next to this BAT file.
echo   Copy %MEMBER%.bat into the extracted "healthcare-appointment-service"
echo   folder - the one that contains README.md, backend and frontend.
goto :fail
:err_project_files
echo.
echo   ERROR: files of this feature area are missing (listed above).
echo   Extract the project ZIP again into an empty folder.
goto :fail
:err_nogit
echo.
echo   ERROR: Git is not installed or not on PATH.
echo   Install Git for Windows from https://git-scm.com/download/win
echo   using the default options, then run this file again.
goto :fail
:err_identity_mode
echo.
echo   ERROR: IDENTITY_MODE must be ACCOUNT or SIMULATION.
goto :fail
:err_identity
echo.
echo   ERROR: a Git user name and e-mail are required.
echo   Set GIT_USER_NAME and GIT_USER_EMAIL at the top of this file, or run once:
echo     git config --global user.name  "Your Name"
echo     git config --global user.email "you@example.com"
goto :fail
:err_remote
echo.
echo   ERROR: cannot reach or authenticate to the repository.
echo   - Check REPO_URL at the top of this file and your internet connection.
echo   - Complete the GitHub sign-in window when it appears.
echo   - Make sure your GitHub account has write access to the repository.
goto :fail
:err_workspace
echo.
echo   ERROR: cannot create the workspace folder "%WSROOT%".
goto :fail
:err_workspace_busy
echo.
echo   ERROR: "%WORK%" exists but was not created by this script.
echo   Move or delete that folder, then run this file again.
goto :fail
:err_clone
echo.
echo   ERROR: cloning the repository failed (see the Git message above).
goto :fail
:err_no_main
echo.
echo   ERROR: unexpected repository state - the remote has branches but no main.
echo   Ask the organiser to create main first. Nothing was pushed.
goto :fail
:err_present
echo.
echo   ERROR: unexpected repository state - files of this feature area are
echo   already on main (listed above), changed by someone else. Replaying them
echo   would overwrite that work, so nothing was committed or pushed.
echo   Ask the organiser to check main.
goto :fail
:err_copy
echo.
echo   ERROR: could not stage a project file into the workspace.
goto :fail
:err_mismatch
echo.
echo   ERROR: a committed file differs from the extracted project.
echo   Nothing was pushed. Re-extract the project ZIP and run again.
goto :fail
:err_dirty
echo.
echo   ERROR: unexpected uncommitted changes in the workspace:
type "%WSROOT%\%MEMBER%-status.txt"
echo   Nothing was pushed.
goto :fail
:err_push_feature
echo.
echo   ERROR: pushing %BRANCH% failed (see the Git message above).
echo   Nothing was merged. Run this file again once the problem is fixed.
goto :fail
:err_fetch
echo.
echo   ERROR: fetching from the remote failed.
goto :fail
:err_main_diverged
echo.
echo   ERROR: unexpected repository state - local main cannot fast-forward
echo   to origin/main. Nothing was merged or pushed to main.
goto :fail
:err_conflict
echo.
echo   MERGE CONFLICT detected in:
git diff --name-only --diff-filter=U
git merge --abort
echo   The merge was aborted; the remote main branch was NOT changed.
echo   %BRANCH% is pushed and can be merged by the organiser on GitHub.
goto :fail
:err_push_main
echo.
echo   ERROR: pushing main was rejected (see the Git message above).
echo   Possible causes: branch protection on main, missing write access,
echo   or many participants pushing at the same moment. Run this file again:
echo   it resumes at the merge step without creating new commits.
goto :fail
:err_verify
echo.
echo   ERROR: main was pushed but %BRANCH% is not part of origin/main.
goto :fail
:fail_git
echo.
echo   ERROR: a Git command failed (see the message above).
goto :fail

:fail
echo.
echo ==========================================================================
echo  STOPPED: %MEMBER% did not finish. Nothing was force-pushed and the remote
echo  history was not rewritten. Fix the problem above and run this file again.
echo ==========================================================================
set "EXIT_CODE=1"
goto :end

:end
if defined PROJECT cd /d "%PROJECT%" 2>nul
if not defined GITSIM_NOPAUSE pause
exit /b %EXIT_CODE%
