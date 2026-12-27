# Developer Portfolio

Full-stack developer portfolio built with FastAPI, Jinja2, SQLAlchemy 2.0, PostgreSQL (Neon) / SQLite, and Resend. Includes a modular frontend with interactive Three.js WebGL scenes, looping 60fps project modal demos, light/dark/monochrome/text display modes, spam-protected contact API, branded HTML email notifications, custom 404 handling, and Render/Docker deployment configs.

**Live Demo:** https://developer-portfolio-jdue.onrender.com/

---

## Key Features

- **Modular Jinja2 Frontend** — Structured section partials (`navbar`, `hero`, `projects`, `freelance`, `skills`, `contact`, `project_modal`, `footer`) styled with a responsive light/dark/monochrome theme system and keyboard shortcuts (`T` text, `D` dark, `M` mono).
- **Interactive 3D & Media** — Three.js WebGL hero orbits and an interactive 3D skills constellation with screen-space outward label placement, plus wide project modals with looping H.264 60fps demo videos (`project-ridenest.mp4`, `project-moi.mp4`).
- **Freelancing Showcase** — Desktop/Tablet/Mobile interactive preview for client work (`MadeOverInfluence`), 4-step workflow timeline, and a single inquiry CTA that pre-fills the contact form subject.
- **Contact API (`POST /api/contact`)** — Pydantic v2 validation with pre-validation whitespace stripping, database persistence before email delivery, and clean `422` field-level error reporting.
- **Spam Protection** — Off-screen `website` honeypot field (returns silent `201` with `id=0`, skipping DB write and email) plus a thread-safe in-memory sliding-window IP rate limiter (`5` requests / `10 min`, honoring `X-Forwarded-For`, returning `429` with `Retry-After`).
- **Branded Email Notifications** — Resend integration sending an HTML email styled to match the portfolio palette (terracotta `#c24912`, warm cream `#f7efe4`, deep navy `#171c2e`) with HTML escaping, `reply_to` set to the visitor's email, pre-filled reply CTA, and plain-text fallback.
- **Portable Database Layer** — Works out of the box with local SQLite (`sqlite:///./portfolio.db`) and automatically normalizes `postgres://` / `postgresql://` URLs to `postgresql+psycopg://` with `pool_pre_ping=True` for Neon PostgreSQL.
- **Custom 404 Handling** — Serves `app/templates/404.html` for unknown browser routes and JSON `{"detail": "Not Found"}` for `/api/*` routes.
- **CI & Deployment Ready** — GitHub Actions runs `pytest` on every push and PR to `main`, alongside `render.yaml` (Singapore region, `/health` check) and a non-root `Dockerfile`.

---

## Architecture

```mermaid
flowchart LR
    Client["Browser / Client"] --> Main["app/main.py (FastAPI + lifespan)"]
    Main --> Templates["app/templates/ (Jinja2 + partials + 404)"]
    Main --> Static["app/static/ (CSS, JS, WebP, MP4)"]
    Main --> Schemas["app/schemas.py (Pydantic v2)"]
    Main --> RateLimit["app/services/rate_limit.py"]
    Main --> DB["app/database.py (SQLAlchemy 2.0)"]
    Main --> Email["app/services/email.py (Resend)"]
    DB --> Models["app/models.py (ContactMessage)"]
    DB --> Store[("SQLite (local) / Neon PostgreSQL (prod)")]
    Config["app/config.py (Settings)"] --> DB
    Config --> Email
    Config --> Main
    Email -.->|"When RESEND_API_KEY is set"| Resend["Resend API"]
```

---

## Project Structure

```text
developer-portfolio/
├── .github/
│   └── workflows/
│       └── ci.yml                 # GitHub Actions pytest workflow
├── app/
│   ├── config.py                  # Cached Pydantic Settings loader (.env)
│   ├── database.py                # SQLAlchemy engine, psycopg v3 URL normalizer, get_db()
│   ├── main.py                    # FastAPI app, lifespan table init, routes, 404 handler
│   ├── models.py                  # ContactMessage ORM model
│   ├── schemas.py                 # ContactMessageCreate & ContactMessageResponse
│   ├── data/
│   │   └── portfolio.py           # Profile, freelance, skills, and projects context data
│   ├── services/
│   │   ├── email.py               # Branded Resend HTML + text notification service
│   │   └── rate_limit.py          # Thread-safe sliding-window IP rate limiter
│   ├── static/
│   │   ├── favicon.svg
│   │   ├── css/
│   │   │   └── styles.css         # Responsive theme, layout, and component styles
│   │   ├── images/                # 3D character layers, project screenshots (.webp), demo videos (.mp4)
│   │   └── js/
│   │       └── app.js             # Display modes, modal video, contact form, Three.js scenes
│   └── templates/
│       ├── base.html              # Base shell, metadata, Open Graph tags, assets
│       ├── index.html             # Main landing page composing section partials
│       ├── 404.html               # Branded error page for unknown browser routes
│       └── partials/              # navbar, hero, projects, freelance, skills, contact, project_modal, footer
├── tests/
│   └── test_contact.py            # Integration & unit pytest suite (10 tests)
├── .dockerignore
├── .env.example
├── Dockerfile                     # Slim Python 3.13 container (non-root user)
├── render.yaml                    # Render Blueprint (Singapore, healthCheckPath: /health)
└── requirements.txt
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Python, FastAPI, Uvicorn (`uvicorn[standard]`), Jinja2 |
| Validation & Config | Pydantic v2 (`pydantic[email]`), `pydantic-settings` |
| Database / ORM | SQLAlchemy 2.0, `psycopg[binary]` (v3), Neon PostgreSQL / SQLite |
| Email | Resend SDK (branded HTML + plain-text notifications) |
| Frontend | Vanilla JS, CSS custom properties, Three.js (`0.149.0`), Google Fonts (`Bricolage Grotesque`, `Inter`, `IBM Plex Mono`) |
| Testing & CI | `pytest`, `httpx` (`TestClient`), GitHub Actions |
| Deployment | Render Blueprint (`render.yaml`), Docker (`python:3.13-slim`) |

---

## Configuration

Settings live in `app/config.py` using `BaseSettings` with `@lru_cache` (`extra="ignore"`). Copy `.env.example` to `.env` for local development (`.env` and `*.db` are git-ignored):

| Variable | Default | Description |
| --- | --- | --- |
| `APP_NAME` | `"My Portfolio"` | FastAPI title, `/health` label, and email branding/subject prefix |
| `DATABASE_URL` | `"sqlite:///./portfolio.db"` | SQLite path for local dev or Neon/Supabase PostgreSQL URI for production |
| `OWNER_EMAIL` | `"you@example.com"` | Recipient address for contact notifications |
| `RESEND_API_KEY` | `""` | Resend API key (`Sending access`); when empty, email sending is skipped safely |
| `RESEND_FROM_EMAIL` | `"onboarding@resend.dev"` | Sender address (`onboarding@resend.dev` works without a custom domain when `OWNER_EMAIL` matches the Resend account email) |

> **PostgreSQL URL note:** `app/database.py` rewrites `postgres://` and `postgresql://` to `postgresql+psycopg://` automatically and enables `pool_pre_ping=True` so idle scale-to-zero connections (e.g. Neon) reconnect cleanly.

Optional profile links in `app/data/portfolio.py`:
- `linkedin_url` — when populated, renders conditionally in the mobile menu, Contact section, and footer.
- `resume_url` — when populated (e.g. `"/static/resume.pdf"` or public PDF link), renders conditionally in the Hero and Contact sections.

---

## Local Development

### 1. Create a virtual environment and install dependencies

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

**macOS / Linux:**
```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

### 2. Configure environment variables

```powershell
Copy-Item .env.example .env
```

Update `APP_NAME`, `OWNER_EMAIL`, `RESEND_API_KEY`, and optionally `DATABASE_URL` in `.env`.

### 3. Run the server

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

> **Windows tip:** Use `python.exe -m uvicorn` / `python.exe -m pytest` rather than the wrapper `.exe` launchers so the project directory is always on `sys.path`.

| URL | Description |
| --- | --- |
| `http://127.0.0.1:8000/` | Portfolio landing page |
| `http://127.0.0.1:8000/health` | Service health check (`{"status": "ok", "app": "..."}`) |
| `http://127.0.0.1:8000/docs` | Interactive OpenAPI (Swagger) documentation |
| `http://127.0.0.1:8000/redoc` | ReDoc documentation |

---

## API Reference

| Method | Path | Status | Content Type | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/` | `200` | `text/html` | Renders portfolio page with `app_name`, `portfolio`, and `current_year` |
| `GET` | `/health` | `200` | `application/json` | Liveness probe returning `{"status": "ok", "app": "<APP_NAME>"}` |
| `POST` | `/api/contact` | `201` | `application/json` | Validates, spam-checks, persists message, sends email notification |
| `GET` | `/<unknown>` | `404` | `text/html` | Renders branded `app/templates/404.html` |
| `GET` | `/api/<unknown>` | `404` | `application/json` | Returns `{"detail": "Not Found"}` |

### `POST /api/contact`

**Request (`ContactMessageCreate`):**
```json
{
  "name": "Rohan Verma",
  "email": "rohan@example.com",
  "subject": "Freelance project inquiry",
  "message": "Interested in discussing a full-stack web application.",
  "website": ""
}
```

- `website` is an optional hidden honeypot field. When non-empty, the endpoint returns a silent `201` (`id: 0`, `email_sent: false`) without writing to the database or sending email.
- Exceeding `5` submissions per `10 minutes` per client IP returns **`429 Too Many Requests`** with a `Retry-After` header.
- Invalid or whitespace-only fields return **`422 Unprocessable Content`** and are never persisted.

**Success response (`201 Created`, `ContactMessageResponse`):**
```json
{
  "id": 1,
  "name": "Rohan Verma",
  "email": "rohan@example.com",
  "subject": "Freelance project inquiry",
  "message": "Interested in discussing a full-stack web application.",
  "email_sent": true,
  "created_at": "2026-12-26T16:12:00Z"
}
```

---

## Testing

The suite in `tests/test_contact.py` uses an isolated temporary SQLite database per test (`tmp_path`), overrides `get_db`, resets rate-limit state, and mocks Resend calls — it never touches `portfolio.db`, Neon, or sends real email.

Coverage (**10 tests**):
- `GET /health`, `GET /` rendered content, and static CSS/JS serving
- `POST /api/contact` whitespace trimming, DB persistence, and `email_sent=True`
- Persistence fallback (`email_sent=False`) when email delivery fails
- `422` validation rejection for invalid/whitespace-only payloads
- Honeypot trap skipping both DB write and email notification
- Sliding-window IP rate limiting (`429` + `Retry-After`) and `X-Forwarded-For` isolation
- Custom HTML `404` page and JSON `404` response for `/api/*`
- Email service unit tests: missing API key fallback, HTML escaping + `reply_to` header, and exception handling

Run tests:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

Latest run: **10 passed** (1 upstream Starlette deprecation warning regarding `httpx`).

---

## Deployment

### Render (Blueprint)

1. Push the repository to GitHub (`main` branch).
2. In Render, choose **New + -> Blueprint** and select this repository (`render.yaml` is detected automatically).
3. Region defaults to `singapore` (aligned with Neon `ap-southeast-1`) with `/health` configured as the health check path.
4. Set the three secret environment variables in the Render dashboard:
   - `DATABASE_URL` (Neon PostgreSQL connection string)
   - `OWNER_EMAIL`
   - `RESEND_API_KEY`
5. Deploy and verify `/health`, `/`, `/random-page` (404), and a live contact form submission.

### Docker

Build and run the container on any Docker-compatible host:

```bash
docker build -t developer-portfolio .
docker run -p 8000:8000 --env-file .env developer-portfolio
```

---

## Engineering Decisions

1. **Persist before notifying** — Messages are committed with `email_sent=False` before calling Resend, then flipped to `True` only after delivery succeeds. No inquiry is lost during email provider outages.
2. **Sync endpoints for blocking I/O** — `create_contact_message` uses plain `def` because SQLAlchemy sync sessions and the Resend SDK are blocking; FastAPI automatically runs it in a threadpool.
3. **Database portability & scale-to-zero safety** — PostgreSQL URLs are normalized to the `psycopg` v3 driver with `pool_pre_ping=True`, keeping local SQLite and production Neon PostgreSQL identical at the application layer.
4. **Email XSS & client compatibility** — All user input is escaped via `html.escape(..., quote=True)` and URL-encoded inside `mailto:` links, rendered with inline CSS table layout for consistent display across Gmail and Outlook.
5. **Lightweight anti-spam** — Combining an off-screen honeypot with a thread-safe in-memory sliding-window limiter stops basic bots without adding external infrastructure (like Redis) for a single-instance portfolio.
6. **Note on multi-worker rate limiting** — The current rate limiter is in-memory per process, which fits single-instance deployments. Scaling to multiple workers or replicas would require moving the counter to shared storage (e.g. Redis).
