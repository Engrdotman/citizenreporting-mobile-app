# Implementation status

## Submission MVP

- Home feed with demonstration incidents, search, category filters, and detail view.
- Report form for title, category, incident time, description, location, and an optional image.
- New reports and compressed photos are saved on the device and shown in the feed and My Reports.
- No login, registration, server setup, network permission, or upload is required.
- The UI uses the requested palette: #03045e, #262d79, #475492, #677bab, #88a2c4, #a9c9dd, #caf0f6.
- Minimal Android WebView launcher loads the bundled app assets and opens the native image picker.
- Django backend source remains optional future work and is not included in the app package.
- Submission folder prepared with the APK, config.xml, and www/ at mobile/dist/CitizensReporting-submission/.

## APK status

- Built signed APK: mobile/dist/citizens-reporting-mvp.apk.
- Android package metadata lists com.bincom.citizensreport and a launchable MainActivity.
- APK signature verification passed for v1, v2, and v3; zip alignment validation passed.
- A Pixel AVD was created, but the emulator cannot start because Android x86_64 hardware acceleration is not installed. No app install/launch has been observed yet.
- A public Drive link has not been created; upload the prepared folder manually to Google Drive and submit its link with your full name.

## Assessment gaps

- Submitted reports remain private to that device; the assessment asks that other users see newly submitted incidents.
- No login, live new-report notification, or GPS coordinates are included.
- Categories, report creation, photo selection, feed browsing, search, filters, and details work in the offline MVP.

## Future work if requested

Add server sync, user accounts, push alerts, and hosted deployment after the company review. Keep that work separate from the current self-contained assessment APK.
