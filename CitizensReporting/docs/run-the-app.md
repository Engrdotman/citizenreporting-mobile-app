# CitizensReporting MVP: install and run

## Install the APK

Download `citizens-reporting-mvp.apk` to an Android phone and open it. If Android asks, allow the browser or file manager to install unknown apps. The package is `com.bincom.citizensreport`.

You can also install it from a PowerShell window on the project computer:

```powershell
adb install -r .\mobile\dist\citizens-reporting-mvp.apk
adb shell monkey -p com.bincom.citizensreport 1
```

## Run the live demo on a USB-connected phone

The submitted phone APK uses the local API address. Connect the phone with USB debugging enabled, then run these commands from the project root in separate PowerShell windows:

1. Start the backend and leave its window open:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\mobile\scripts\start-backend.ps1
   ```

2. Forward the phone's local API connection to the computer:

   ```powershell
   adb reverse tcp:8000 tcp:8000
   ```

3. Install or refresh the APK, then open CitizensReporting:

   ```powershell
   adb install -r .\mobile\dist\citizens-reporting-mvp.apk
   adb shell monkey -p com.bincom.citizensreport 1
   ```

Create an account, publish a sample report with a category and location, then check Home and My Reports. The report feed and publishing require the Django backend to remain running.

## Connectivity note

This MVP uses a local Django API and SQLite database. The APK can be installed elsewhere, but live sign-in and reporting need a reachable backend. The current build is set up for the connected phone demo on the development computer; someone reviewing it on another network would need a hosted API and an APK configured for that server.

## Build commands

From the project root, Android requirements can be checked and the APK rebuilt with:

```powershell
npm --prefix .\mobile run android:requirements
npm --prefix .\mobile run android:build:phone
```

`npm install` is not required because the mobile MVP has no npm dependencies. The project manifest is in `mobile/package.json`.
