# Citizens Reporting project docs

This directory records the app architecture, backend data model, implementation progress, and build instructions for the Bincom Academy Citizens Reporting submission.

## Documents

- [Architecture and API](architecture-and-api.md) — implemented app structure and REST endpoints.
- [Backend data models](backend-data-models.md) — Django models, fields, relationships, and validation.
- [Implementation status](implementation-status.md) — completed features and the remaining Android build dependency blocker.
- [Development setup](development-setup.md) — install, run, and build commands.

## Project layout

- `mobile/` contains the Cordova Android client and its HTML, CSS, and JavaScript sources.
- `backend/` contains the Django REST API, SQLite development database, migrations, and requirements.
- `docs/` contains these project and implementation notes.

The app package manifest is `mobile/package.json`. Run npm commands from `mobile/` or use `npm --prefix .\mobile ...` from this workspace root.
