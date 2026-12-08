# MVP architecture and API

## Project structure

```text
CitizensReporting/
  backend/                  Django REST API, SQLite, uploaded media
  docs/                     Build, data model, and submission notes
  mobile/
    native-mvp/             Android WebView launcher and permissions
    www/                    HTML, CSS, JavaScript client, and palette
    scripts/                Backend startup and Android APK builder
    dist/                   Signed APK and assessment staging folder
```

The Android launcher opens bundled `mobile/www/index.html`. The JavaScript client calls the Django API; the API stores accounts, incidents, categories, and in-app alerts in SQLite. Uploaded photos are saved under `backend/media/` during local development.

## User flows

```mermaid
flowchart LR
  Citizen[Citizen] --> Client[Android app]
  Client -->|sign up, sign in| Auth[Token API]
  Client -->|browse and filter| Feed[Published incident feed]
  Client -->|title, category, time, place, GPS, photo| Create[Create incident]
  Create --> API[Django REST API]
  API --> DB[(SQLite)]
  API --> Alert[Other users' in-app alerts]
  DB --> Mine[My reports]
  DB --> Feed
```

## API routes used by the app

| Route | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register/` | Public | Register and return a token |
| `POST /api/auth/login/` | Public | Sign in by email or username |
| `GET /api/auth/me/` | Token | Restore the signed-in profile |
| `POST /api/auth/logout/` | Token | Revoke the current token |
| `GET /api/categories/` | Public | Load category names and slugs |
| `GET /api/incidents/` | Public | Browse published incidents; supports `category` and `q` filters |
| `GET /api/incidents/{id}/` | Public | Read one published incident |
| `POST /api/incidents/` | Token | Publish an incident and optional multipart photo |
| `GET /api/incidents/mine/` | Token | List reports submitted by the signed-in account |
| `GET /api/notifications/` | Token | List alerts for this account |
| `PATCH /api/notifications/{id}/read/` | Token | Mark an alert read |

New reports are published immediately. The backend creates an alert for each other active account. The app refreshes the feed and alerts while open; this is an in-app MVP alert, not remote push delivery.

## API address

`mobile/www/js/config.js` uses `http://10.0.2.2:8000/api` in the Android emulator and `http://127.0.0.1:8000/api` in a desktop browser. Set `window.CITIZENS_API_BASE` there and rebuild to point at a phone-accessible or hosted API.

The default development configuration uses Django's lightweight SQLite database and CORS origin `null` for the app's local WebView page. The local server is for assessment demonstration. A reviewer outside the computer's network needs a reachable hosted API URL.
