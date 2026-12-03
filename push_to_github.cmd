@echo off
title Push MandiMitra to GitHub
set "SCRIPT_PATH=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$c = [System.IO.File]::ReadAllText($env:SCRIPT_PATH) -split ('#' + '__PS_START__'), 2; Invoke-Expression $c[1]"
echo.
pause
exit /b

#__PS_START__
$ErrorActionPreference = "Stop"

$ProjectDir = Split-Path -Parent $env:SCRIPT_PATH
Set-Location $ProjectDir

$RepoName = "MandiMitra"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  MandiMitra - GitHub Push & Sync" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

function Resolve-Tool {
    param(
        [string]$CommandName,
        [string[]]$CandidatePaths
    )
    $cmd = Get-Command $CommandName -ErrorAction SilentlyContinue
    if ($cmd) { return $true }

    foreach ($p in $CandidatePaths) {
        if (Test-Path $p) {
            $dir = Split-Path -Parent $p
            $env:PATH = "$dir;$env:PATH"
            return $true
        }
    }
    return $false
}

$GitPaths = @(
    "C:\Program Files\Git\cmd\git.exe",
    "C:\Program Files (x86)\Git\cmd\git.exe",
    "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
)

$GhPaths = @(
    "C:\Program Files\GitHub CLI\gh.exe",
    "C:\Program Files (x86)\GitHub CLI\gh.exe",
    "$env:LOCALAPPDATA\Programs\GitHub CLI\gh.exe"
)

# 1. Ensure Git is installed
if (-not (Resolve-Tool "git" $GitPaths)) {
    Write-Host "Git not found. Attempting to install via winget..." -ForegroundColor Yellow
    if (Get-Command "winget" -ErrorAction SilentlyContinue) {
        winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
    }
    if (-not (Resolve-Tool "git" $GitPaths)) {
        Write-Host "Could not find or install Git automatically." -ForegroundColor Red
        Write-Host "Opening Git download page in your browser..." -ForegroundColor Yellow
        Start-Process "https://git-scm.com/download/win"
        return
    }
}

# 2. Ensure GitHub CLI (gh) is installed
if (-not (Resolve-Tool "gh" $GhPaths)) {
    Write-Host "GitHub CLI (gh) not found. Attempting to install via winget..." -ForegroundColor Yellow
    if (Get-Command "winget" -ErrorAction SilentlyContinue) {
        winget install --id GitHub.cli -e --source winget --accept-package-agreements --accept-source-agreements
    }
    if (-not (Resolve-Tool "gh" $GhPaths)) {
        Write-Host "Could not find or install GitHub CLI automatically." -ForegroundColor Red
        Write-Host "Opening GitHub CLI download page in your browser..." -ForegroundColor Yellow
        Start-Process "https://cli.github.com/"
        return
    }
}

# 3. Authenticate with GitHub via browser if not already logged in
$prevErrPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"
gh auth status 2>&1 | Out-Null
$authOk = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $prevErrPref

if (-not $authOk) {
    Write-Host "Opening browser to log in to GitHub..." -ForegroundColor Yellow
    Write-Host "(Follow the prompt to authorize GitHub CLI in your browser)" -ForegroundColor Gray
    gh auth login --web -p https -h github.com
    if ($LASTEXITCODE -ne 0) {
        Write-Host "GitHub login failed or was cancelled." -ForegroundColor Red
        return
    }
}

# Configure git to use gh credentials
gh auth setup-git 2>$null

# Fetch authenticated GitHub user info
$GhUser = (gh api user --jq .login).Trim()
if ([string]::IsNullOrWhiteSpace($GhUser)) {
    Write-Host "Could not retrieve GitHub username." -ForegroundColor Red
    return
}
Write-Host "Logged in as: $GhUser" -ForegroundColor Green

# 4. Initialize Git repository if not already initialized
if (-not (Test-Path ".git")) {
    Write-Host "Initializing local Git repository..." -ForegroundColor Yellow
    git init -b main
}

# Ensure git user.name and user.email are configured locally if missing
$ErrorActionPreference = "Continue"
$gitName = (git config user.name 2>$null)
$gitEmail = (git config user.email 2>$null)
$ErrorActionPreference = $prevErrPref

if ([string]::IsNullOrWhiteSpace($gitName)) {
    git config user.name $GhUser
}
if ([string]::IsNullOrWhiteSpace($gitEmail)) {
    $GhId = (gh api user --jq .id).Trim()
    git config user.email "$GhId+$GhUser@users.noreply.github.com"
}

# Determine current branch
$ErrorActionPreference = "Continue"
$Branch = (git rev-parse --abbrev-ref HEAD 2>$null)
$ErrorActionPreference = $prevErrPref
if ([string]::IsNullOrWhiteSpace($Branch) -or $Branch -eq "HEAD") {
    $Branch = "main"
} else {
    $Branch = $Branch.Trim()
}

# 5. Create GitHub repository if it does not exist, and link 'origin'
$ErrorActionPreference = "Continue"
$OriginUrl = (git remote get-url origin 2>$null)
$hasOrigin = ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($OriginUrl))
$ErrorActionPreference = $prevErrPref

if (-not $hasOrigin) {
    $ErrorActionPreference = "Continue"
    gh repo view "$GhUser/$RepoName" 2>&1 | Out-Null
    $repoExists = ($LASTEXITCODE -eq 0)
    $ErrorActionPreference = $prevErrPref

    if ($repoExists) {
        Write-Host "Linking to existing GitHub repository: $GhUser/$RepoName" -ForegroundColor Yellow
        git remote add origin "https://github.com/$GhUser/$RepoName.git"
    } else {
        Write-Host "Creating new GitHub repository: $GhUser/$RepoName" -ForegroundColor Yellow
        gh repo create "$RepoName" --public --source=. --remote=origin
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Failed to create repository on GitHub." -ForegroundColor Red
            return
        }
    }
}

# 6. Stage and commit only changed files (respecting .gitignore)
Write-Host ""
Write-Host "Checking for changes..." -ForegroundColor Cyan
git add -A

$Changes = git status --porcelain
$ErrorActionPreference = "Continue"
git rev-parse --verify HEAD 2>&1 | Out-Null
$hasHead = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $prevErrPref

if ($Changes) {
    Write-Host "Changes to be committed:" -ForegroundColor Yellow
    git status -s
    Write-Host ""
    $Msg = Read-Host "Enter commit message (or press Enter for default)"
    if ([string]::IsNullOrWhiteSpace($Msg)) {
        $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
        if (-not $hasHead) {
            $Msg = "Initial commit - $RepoName ($Timestamp)"
        } else {
            $Msg = "Update $RepoName ($Timestamp)"
        }
    }
    git commit -m $Msg
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Commit failed." -ForegroundColor Red
        return
    }
} else {
    Write-Host "No new local changes to commit." -ForegroundColor Gray
}

# 7. Push changes incrementally to GitHub
$ErrorActionPreference = "Continue"
git rev-parse --verify HEAD 2>&1 | Out-Null
$hasHeadNow = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = $prevErrPref

if ($hasHeadNow) {
    Write-Host ""
    Write-Host "Pushing changes to GitHub ($GhUser/$RepoName)..." -ForegroundColor Cyan
    git push -u origin $Branch
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "Success! Repository is up to date:" -ForegroundColor Green
        Write-Host "https://github.com/$GhUser/$RepoName" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "Push failed. If the remote has newer commits, run 'git pull --rebase' and try again." -ForegroundColor Red
    }
}
