$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$python = Join-Path $backend '.venv/Scripts/python.exe'
$vite = Join-Path $frontend 'node_modules/vite/bin/vite.js'

function Get-LocalPage([string] $Url) {
    try {
        $request = [System.Net.HttpWebRequest]::Create($Url)
        $request.Proxy = $null
        $request.Timeout = 2000
        $response = $request.GetResponse()
        try {
            $reader = New-Object System.IO.StreamReader($response.GetResponseStream())
            try { return $reader.ReadToEnd() } finally { $reader.Dispose() }
        } finally { $response.Dispose() }
    } catch { return $null }
}

function Test-Backend {
    $page = Get-LocalPage 'http://127.0.0.1:8000/health'
    if (-not $page) { return $false }
    try {
        $health = $page | ConvertFrom-Json
        return ($health.status -eq 'ok' -and $health.service -eq 'PlacementAI')
    } catch { return $false }
}

function Test-Frontend {
    $page = Get-LocalPage 'http://localhost:5173/'
    if ($null -eq $page -or $page -notmatch '<title>PlacementAI') { return $false }
    $proxy = Get-LocalPage 'http://localhost:5173/health'
    if (-not $proxy) { return $false }
    try {
        $health = $proxy | ConvertFrom-Json
        return ($health.status -eq 'ok' -and $health.service -eq 'PlacementAI')
    } catch { return $false }
}

$backendProcess = $null
$frontendProcess = $null
try {
    if (Test-Backend) {
        Write-Host 'Using the backend already running on port 8000.'
    } else {
        if (-not (Test-Path $python)) { throw 'Install the backend virtual environment as described in README.md.' }
        $backendProcess = Start-Process -FilePath $python -ArgumentList '-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000' -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $backend 'startup-output.log') -RedirectStandardError (Join-Path $backend 'startup-error.log')
        $ready = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Milliseconds 500
            if ($backendProcess.HasExited) { break }
            if (Test-Backend) { $ready = $true; break }
        }
        if (-not $ready) { throw 'Backend did not start. See backend/startup-error.log. Port 8000 may be in use.' }
    }
    $readyPage = Get-LocalPage 'http://127.0.0.1:8000/ready'
    if (-not $readyPage) {
        Write-Warning 'The API is running but its database is unavailable. Account and catalog features may fail. Check the database service and deployment configuration.'
    }
    if (Test-Frontend) {
        Write-Host 'Using the PlacementAI frontend already running on port 5173.'
    } else {
        $existingPage = Get-LocalPage 'http://localhost:5173/'
        if ($existingPage) {
            throw 'Port 5173 is already serving a page, but its API proxy did not pass the PlacementAI health check. Stop the old frontend with Ctrl+C in its terminal, then run this launcher again.'
        }
        if (-not (Test-Path $vite)) { throw 'Run npm install in frontend first.' }
        $node = (Get-Command node.exe -ErrorAction Stop).Source
        $frontendProcess = Start-Process -FilePath $node -ArgumentList 'node_modules/vite/bin/vite.js','--port','5173','--strictPort' -WorkingDirectory $frontend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $frontend 'startup-output.log') -RedirectStandardError (Join-Path $frontend 'startup-error.log')
        $ready = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Milliseconds 500
            if ($frontendProcess.HasExited) { break }
            if (Test-Frontend) { $ready = $true; break }
        }
        if (-not $ready) { throw 'Frontend did not start. See frontend/startup-error.log. Port 5173 may be in use.' }
    }
    Write-Host 'PlacementAI is ready at http://localhost:5173'
    if ($null -eq $backendProcess -and $null -eq $frontendProcess) {
        Write-Host 'Both services were already running.'
    } else {
        Write-Host 'Keep this window open. Press Ctrl+C to stop services started here.'
        while (($null -eq $backendProcess -or -not $backendProcess.HasExited) -and ($null -eq $frontendProcess -or -not $frontendProcess.HasExited)) {
            Start-Sleep -Seconds 1
        }
        Write-Warning 'A service exited. Check the startup logs.'
    }
} finally {
    foreach ($process in @($frontendProcess, $backendProcess)) {
        if ($null -ne $process -and -not $process.HasExited) {
            Stop-Process -Id $process.Id -ErrorAction SilentlyContinue
        }
    }
}
