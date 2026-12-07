$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$sdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$jdkRoot = Get-ChildItem -LiteralPath (Join-Path $env:ProgramFiles 'Eclipse Adoptium') -Directory -ErrorAction Stop |
    Where-Object { $_.Name -like 'jdk-17*' } |
    Sort-Object Name -Descending |
    Select-Object -First 1 -ExpandProperty FullName
$androidCli = Join-Path $sdkRoot 'cmdline-tools\latest\bin\android.exe'
$gradleVersion = '8.14.2'
$gradleRoot = Join-Path $env:LOCALAPPDATA "Programs\Gradle\gradle-$gradleVersion"
$gradleBin = Join-Path $gradleRoot 'bin'

if (-not $jdkRoot) { throw 'JDK 17 was not found under Program Files\Eclipse Adoptium.' }
if (-not (Test-Path -LiteralPath $androidCli)) { throw "Android CLI was not found: $androidCli" }

$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot

$platform36 = Join-Path $sdkRoot 'platforms\android-36'
if (-not (Test-Path -LiteralPath $platform36)) {
    Write-Host 'Installing Android SDK Platform 36 for cordova-android 15 with CLI metrics disabled…'
    & $androidCli '--no-metrics' "--sdk=$sdkRoot" sdk install 'platforms/android-36'
    if ($LASTEXITCODE -ne 0) { throw "Android CLI failed with exit code $LASTEXITCODE." }
}

if (-not (Test-Path -LiteralPath $gradleBin)) {
    $gradleParent = Split-Path -Parent $gradleRoot
    New-Item -ItemType Directory -Path $gradleParent -Force | Out-Null
    $archive = Join-Path ([System.IO.Path]::GetTempPath()) ("gradle-$gradleVersion-" + [guid]::NewGuid().ToString('N') + '.zip')
    try {
        Write-Host "Downloading Gradle $gradleVersion…"
        Invoke-WebRequest -Uri "https://services.gradle.org/distributions/gradle-$gradleVersion-bin.zip" -OutFile $archive
        Expand-Archive -LiteralPath $archive -DestinationPath $gradleParent -Force
    }
    finally {
        if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
    }
}

$toolPaths = @(
    (Join-Path $jdkRoot 'bin'),
    (Join-Path $sdkRoot 'cmdline-tools\latest\bin'),
    (Join-Path $sdkRoot 'platform-tools'),
    (Join-Path $sdkRoot 'build-tools\36.0.0'),
    (Join-Path $sdkRoot 'emulator'),
    $gradleBin
)
$env:GRADLE_HOME = $gradleRoot
$env:Path = (@($toolPaths) + @($env:Path -split ';' | Where-Object { $_ })) -join ';'

# Persist the Android build paths for future terminals opened by this Windows user.
[Environment]::SetEnvironmentVariable('JAVA_HOME', $jdkRoot, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_HOME', $sdkRoot, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT', $sdkRoot, 'User')
[Environment]::SetEnvironmentVariable('GRADLE_HOME', $gradleRoot, 'User')
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
$pathEntries = [System.Collections.Generic.List[string]]::new()
foreach ($entry in @($userPath -split ';' | Where-Object { $_ })) { $pathEntries.Add($entry) }
foreach ($entry in $toolPaths) {
    if (-not ($pathEntries | Where-Object { $_.TrimEnd('\') -ieq $entry.TrimEnd('\') })) { $pathEntries.Add($entry) }
}
[Environment]::SetEnvironmentVariable('Path', ($pathEntries -join ';'), 'User')

Push-Location $projectRoot
try {
    Write-Host 'Installing the project-pinned Cordova CLI dependencies…'
    & npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed with exit code $LASTEXITCODE." }

    Write-Host 'Checking the Android build requirements…'
    & npx cordova requirements android
    if ($LASTEXITCODE -ne 0) { throw "Cordova requirements check failed with exit code $LASTEXITCODE." }
}
finally {
    Pop-Location
}

Write-Host "Android build environment is configured. Java: $jdkRoot; SDK: $sdkRoot; Gradle: $gradleRoot."
Write-Host 'Open a new terminal to pick up the saved user environment variables.'
