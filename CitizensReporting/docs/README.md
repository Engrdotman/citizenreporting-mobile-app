# Citizens Reporting project docs

These documents describe the assessment MVP and how to run, build, and submit it.

## Documents

- [Architecture and API](architecture-and-api.md) — app screens, API routes, and report flow.
- [Backend data models](backend-data-models.md) — SQLite entities and notification behavior.
- [Implementation status](implementation-status.md) — completed features, verification, and remaining submission work.
- [Development setup](development-setup.md) — backend startup, Android build, install, and demo steps.
- [Submission and sharing](submission.md) — staging folder contents and Drive upload steps.

## Project layout

- `mobile/www/` contains the HTML, CSS, and JavaScript app.
- `mobile/native-mvp/` contains the Android WebView launcher, manifest, and app icon.
- `mobile/scripts/` contains Android build checks and the local Django startup script.
- `backend/` contains the Django REST API and SQLite development database.
- `docs/` contains project and submission notes.
- `mobile/dist/CitizensReporting-submission/` contains the APK, `www/`, and `config.xml` for assessment upload.

Use the project manifest in `mobile/package.json`. Run commands from `mobile/`, or use `npm --prefix .\mobile run android:build` from the workspace root.
