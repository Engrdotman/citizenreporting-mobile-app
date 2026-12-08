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

## Start the local backend

The project uses the already-created Python environment and SQLite database. Start Django in a PowerShell window from the project root:

~~~powershell
powershell -ExecutionPolicy Bypass -File .\mobile\scripts\start-backend.ps1
~~~

This applies any pending migrations, seeds the four assessment categories, and serves the API on port 8000. Keep this window open while using the app. The Android emulator reaches the computer through `http://10.0.2.2:8000/api`; a browser on the computer uses `http://127.0.0.1:8000/api`.

For desktop previews, `backend/config/settings.py` allows the local `null` file origin and localhost/127.0.0.1 preview origins on any port (including VS Code Live Server's usual port 5500). Restart Django after changing CORS settings.

The app's API address is selected in `mobile/www/js/config.js`. The standard Android build uses the emulator's `10.0.2.2` address. For a USB-connected phone, `npm --prefix .\mobile run android:build:phone` builds with `http://127.0.0.1:8000/api`; pair it with `adb reverse tcp:8000 tcp:8000` so the phone's loopback API requests reach Django on this computer. This is for local testing only. A reviewer outside this computer needs a hosted API and a build configured with its public URL.

## Android tools

The offline builder uses the installed JDK 17 and Android SDK Platform 36 / Build Tools 36.0.0. Check them with npm run android:requirements. npm run android:build compiles the small Java WebView launcher and packages the local app with the SDK's aapt2, d8, zipalign, and apksigner tools. It does not invoke Gradle or download Maven dependencies.

The builder signs the APK with a local debug certificate saved under mobile/.tooling/. Rebuilds on this machine use the same key so the installed app can be updated. This signature supports direct assessment/sideload installation; a Play Store release would need a release signing key.

## APK output and installation

The submission artifacts are:

~~~text
mobile\dist\citizens-reporting-mvp.apk
mobile\dist\CitizensReporting-submission\
~~~

The assessment staging folder holds the APK plus `www/` and `config.xml`.

## End-to-end assessment demo

1. Start the local backend using the command above and keep its PowerShell window open.
2. Build or install `mobile/dist/citizens-reporting-mvp.apk` on the emulator.
3. Create account A and publish an incident with a category, photo, address, and GPS coordinates.
4. Sign out, create account B, and verify the report appears in Home, category filtering works, and an alert appears in Alerts.
5. Sign back in as account A and verify the report appears in My Reports.

The API workflow has been smoke-checked with two users, including photo and coordinate upload. The APK has been installed and launched on a TECNO KG7h phone; the emulator remains unavailable until Windows hardware acceleration is enabled.

Install it on a connected Android device with:

~~~powershell
adb install -r .\dist\citizens-reporting-mvp.apk
~~~

The package ID is com.bincom.citizensreport, minimum Android API is 23, and target API is 28. Allow installation from the app used to open the downloaded APK if Android prompts.

For an end-to-end test on a USB-connected phone, keep USB debugging enabled and run these commands from the workspace root in separate PowerShell windows:

~~~powershell
adb reverse tcp:8000 tcp:8000
powershell -ExecutionPolicy Bypass -File .\mobile\scripts\start-backend.ps1
~~~

In another PowerShell window, build and install the phone-configured APK:

~~~powershell
npm --prefix .\mobile run android:build:phone
adb install -r .\mobile\dist\citizens-reporting-mvp.apk
adb shell monkey -p com.bincom.citizensreport 1
~~~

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
