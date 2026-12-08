$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$backendRoot = Join-Path $projectRoot 'backend'
$python = Join-Path $backendRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) { throw 'Backend environment is missing. Run the setup steps in docs/development-setup.md.' }
Push-Location $backendRoot
try {
    & $python manage.py migrate
    if ($LASTEXITCODE -ne 0) { throw 'Database setup failed.' }
    & $python manage.py runserver 0.0.0.0:8000
    if ($LASTEXITCODE -ne 0) { throw 'Django server stopped with an error.' }
}
finally { Pop-Location }
