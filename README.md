# Developer Portfolio

FastAPI-based developer portfolio web application and contact API backend built with Jinja2 templates, SQLAlchemy 2.0, Pydantic v2, and Resend.

> **Current status:** Backend foundation, database layer, `ContactMessage` ORM model, Pydantic v2 schemas, Resend email notification service, FastAPI `lifespan` table initialization, `POST /api/contact` endpoint, automated `pytest` suite (unit + integration), portfolio content data, modular Jinja2 frontend UI, and static assets (CSS, JS, 3D WebGL scenes, images) are implemented and passing.

---

## Architecture

```mermaid
flowchart LR
    Client["Client / Browser"] --> Main["app/main.py (FastAPI + lifespan)"]
    Main --> Templates["app/templates/index.html (Jinja2)"]
    Main --> Schemas["app/schemas.py (Pydantic v2)"]
    Main --> DB["app/database.py (Engine & Session)"]
    Main --> Email["app/services/email.py (Resend)"]
    DB --> Models["app/models.py (ContactMessage)"]
    Config["app/config.py (Settings)"] --> DB
    Config --> Email
    Config --> Main
    Email -.->|"If RESEND_API_KEY is set"| Resend["Resend API"]
```

---

## Project Structure

```text
developer-portfolio/
├── app/
│   ├── __init__.py
│   ├── config.py              # Pydantic Settings loader with lru_cache
│   ├── database.py            # SQLAlchemy engine, SessionLocal, Base, get_db dependency
│   ├── main.py                # FastAPI app, lifespan table creation, routes
│   ├── models.py              # SQLAlchemy ORM models (ContactMessage)
│   ├── schemas.py             # Pydantic v2 request/response schemas
│   ├── services/
│   │   ├── __init__.py
│   │   └── email.py           # Resend email notification service
│   ├── data/
│   │   └── portfolio.py       # Portfolio profile, projects, freelance, and skills data
│   ├── static/
│   │   ├── favicon.svg
│   │   ├── css/
│   │   │   └── styles.css     # Responsive light/dark/monochrome theme styles
│   │   ├── images/            # 3D character layers and project showcase images (.webp)
│   │   └── js/
│   │       └── app.js         # UI interactions, project modal, contact form, Three.js scenes
│   └── templates/
│       ├── base.html          # Base HTML shell and metadata
│       ├── index.html         # Main portfolio page composing section partials
│       └── partials/          # Navbar, hero, projects, freelance, skills, contact, modal, footer
├── tests/
│   └── test_contact.py        # Unit & integration pytest suite
├── .env.example               # Environment variable template
├── .gitignore
└── requirements.txt
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | FastAPI, Uvicorn (`uvicorn[standard]`) |
| Templating | Jinja2 |
| Configuration | `pydantic-settings` (`.env`, UTF-8) |
| Validation | Pydantic v2 (`pydantic[email]`) |
| ORM / Database | SQLAlchemy 2.0, SQLite (default; swappable via `DATABASE_URL`) |
| Email Delivery | Resend (`resend` SDK) |
| Testing | `pytest`, `httpx` (via FastAPI `TestClient`) |
| Planned / Unused Yet | `python-multipart` (listed in `requirements.txt`) |

Tested locally on **Python 3.15.3**.

---

## Configuration

Settings are defined in `app/config.py` using `BaseSettings` and cached once via `@lru_cache` (`get_settings()`). Unknown keys in `.env` are ignored (`extra="ignore"`).

Copy `.env.example` to `.env` and adjust values as needed:

| Variable | Type | Default | Description |
| --- | --- | --- | --- |
| `APP_NAME` | `str` | `"My Portfolio"` | FastAPI title, template heading, `/health` field, and email subject prefix |
| `DATABASE_URL` | `str` | `"sqlite:///./portfolio.db"` | SQLAlchemy connection URL |
| `OWNER_EMAIL` | `str` | `"you@example.com"` | Recipient email address for contact notifications |
| `RESEND_API_KEY` | `str` | `""` | Resend API key; when empty, email sending is skipped safely |
| `RESEND_FROM_EMAIL` | `str` | `"onboarding@resend.dev"` | Sender address used for Resend notifications |

---

## Local Setup & Running

### 1. Create and activate a virtual environment

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
python -m venv .venv
source .venv/bin/activate
```

### 2. Install dependencies

```powershell
python -m pip install -r requirements.txt
```

### 3. Configure environment variables

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp .env.example .env
```

### 4. Start the development server

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

> **Windows tip:** Prefer `python.exe -m uvicorn` / `python.exe -m pytest` over the `.exe` wrappers inside `.venv\Scripts\`. If the project folder is ever moved or renamed, hardcoded paths inside `.exe` launchers break until the virtual environment is recreated.

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:8000/` | Portfolio landing page (Jinja2) |
| `http://127.0.0.1:8000/health` | Service health check |
| `http://127.0.0.1:8000/docs` | Swagger UI (interactive OpenAPI testing) |
| `http://127.0.0.1:8000/redoc` | ReDoc documentation |

---

## API Endpoints

| Method | Path | Status | Response Type | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/` | `200` | `text/html` | Renders `app/templates/index.html` with `app_name`, `portfolio`, and `current_year` context |
| `GET` | `/health` | `200` | `application/json` | Returns `{"status": "ok", "app": "<APP_NAME>"}` |
| `POST` | `/api/contact` | `201` | `application/json` | Validates, persists a contact message, triggers email notification, and returns the saved record |

### `POST /api/contact`

**Request body (`ContactMessageCreate`):**
```json
{
  "name": "  Rohan  ",
  "email": "rohan@example.com",
  "subject": "  Portfolio Test  ",
  "message": "Hello! Checking if my contact API works properly."
}
```

**Success response (`201 Created`, `ContactMessageResponse`):**
```json
{
  "id": 1,
  "name": "Rohan",
  "email": "rohan@example.com",
  "subject": "Portfolio Test",
  "message": "Hello! Checking if my contact API works properly.",
  "email_sent": false,
  "created_at": "2026-12-23T17:48:00Z"
}
```

- Invalid or whitespace-only inputs return **`422 Unprocessable Content`** and are never written to the database.
- Opening `/api/contact` directly in a browser sends a `GET` request and correctly returns **`405 Method Not Allowed`**; use Swagger UI (`/docs`) or an HTTP client for manual testing.

---

## Data Layer, Validation & Services

### Database Session Management (`app/database.py`)
- **`engine`**: Created from `settings.database_url`. Passes `{"check_same_thread": False}` only when the URL starts with `sqlite`, keeping the setup portable to PostgreSQL/MySQL.
- **`SessionLocal`**: Configured with `autocommit=False` and `autoflush=False` for explicit transaction control.
- **`Base`**: Subclass of SQLAlchemy 2.0 `DeclarativeBase`.
- **`get_db()`**: FastAPI generator dependency yielding a scoped `Session` and closing it in a `finally` block.
- **Startup Initialization (`app/main.py`)**: Uses FastAPI's `lifespan` async context manager to run `Base.metadata.create_all(bind=engine)` on boot (replacing the deprecated `@app.on_event("startup")`).

### ORM Model: `ContactMessage` (`app/models.py`)
Table name: `contact_messages`

| Column | SQLAlchemy Type | Constraints / Default |
| --- | --- | --- |
| `id` | `Integer` | Primary key, indexed |
| `name` | `String(100)` | `NOT NULL` |
| `email` | `String(255)` | `NOT NULL`, indexed |
| `subject` | `String(150)` | `NOT NULL` |
| `message` | `Text` | `NOT NULL` |
| `email_sent` | `Boolean` | `NOT NULL`, default `False` |
| `created_at` | `DateTime(timezone=True)` | `NOT NULL`, default `lambda: datetime.now(timezone.utc)` |

### Pydantic Schemas (`app/schemas.py`)
- **`ContactMessageCreate`** (input validation):
  - `name`: `str`, `min_length=2`, `max_length=100`
  - `email`: `EmailStr`, `max_length=255`
  - `subject`: `str`, `min_length=3`, `max_length=150`
  - `message`: `str`, `min_length=10`, `max_length=5000`
  - `strip_whitespace` (`@field_validator(..., mode="before")`): trims strings on `name`, `subject`, and `message` *before* length checks so whitespace-only payloads are rejected.
- **`ContactMessageResponse`** (output serialization):
  - Uses `ConfigDict(from_attributes=True)` to serialize `ContactMessage` ORM instances directly.

### Email Notification Service (`app/services/email.py`)
- **`send_contact_notification(*, name, email, subject, message) -> bool`**:
  - Returns `False` (with a warning log) if `RESEND_API_KEY` is unset, keeping local development and tests working without external credentials.
  - Escapes user-provided fields with `html.escape()` (converting `\n` to `<br>`) to prevent HTML injection in emails.
  - Sends both `text` and `html` bodies with `reply_to` set to the sender's email address and subject prefixed with `[<APP_NAME>]`.
  - Wraps the Resend API call in `try/except`, logging failures and returning `False` rather than raising a 500 error.

---

## Key Engineering Decisions

1. **Persist before notifying**: `POST /api/contact` commits the message to the database (`email_sent=False`) *before* calling Resend, then updates `email_sent=True` only on success. Visitor submissions are never lost during email outages.
2. **Sync `def` endpoints for blocking I/O**: `create_contact_message` is a plain `def` (not `async def`) because both the SQLAlchemy sync `Session` and `resend.Emails.send` are blocking; FastAPI automatically dispatches them to a worker threadpool.
3. **HTML escaping in email templates**: All user-supplied values are escaped via `html.escape()` before interpolating into HTML email bodies.
4. **Conditional SQLite threading args**: `check_same_thread=False` is applied only for SQLite URLs so moving to a server database requires only changing `DATABASE_URL`.
5. **Pre-validation whitespace normalization**: `mode="before"` in Pydantic v2 strips `"   "` to `""` before `min_length` validation runs.
6. **Timezone-aware UTC timestamps**: `created_at` uses `lambda: datetime.now(timezone.utc)` instead of a naive or import-time static timestamp.
7. **Cached settings**: `get_settings()` uses `@lru_cache` to avoid re-reading `.env` on every request.

---

## Testing

Automated tests live in `tests/test_contact.py` and run without touching `portfolio.db` or sending real emails:

- **Integration tests (4)** — using FastAPI `TestClient`, an isolated temporary SQLite database (`tmp_path`), `get_db` dependency override, and mocked `send_contact_notification`:
  - `GET /health` and `GET /` responses
  - `POST /api/contact` persists trimmed data and sets `email_sent=True` on delivery success
  - `POST /api/contact` still persists with `email_sent=False` when email delivery fails
  - Invalid/whitespace-only payloads return `422` and create no DB row
- **Unit tests (3)** — testing `send_contact_notification` in isolation with mocked settings and Resend SDK:
  - Skips send and returns `False` when `RESEND_API_KEY` is empty
  - Escapes HTML, converts newlines to `<br>`, sets `reply_to`, and returns `True`
  - Catches exceptions and returns `False` without crashing

Run the test suite:
```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

Latest result: **7 passed** (1 upstream Starlette deprecation warning regarding `httpx`).

---

## Git History & Workflow

**Project setup & DB layer (`feat/backend-db-setup`, merged to `main`):**
- `5aa119c` — `chore: initialize FastAPI portfolio project setup`
- `fa26dcc` — `feat: add SQLAlchemy database setup`
- `3f1ac55` — `feat: add ContactMessage SQLAlchemy model`
- `a4d9df0` — `feat: add Pydantic contact message schemas`
- `205f99b` — `docs: add README for backend DB setup and schemas`

**Contact API & email delivery (`feat/contact-api-email`):**
- `450469a` — `feat: add Resend email notification service`
- `66bd4b3` — `feat: add lifespan table creation and contact API endpoint`
- `7eb878a` — `test: add pytes suite for contact API and email service`
- `9a0f2ce` — `docs: update README for contact API, email service, and tests`

**Portfolio UI & assets (`feat/portfolio-ui`, current branch):**
- `b6baa89` — `feat: add portfolio data module and pass context to home route`
- `7f4f04f` — `feat: add favicon, 3D character layers, and project images`
- `05f7324` — `feat: update project images, alt text, and RideNest links`
- `44af434` — `feat: add base layout and modular portfolio section templates`
- `f41a1fc` — `feat: add responsive portfolio styles and light/dark theme CSS`
- `9e0734c` — `feat: add portfolio interactions, modal, contact form, and Three.js scenes`
- `a2c66ca` — `test: verify rendered portfolio content and static assets on home route`

Pending polish changes on `feat/portfolio-ui` include MadeOverInfluence links, updated skills, cleaned Contact/Hero sections, 3D constellation label overlap fixes, modal demo videos, and responsive preview updates.

---

## Roadmap

- [x] FastAPI, Jinja2, static files, and `pydantic-settings` setup
- [x] SQLAlchemy 2.0 engine, session factory, and `get_db` dependency
- [x] `ContactMessage` ORM model
- [x] Pydantic v2 `ContactMessageCreate` and `ContactMessageResponse` schemas
- [x] Email notification integration (`app/services/email.py` via Resend)
- [x] Table creation on startup (`lifespan`) and `POST /api/contact` API endpoint
- [x] Automated unit & integration tests with `pytest` and `httpx`
- [x] Portfolio data layer, Jinja2 UI templates, and static assets (`feat/portfolio-ui`)
