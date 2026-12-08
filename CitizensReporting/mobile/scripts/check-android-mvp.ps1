$ErrorActionPreference = 'Stop'

$sdkRoot = if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$javac = Get-Command javac -ErrorAction SilentlyContinue
if (-not $javac) { throw 'JDK 17 is required. Install it and add its bin directory to PATH.' }
$buildTools = Get-ChildItem -LiteralPath (Join-Path $sdkRoot 'build-tools') -Directory -ErrorAction SilentlyContinue |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$platformJar = Join-Path $sdkRoot 'platforms\android-36\android.jar'
if (-not $buildTools -or -not (Test-Path -LiteralPath $platformJar)) { throw "Android SDK Build Tools 36 and Platform 36 are required under $sdkRoot." }
foreach ($tool in @('aapt2.exe', 'd8.bat', 'apksigner.bat', 'zipalign.exe')) {
    if (-not (Test-Path -LiteralPath (Join-Path $buildTools.FullName $tool))) { throw "Missing Android build tool: $tool" }
}
Write-Host "JDK: $($javac.Source)"
Write-Host 'Android platform: android-36'
Write-Host "Android build-tools: $($buildTools.Name)"
Write-Host 'Offline MVP APK build requirements are ready.'
