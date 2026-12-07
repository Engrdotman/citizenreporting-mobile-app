$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$sdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$jdkRoot = Get-ChildItem -LiteralPath (Join-Path $env:ProgramFiles 'Eclipse Adoptium') -Directory |
    Where-Object { $_.Name -like 'jdk-17*' } | Sort-Object Name -Descending |
    Select-Object -First 1 -ExpandProperty FullName
$gradleRoot = Join-Path $env:LOCALAPPDATA 'Programs\Gradle\gradle-8.14.2'
$gradleZip = Join-Path $projectRoot '.tooling\gradle-8.14.2-bin-v2.zip'
if (-not (Test-Path -LiteralPath $gradleZip)) {
    & "$env:USERPROFILE\python.exe" (Join-Path $PSScriptRoot 'bundle-local-gradle.py')
    if ($LASTEXITCODE -ne 0) { throw 'Could not create a local Gradle wrapper archive.' }
}
$env:CORDOVA_ANDROID_GRADLE_DISTRIBUTION_URL = ([System.Uri]$gradleZip).AbsoluteUri
$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:GRADLE_HOME = $gradleRoot
$env:Path = "$jdkRoot\bin;$sdkRoot\platform-tools;$sdkRoot\cmdline-tools\latest\bin;$sdkRoot\build-tools\36.0.0;$gradleRoot\bin;$env:Path"
Push-Location $projectRoot
try {
    & npm run android:build
    if ($LASTEXITCODE -ne 0) { throw "Cordova Android build failed with exit code $LASTEXITCODE." }
} finally { Pop-Location }
$apk = Join-Path $projectRoot 'platforms\android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw "Build returned success but APK was not found at $apk" }
Write-Host "APK created: $apk"
