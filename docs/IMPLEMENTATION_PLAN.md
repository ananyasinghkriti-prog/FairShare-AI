# ChainedLens implementation plan

ChainedLens is built as a separate application under `chainedlens/` so the existing MyStockBazaar project in this workspace is left intact.

## Architecture

```
Browser (Vite + React)
    │  JWT from Supabase Auth
    ▼
FastAPI (authorization, GitHub, analysis, reports)
    │
    ├── PostgreSQL / Supabase (profiles, projects, evidence)
    └── GitHub REST API + webhooks
```

Authorization is enforced on the API. The frontend never receives GitHub access tokens or service-role keys.

Local development can use SQLite (`DATABASE_URL` default) until Supabase PostgreSQL credentials are provided.

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Repo layout, design system, landing page, FastAPI, SQLAlchemy models, Alembic, health API | Done |
| 2 | Supabase Auth, profiles, roles, role-based access, protected routes | Done (activates once Supabase credentials are set) |
| 3 | Projects, teams, invitations, milestones, tasks (Kanban + list), timeline | Done |
| 4 | GitHub OAuth, repo sync, webhooks, identity mapping | Stubbed with explicit config errors — needs GitHub + Supabase credentials |
| 5 | Contribution engine, evidence, contribution dashboard | Done |
| 6 | Faculty dashboard, notifications, admin dashboard | Done |
| 7 | PDF reports (ReportLab) and authenticated download | Done |
| 8 | Security tests, hardening, deployment docs | Tests done (auth/authz/projects/tasks/contributions/reports/admin/faculty); deployment docs pending |

## Current status

- **Backend**: FastAPI app wired under `/api/v1` with routers for health, profiles, projects, tasks,
  collaboration, contributions, reports, faculty, admin, orgs and GitHub status. SQLAlchemy 2.0 models +
  Alembic migrations. Authorization is enforced server-side; clients cannot self-assign `administrator`.
- **Frontend**: Vite + React + TypeScript SPA. Public landing/static/auth pages plus the `/app/*` workspace
  (dashboard, projects list/detail, tasks, team, timeline, contributions, documents, reports, invitations,
  notifications, faculty, admin, settings). Auth is Supabase-backed; the app shows an explicit
  "authentication is not configured" state instead of faking a session.
- **Tests**: `backend/tests` covers auth, authorization, project/task lifecycle, contributions, reports and
  admin/faculty flows. Run with the project virtualenv (see below).

### Verify locally

```powershell
# Backend tests
cd chainedlens/backend
.\.venv\Scripts\python.exe -m pytest -q

# Frontend type-check + production build
cd chainedlens/frontend
npm install
npm run build      # tsc --noEmit && vite build
```

## Credentials required later (not invented)

1. **Supabase project** — URL, anon key, service role key, JWT secret, Postgres connection string.
2. **GitHub OAuth App** — client ID, client secret, callback URL.
3. **GitHub webhook secret** — for repository event delivery.
4. **Optional SMTP** — invitation emails; invitation *links* work without SMTP.

Until those exist, auth shows a configuration state and GitHub sync returns explicit configuration errors
rather than fake data.

## Contribution scoring principles

- Counts are inputs, not scores.
- Architectural PRs and verified tasks outweigh trivial commits.
- Missing GitHub data is labeled **missing evidence**, never a penalty.
- Estimates are labeled separately from measured and verified work.
- Default weights: code 35%, tasks 25%, documentation 15%, collaboration 15%, responsibilities 10%.
