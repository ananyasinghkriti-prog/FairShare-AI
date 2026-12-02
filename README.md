<<<<<<< HEAD
# ChainedLens

Evidence-based contribution tracking for college group projects.

This folder is a standalone product. It lives next to MyStockBazaar in this workspace and does not replace that application.

## What works now

- **Backend (FastAPI + SQLAlchemy 2.0 + Alembic)** under `/api/v1`: health, profiles, projects &
  members, invitations, milestones, tasks (Kanban states, verification, comments, history), collaboration
  (documents, evidence, notifications), contributions, reports, faculty, admin and orgs.
- **Auth**: Supabase Auth JWTs, with profiles auto-provisioned from token claims. Role-based access is
  enforced on the server; users cannot self-assign `administrator`.
- **Contribution engine**: quality-aware scoring (code/tasks/docs/collaboration/responsibilities) with
  configurable weights; missing evidence is labelled, never penalised.
- **PDF reports**: generated with ReportLab and downloaded through an authenticated endpoint.
- **Frontend (Vite + React + TypeScript)**: public landing/static/auth pages plus the `/app/*` workspace —
  dashboard, projects list/detail (tasks, team, timeline, contributions, documents, reports), invitations,
  notifications, faculty, admin and settings.
- **GitHub integration is intentionally stubbed**: it returns explicit configuration errors until real
  credentials exist. No synthetic repository data is ever returned, and no pretend authentication is used.

With no cloud credentials, the backend runs on SQLite and the frontend shows an explicit
"authentication is not configured" state instead of fabricating a session.

## Run locally

### Backend

```powershell
cd chainedlens/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy ..\.env.example ..\.env
python -m uvicorn app.main:app --reload --port 8000
```

- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/v1/health

```powershell
python -m pytest
```

SQLite is the default so the API starts without cloud credentials. Point `DATABASE_URL` at Supabase PostgreSQL when you have a project.

> If `python` is not the project interpreter, run the tests through the virtualenv directly:
> `.\.venv\Scripts\python.exe -m pytest -q`

### Frontend

```powershell
cd chainedlens/frontend
npm install
copy .env.example .env.local   # then fill in VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm run dev
```

Open http://localhost:5173

Type-check and build for production:

```powershell
npm run build   # tsc --noEmit && vite build
```

The Vite dev server proxies `/api` to `http://localhost:8000`, so run the backend alongside it.

## Credentials required later

Do not invent keys. Add these to activate authentication (Supabase) and GitHub sync:

| Service | Variables | Purpose |
| --- | --- | --- |
| Supabase Auth + Postgres | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `DATABASE_URL` | Login, profiles, RLS |
| GitHub OAuth App | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_OAUTH_REDIRECT_URI` | Connect student GitHub accounts |
| GitHub webhooks | `GITHUB_WEBHOOK_SECRET` | Live activity sync |

Frontend only ever receives `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Service role keys and GitHub tokens stay on the server.

## Security notes

- Users cannot self-assign `administrator` on signup (enforced in Phase 2 API).
- Contribution scores submitted by clients are ignored; only the engine writes scores.
- GitHub access tokens are stored encrypted and never returned to the browser.
=======
# ChainedLens

Evidence-based contribution tracking for college group projects.

This folder is a standalone product. It lives next to MyStockBazaar in this workspace and does not replace that application.

## What works now

- **Backend (FastAPI + SQLAlchemy 2.0 + Alembic)** under `/api/v1`: health, profiles, projects &
  members, invitations, milestones, tasks (Kanban states, verification, comments, history), collaboration
  (documents, evidence, notifications), contributions, reports, faculty, admin and orgs.
- **Auth**: Supabase Auth JWTs, with profiles auto-provisioned from token claims. Role-based access is
  enforced on the server; users cannot self-assign `administrator`.
- **Contribution engine**: quality-aware scoring (code/tasks/docs/collaboration/responsibilities) with
  configurable weights; missing evidence is labelled, never penalised.
- **PDF reports**: generated with ReportLab and downloaded through an authenticated endpoint.
- **Frontend (Vite + React + TypeScript)**: public landing/static/auth pages plus the `/app/*` workspace —
  dashboard, projects list/detail (tasks, team, timeline, contributions, documents, reports), invitations,
  notifications, faculty, admin and settings.
- **GitHub integration is intentionally stubbed**: it returns explicit configuration errors until real
  credentials exist. No synthetic repository data is ever returned, and no pretend authentication is used.

With no cloud credentials, the backend runs on SQLite and the frontend shows an explicit
"authentication is not configured" state instead of fabricating a session.

## Run locally

### Backend

```powershell
cd chainedlens/backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy ..\.env.example ..\.env
python -m uvicorn app.main:app --reload --port 8000
```

- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/api/v1/health

```powershell
python -m pytest
```

SQLite is the default so the API starts without cloud credentials. Point `DATABASE_URL` at Supabase PostgreSQL when you have a project.

> If `python` is not the project interpreter, run the tests through the virtualenv directly:
> `.\.venv\Scripts\python.exe -m pytest -q`

### Frontend

```powershell
cd chainedlens/frontend
npm install
copy .env.example .env.local   # then fill in VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm run dev
```

Open http://localhost:5173

Type-check and build for production:

```powershell
npm run build   # tsc --noEmit && vite build
```

The Vite dev server proxies `/api` to `http://localhost:8000`, so run the backend alongside it.

## Credentials required later

Do not invent keys. Add these to activate authentication (Supabase) and GitHub sync:

| Service | Variables | Purpose |
| --- | --- | --- |
| Supabase Auth + Postgres | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `DATABASE_URL` | Login, profiles, RLS |
| GitHub OAuth App | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_OAUTH_REDIRECT_URI` | Connect student GitHub accounts |
| GitHub webhooks | `GITHUB_WEBHOOK_SECRET` | Live activity sync |

Frontend only ever receives `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Service role keys and GitHub tokens stay on the server.

## Security notes

- Users cannot self-assign `administrator` on signup (enforced in Phase 2 API).
- Contribution scores submitted by clients are ignored; only the engine writes scores.
- GitHub access tokens are stored encrypted and never returned to the browser.
>>>>>>> 954b523642a3082bd3972a8b92444c918a0df6ca
