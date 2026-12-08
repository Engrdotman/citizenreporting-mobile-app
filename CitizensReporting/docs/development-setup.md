# Development setup

## Why npm install returned ENOENT

npm looked for package.json in the parent folder ...\incident report mobile app\. The project manifest is CitizensReporting\mobile\package.json. Run commands from mobile/ or pass the path explicitly. The MVP has no npm dependencies, so npm install is optional.

~~~powershell
# From the CitizensReporting workspace root
npm --prefix .\mobile run android:requirements
npm --prefix .\mobile run android:build
~~~

Or from mobile/:

~~~powershell
npm run android:requirements
npm run android:build
~~~

## Android tools

The offline builder uses the installed JDK 17 and Android SDK Platform 36 / Build Tools 36.0.0. Check them with npm run android:requirements. npm run android:build compiles the small Java WebView launcher and packages the local app with the SDK's aapt2, d8, zipalign, and apksigner tools. It does not invoke Gradle or download Maven dependencies.

The builder signs the APK with a local debug certificate saved under mobile/.tooling/. Rebuilds on this machine use the same key so the installed app can be updated. This signature supports direct assessment/sideload installation; a Play Store release would need a release signing key.

## APK output and installation

The submission artifact is:

~~~text
mobile\dist\citizens-reporting-mvp.apk
~~~

Install it on a connected Android device with:

~~~powershell
adb install -r .\dist\citizens-reporting-mvp.apk
~~~

The package ID is com.bincom.citizensreport, minimum Android API is 23, and target API is 28. Allow installation from the app used to open the downloaded APK if Android prompts. A connected phone or emulator is needed to confirm installation and launch on a device.

## Emulator on this machine

A Pixel AVD named CitizensReporting_Test is configured under mobile/.tooling/avd. The x86_64 emulator currently cannot boot because Windows hardware acceleration is unavailable. Android's emulator acceleration check reports that the hypervisor driver is not installed.

Android recommends enabling Windows Hypervisor Platform (WHPX) on Windows, then restarting. Open Windows Features, select Windows Hypervisor Platform, apply, and reboot. CPU virtualization (Intel VT-x or AMD SVM) must also be enabled in BIOS. See the [Android Emulator acceleration guide](https://developer.android.com/studio/run/emulator-acceleration).

After acceleration is ready, from mobile/ start the AVD and install the app:

~~~powershell
$env:ANDROID_AVD_HOME = Join-Path (Get-Location) ".tooling\avd"
$env:ANDROID_USER_HOME = Join-Path (Get-Location) ".tooling\android-user"
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd CitizensReporting_Test
adb install -r .\dist\citizens-reporting-mvp.apk
adb shell monkey -p com.bincom.citizensreport 1
~~~
