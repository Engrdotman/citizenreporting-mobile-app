# Implementation status

## Assessment MVP

- Home feed loads published incidents from the Django API and supports search and category filtering.
- Registration and sign-in use the existing lightweight token endpoint. Browsing the public feed does not require an account; publishing and My Reports do.
- Signed-in users can publish incidents with title, category, time, description, address, GPS coordinates, and an optional compressed photo.
- New incidents are visible to other accounts in the live server feed. The backend creates per-user alerts; the app polls while open and lists them in Alerts.
- SQLite remains the database. The app and backend are designed for a local emulator demonstration without cloud services.
- The UI uses the requested palette: #03045e, #262d79, #475492, #677bab, #88a2c4, #a9c9dd, #caf0f6.
- The native Android WebView launcher loads the bundled app, opens the image picker, requests location permission, and can reach the local API.
- The submission folder contains the APK, config.xml, and www/ at mobile/dist/CitizensReporting-submission/.

## APK status

- Built signed APK target: mobile/dist/citizens-reporting-mvp.apk.
- Android package metadata lists `com.bincom.citizensreport` and a launchable `MainActivity`; package permissions include internet and coarse/fine location. APK signature verification passed (v1, v2, v3), and ZIP alignment passed.
- Django system check passed. API smoke verification passed for two accounts, report/photo/coordinate creation, shared feed and filtering, My Reports, read notifications, and CORS `null` origin.
- A Pixel AVD was created, but the emulator cannot start because Android x86_64 hardware acceleration is not installed. No install/launch has been observed yet.
- The staging copy was refreshed from the current web app and signed APK.
- A public Google Drive link still needs to be created by uploading the staging folder and submitting the link with your full name.

## Deployment boundary

- The APK defaults to the Android emulator's `10.0.2.2:8000` API address. A physical phone needs a reachable server address configured in `mobile/www/js/config.js` before rebuilding.
- Cross-device review outside the local network needs the backend hosted at a public URL, then that HTTPS URL must be set as `window.CITIZENS_API_BASE` in `config.js` and the APK rebuilt.
- Alerts are in-app alerts that refresh while the app is open. Remote push delivery is outside this MVP.
- A public Google Drive submission link still needs to be created by uploading the contents of the staging folder and adding the submitter's full name to the assessment form.
