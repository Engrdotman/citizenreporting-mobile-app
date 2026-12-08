param(
    [string]$ApiBase = $env:CITIZENS_API_BASE
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$sdkRoot = if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$javacCommand = Get-Command javac -ErrorAction SilentlyContinue
if (-not $javacCommand) { throw 'JDK 17 is required. Install it and add its bin directory to PATH.' }
$jdkRoot = Split-Path -Parent (Split-Path -Parent $javacCommand.Source)
$buildTools = Get-ChildItem -LiteralPath (Join-Path $sdkRoot 'build-tools') -Directory |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$platform = Join-Path $sdkRoot 'platforms\android-36'
if (-not $buildTools -or -not (Test-Path -LiteralPath $platform)) { throw 'Android SDK Platform 36 or build-tools are missing. Run npm run android:requirements.' }
$androidJar = Join-Path $platform 'android.jar'
$aapt2 = Join-Path $buildTools.FullName 'aapt2.exe'
$d8 = Join-Path $buildTools.FullName 'd8.bat'
$apksigner = Join-Path $buildTools.FullName 'apksigner.bat'
$zipalign = Join-Path $buildTools.FullName 'zipalign.exe'
foreach ($tool in @($aapt2, $d8, $apksigner, $zipalign, (Join-Path $jdkRoot 'bin\jar.exe'), (Join-Path $jdkRoot 'bin\keytool.exe'))) {
    if (-not (Test-Path -LiteralPath $tool)) { throw "Required build tool is missing: $tool" }
}
$env:JAVA_HOME = $jdkRoot
$env:Path = "$jdkRoot\bin;$buildTools;$env:Path"
$tempRoot = Join-Path $env:TEMP ("citizens-reporting-mvp-" + [guid]::NewGuid().ToString('N'))
$classesDir = Join-Path $tempRoot 'classes'
$dexDir = Join-Path $tempRoot 'dex'
$assetsDir = Join-Path $tempRoot 'assets'
$resourceZip = Join-Path $tempRoot 'compiled-resources.zip'
New-Item -ItemType Directory -Force -Path $classesDir, $dexDir, $assetsDir | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot 'www') -Destination $assetsDir -Recurse
if ($ApiBase) {
    if ($ApiBase -notmatch '^https?://[^/]+/api/?$') { throw 'ApiBase must be an HTTP(S) API URL ending in /api.' }
    $buildConfigPath = Join-Path $assetsDir 'www\js\build-config.js'
    $apiBaseLiteral = ConvertTo-Json -InputObject $ApiBase -Compress
    $buildConfig = "window.CITIZENS_API_BASE = $apiBaseLiteral;`r`n"
    [System.IO.File]::WriteAllText($buildConfigPath, $buildConfig, [System.Text.UTF8Encoding]::new($false))
    Write-Host "Using API base: $ApiBase"
}
$javaSource = Join-Path $projectRoot 'native-mvp\src\com\bincom\citizensreport\MainActivity.java'
$manifest = Join-Path $projectRoot 'native-mvp\AndroidManifest.xml'
$resources = Join-Path $projectRoot 'native-mvp\res'
$classesJar = Join-Path $tempRoot 'app-classes.jar'
$compileAndroidJar = $androidJar
$unsignedApk = Join-Path $tempRoot 'app-unsigned.apk'
$alignedApk = Join-Path $tempRoot 'app-aligned.apk'

& (Join-Path $jdkRoot 'bin\javac.exe') -source 8 -target 8 -classpath $compileAndroidJar -d $classesDir $javaSource
if ($LASTEXITCODE -ne 0) { throw "Java compilation failed with exit code $LASTEXITCODE." }
& (Join-Path $jdkRoot 'bin\jar.exe') cf $classesJar -C $classesDir .
if ($LASTEXITCODE -ne 0) { throw "Class packaging failed with exit code $LASTEXITCODE." }
& $d8 --lib $androidJar --output $dexDir $classesJar
if ($LASTEXITCODE -ne 0) { throw "Android dex compilation failed with exit code $LASTEXITCODE." }
$compileResources = @('compile', '--dir', $resources, '-o', $resourceZip)
& $aapt2 @compileResources
if ($LASTEXITCODE -ne 0) { throw "Android resource compilation failed with exit code $LASTEXITCODE." }
$aaptArgs = @('link', '-o', $unsignedApk, '--manifest', $manifest, '-I', $androidJar, '-R', $resourceZip, '--min-sdk-version', '23', '--target-sdk-version', '28', '--version-code', '1', '--version-name', '1.0.0', '--auto-add-overlay')
& $aapt2 @aaptArgs
if ($LASTEXITCODE -ne 0) { throw "Android package creation failed with exit code $LASTEXITCODE." }

& (Join-Path $jdkRoot 'bin\jar.exe') uf $unsignedApk -C $tempRoot assets/www
if ($LASTEXITCODE -ne 0) { throw "Web app asset packaging failed with exit code $LASTEXITCODE." }
& (Join-Path $jdkRoot 'bin\jar.exe') uf $unsignedApk -C $dexDir classes.dex
if ($LASTEXITCODE -ne 0) { throw "Dalvik bytecode packaging failed with exit code $LASTEXITCODE." }

$outputDir = Join-Path $projectRoot 'dist'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
$outputApk = Join-Path $outputDir 'citizens-reporting-mvp.apk'
& $zipalign -f 4 $unsignedApk $alignedApk
if ($LASTEXITCODE -ne 0) { throw "APK alignment failed with exit code $LASTEXITCODE." }
$toolingDir = Join-Path $projectRoot '.tooling'
New-Item -ItemType Directory -Force -Path $toolingDir | Out-Null
$keystore = Join-Path $toolingDir 'citizens-reporting-debug.keystore'
if (-not (Test-Path -LiteralPath $keystore)) {
    & (Join-Path $jdkRoot 'bin\keytool.exe') -genkeypair -keystore $keystore -storepass android -alias androiddebugkey -keypass android -dname 'CN=Android Debug,O=Citizens Reporting,C=US' -keyalg RSA -keysize 2048 -validity 10000 -noprompt
    if ($LASTEXITCODE -ne 0) { throw "Debug signing key generation failed with exit code $LASTEXITCODE." }
}
& $apksigner sign --ks $keystore --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out $outputApk $alignedApk
if ($LASTEXITCODE -ne 0) { throw "APK signing failed with exit code $LASTEXITCODE." }
& $apksigner verify --verbose $outputApk
if ($LASTEXITCODE -ne 0) { throw "APK signature verification failed with exit code $LASTEXITCODE." }
Write-Host "Installable MVP APK created: $outputApk"
