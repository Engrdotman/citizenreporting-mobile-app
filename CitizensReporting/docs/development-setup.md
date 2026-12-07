# Development setup

## Why `npm install` returned `ENOENT`

npm looked for `package.json` in the parent directory `...\incident report mobile app\`, but the Cordova package manifest is `CitizensReporting\mobile\package.json`. Run commands in `mobile/`, or pass the app directory explicitly:

```powershell
# From the CitizensReporting workspace root
npm --prefix .\mobile install
npm --prefix .\mobile run android:requirements
npm --prefix .\mobile run android:build:local
```

Equivalent commands from `mobile/` are:

```powershell
npm install
npm run android:requirements
npm run android:build:local
```

`android:build:local` points Gradle's wrapper at the locally installed Gradle archive to avoid downloading Gradle itself. Android Gradle Plugin and Maven artifacts still need network access from Google's Maven repository and Maven Central. The current development machine could not resolve those hosts during the build, so no APK has been produced yet.

## Installed Android components

- Node.js 24.14.1 and npm 11.11.0
- Cordova CLI 13.x and `cordova-android` 15.1.x
- Camera 8.0.0 and geolocation 5.0.0 Cordova plugins
- JDK 17
- Android SDK Platform 36 and Build Tools 36.0.0
- Android Platform Tools
- Gradle 8.14.2

The machine-specific setup helper is `mobile/scripts/setup-android.ps1`. It configures Windows environment variables and invokes Android SDK command-line setup. Start a new terminal after changing user environment variables. The Cordova Android requirements command passed during setup.

## Run the backend locally

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

The emulator uses `http://10.0.2.2:8000/api` by default. For a physical phone, configure the app's `citizensReportingApiBase` local storage value to the development computer's LAN URL. Set `DJANGO_ALLOWED_HOSTS` and `DJANGO_CORS_ALLOWED_ORIGINS` to match the device setup. Development HTTP and Django media serving are not suitable for public deployment.

## APK location

After a successful debug build, the file is:

```text
mobile\platforms\android\app\build\outputs\apk\debug\app-debug.apk
```
