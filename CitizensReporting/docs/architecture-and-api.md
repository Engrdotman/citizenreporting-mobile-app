# MVP architecture

## Project structure

```text
CitizensReporting/
  backend/                  Optional future Django API reference
  docs/                     Project and submission notes
  mobile/
    native-mvp/             Minimal Android WebView launcher, manifest, icon
    www/                    App HTML, CSS, JavaScript, and sample data
    scripts/                 Windows SDK check and offline APK builder
    dist/                    Built submission APK
```

The Android wrapper loads the local `mobile/www/index.html` asset in a WebView. It has JavaScript and local browser storage enabled, and a native file chooser for report photos. It does not ask for account credentials, require a network connection, or call the Django code in `backend/`.

## MVP flow

```mermaid
flowchart LR
  Citizen[Citizen] --> App[Android app]
  App --> Feed[Sample incident feed]
  App --> Form[Incident form]
  Form --> Device[(On-device storage)]
  Device --> Mine[My reports]
  App --> Photo[Android image picker]
  Photo --> Device
```

The feed includes clearly labeled sample reports. Search, category filters, and incident details work offline. A new report stores its title, category, description, time, location, and optional compressed image in the app's local storage. The new report appears in the feed and My Reports on the same device. Uninstalling the app clears this local data; there is no account sync or server publishing in this MVP.

## Deferred backend

The Django API, authentication, and database models in `backend/` are retained as a future extension and are not part of the submission build. See [backend data models](backend-data-models.md) for reference. Keeping the APK self-contained removes the need for API configuration and external Maven downloads during the build.
