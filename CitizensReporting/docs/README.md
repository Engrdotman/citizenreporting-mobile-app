# Citizens Reporting project docs

These notes describe the current offline MVP prepared for the Bincom Academy submission.

## Documents

- [Architecture](architecture-and-api.md) — app screens, local storage, and Android package structure.
- [Backend data models](backend-data-models.md) — optional future backend reference; the MVP does not use it.
- [Implementation status](implementation-status.md) — MVP features, APK checks, and remaining link-sharing step.
- [Development setup](development-setup.md) — build and install commands.
- [Submission and sharing](submission.md) — APK location and how to share it.

## Project layout

- `mobile/www/` contains the HTML, CSS, and JavaScript app.
- `mobile/native-mvp/` contains the small Android WebView launcher and app icon.
- `mobile/scripts/` contains Windows SDK checks and the offline APK builder.
- `backend/` is retained as a possible later extension. It is not required or included in the MVP APK.
- `docs/` contains project and implementation notes.

The app manifest is `mobile/package.json`. Run its build commands from `mobile/`, or use `npm --prefix .\mobile run android:build` from this workspace root.
