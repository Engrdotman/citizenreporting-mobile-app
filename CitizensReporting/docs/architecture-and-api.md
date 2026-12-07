# Architecture and API

## Project structure

```text
CitizensReporting/
  backend/                 Django REST API, SQLite, media storage
    accounts/              Registration, token login/logout, current user
    incidents/             Categories, incident reports, image validation
    notifications/         In-app notification records and read state
    config/                Django settings and URL routing
  docs/                    Project and implementation documentation
  mobile/                  Apache Cordova Android application
    config.xml              Android identity, network access, plugins
    package.json            Cordova CLI, Android platform, camera, geolocation
    www/                    HTML, CSS, and JavaScript client
    scripts/                Windows Android setup and build helpers
```

The mobile UI is built with plain HTML, CSS, and JavaScript inside Cordova. The user interface uses the requested navy-to-ice palette. The client stores an API token on device and calls Django REST Framework. SQLite is configured for local development; uploaded report images are stored under `backend/media/`.

## API endpoints

All routes are rooted at `/api/`. Paginated list routes return `{ "count": ..., "next": ..., "previous": ..., "results": [...] }`.

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| POST | `/auth/register/` | Public | Create a user and return token plus user data |
| POST | `/auth/login/` | Public | Accept email or username and return a token |
| POST | `/auth/logout/` | Token | Delete the current token |
| GET | `/auth/me/` | Token | Return the signed-in user |
| GET | `/categories/` | Public | Return active report categories |
| GET | `/incidents/` | Public | Browse published reports; optional `category` and `q` filters |
| POST | `/incidents/` | Token | Create a published incident; accepts JSON or multipart form data |
| GET | `/incidents/{id}/` | Public | Return a published report |
| GET | `/incidents/mine/` | Token | Return the signed-in user's reports |
| GET | `/notifications/` | Token | Return the signed-in user's in-app notifications |
| PATCH | `/notifications/{id}/read/` | Token | Mark one of the user's notifications read |

Report creation assigns the authenticated user on the server. Optional images are limited to 8 MB and JPEG, PNG, or WebP. Latitude and longitude must be supplied together. New published reports generate an in-app notification for each other active user; push notifications are not configured.

## Local device connection

`mobile/www/js/config.js` defaults to `http://10.0.2.2:8000/api`, the Android emulator's route to the host computer. For a physical Android device, set `localStorage.citizensReportingApiBase` to the computer's LAN API address, for example `http://192.168.1.20:8000/api`, and ensure the device can reach that computer. Bind Django to `0.0.0.0` for LAN testing and set `DJANGO_ALLOWED_HOSTS` and `DJANGO_CORS_ALLOWED_ORIGINS` appropriately.

The Cordova config currently allows cleartext HTTP for local development. Use HTTPS for a hosted server and remove the development cleartext allowance before release.
