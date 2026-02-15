# EduFlow

EduFlow is a mobile study tracker built with Expo (React Native) and a Django REST backend.

This repository is a monorepo:
- Frontend: root (`app`, `src`, `package.json`)
- Backend: `backend/` (`backend/core`, `backend/config`, `backend/manage.py`)

## Prerequisites

- Node.js 18+ and npm
- Python 3.10+ (recommended: 3.11+)
- Git
- Expo Go app (for testing on a real phone)

## 1. Install Frontend Dependencies

From repo root (`EduFlow/`):

```bash
npm install
```

## 2. Setup and Run Backend (Django)

From `EduFlow/backend`:

```bash
python -m venv .venv
```

Activate virtual environment:

- PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

- macOS/Linux:

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
pip install django djangorestframework django-cors-headers drf-yasg
```

Run migrations:

```bash
python manage.py migrate
```

Start backend server:

```bash
python manage.py runserver 0.0.0.0:8000
```

Backend URLs:
- API base: `http://<YOUR_LOCAL_IP>:8000/api`
- Swagger docs: `http://<YOUR_LOCAL_IP>:8000/swagger/`

## 3. Configure Frontend API URL

Open:

`src/services/api.ts`

Set this value to your machine LAN IP:

```ts
const BASE_URL = 'http://<YOUR_LOCAL_IP>:8000/api';
```

Example:

```ts
const BASE_URL = 'http://192.168.0.103:8000/api';
```

Important:
- Phone and computer must be on the same Wi-Fi network.
- Use LAN IP, not `localhost`, when testing on phone.

## 4. Run Frontend (Expo)

From repo root (`EduFlow/`):

```bash
npm start
```

Optional shortcuts:

```bash
npm run android
npm run ios
npm run web
```

## 5. Quick Start Workflow

Use two terminals:

1. Terminal A (backend):
   - `cd backend`
   - activate venv
   - `python manage.py runserver 0.0.0.0:8000`
2. Terminal B (frontend):
   - `npm start`

## Troubleshooting

- `Network error` in app:
  - Verify `BASE_URL` IP in `src/services/api.ts`
  - Ensure backend is running on port `8000`
  - Ensure phone and laptop are on same network
- Migration issues:
  - Run `python manage.py makemigrations`
  - Run `python manage.py migrate`
- Port already in use:
  - Run backend on another port and update `BASE_URL` accordingly

