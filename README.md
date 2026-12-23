# Developer Portfolio

FastAPI-based developer portfolio web application and backend foundation using Jinja2 templates, SQLAlchemy 2.0, and Pydantic v2.

> **Current status:** Project scaffold, typed configuration, SQLAlchemy database layer, `ContactMessage` ORM model, and Pydantic validation schemas are implemented. Contact API persistence, email delivery integration, frontend styling, and automated tests are planned for upcoming branches.

---

## Architecture

```mermaid
flowchart LR
    Client["Client / Browser"] --> Main["app/main.py (FastAPI)"]
    Main --> Templates["app/templates/index.html (Jinja2)"]
    Main --> Config["app/config.py (Settings)"]
    Config --> DB["app/database.py (Engine & Session)"]
    DB --> Models["app/models.py (ContactMessage)"]
    Schemas["app/schemas.py (Pydantic v2)"] -.->|"Input / ORM validation"| Models
```

---

## Project Structure

```text
developer-portfolio/
├── app/
│   ├── __init__.py
│   ├── config.py              # Pydantic Settings loader with lru_cache
│   ├── database.py            # SQLAlchemy engine, SessionLocal, Base, get_db dependency
│   ├── main.py                # FastAPI app, static mount, Jinja2 setup, base routes
│   ├── models.py              # SQLAlchemy ORM models (ContactMessage)
│   ├── schemas.py             # Pydantic v2 request/response schemas
│   ├── data/                  # Reserved for portfolio content data
│   ├── static/
│   │   ├── css/
│   │   └── js/
│   └── templates/
│       └── index.html         # Base landing template
├── tests/                     # Reserved for pytest test suite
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
| Planned Dependencies | `python-multipart`, `resend`, `pytest`, `httpx` (already listed in `requirements.txt`) |

Tested locally on **Python 3.15.3**.

---

## Configuration

Settings are defined in `app/config.py` using `BaseSettings` and cached once via `@lru_cache` (`get_settings()`). Unknown keys in `.env` are ignored (`extra="ignore"`).

Copy `.env.example` to `.env` and adjust values as needed:

| Variable | Type | Default | Description |
| --- | --- | --- | --- |
| `APP_NAME` | `str` | `"My Portfolio"` | FastAPI title, template heading, and `/health` response field |
| `DATABASE_URL` | `str` | `"sqlite:///./portfolio.db"` | SQLAlchemy connection URL |
| `OWNER_EMAIL` | `str` | `"you@example.com"` | Portfolio owner email address (for upcoming contact delivery) |
| `RESEND_API_KEY` | `str` | `""` | API key placeholder for upcoming Resend integration |
| `RESEND_FROM_EMAIL` | `str` | `"onboarding@resend.dev"` | Sender address placeholder for upcoming Resend integration |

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
pip install -r requirements.txt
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
uvicorn app.main:app --reload
```

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:8000/` | Portfolio landing page (Jinja2) |
| `http://127.0.0.1:8000/health` | Service health check |
| `http://127.0.0.1:8000/docs` | Swagger UI (OpenAPI) |
| `http://127.0.0.1:8000/redoc` | ReDoc documentation |

---

## Implemented Endpoints

| Method | Path | Response Type | Description |
| --- | --- | --- | --- |
| `GET` | `/` | `text/html` | Renders `app/templates/index.html` with `{"app_name": settings.app_name}` |
| `GET` | `/health` | `application/json` | Returns `{"status": "ok", "app": "<APP_NAME>"}` |

---

## Data Layer & Validation

### Database Session Management (`app/database.py`)
- **`engine`**: Created from `settings.database_url`. Passes `{"check_same_thread": False}` only when the URL starts with `sqlite`, keeping the setup portable to PostgreSQL/MySQL.
- **`SessionLocal`**: Configured with `autocommit=False` and `autoflush=False` for explicit transaction control.
- **`Base`**: Subclass of SQLAlchemy 2.0 `DeclarativeBase`.
- **`get_db()`**: FastAPI generator dependency yielding a scoped `Session` and closing it in a `finally` block.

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

> **Note:** Automatic table creation (`Base.metadata.create_all(bind=engine)`) is not yet wired into FastAPI startup. It will be added alongside the contact submission endpoint (or migrations).

### Pydantic Schemas (`app/schemas.py`)

- **`ContactMessageCreate`** (input validation):
  - `name`: `str`, `min_length=2`, `max_length=100`
  - `email`: `EmailStr`, `max_length=255`
  - `subject`: `str`, `min_length=3`, `max_length=150`
  - `message`: `str`, `min_length=10`, `max_length=5000`
  - `strip_whitespace` (`@field_validator(..., mode="before")`): trims string values on `name`, `subject`, and `message` *before* length checks, ensuring whitespace-only strings are rejected.
- **`ContactMessageResponse`** (output serialization):
  - Uses `ConfigDict(from_attributes=True)` to serialize `ContactMessage` ORM instances directly (`id`, `name`, `email`, `subject`, `message`, `email_sent`, `created_at`).

---

## Key Engineering Decisions

1. **Conditional SQLite threading args**: `check_same_thread=False` is applied only for SQLite URLs so moving to a server database requires only changing `DATABASE_URL`.
2. **Pre-validation whitespace normalization**: Using `mode="before"` in Pydantic v2 ensures values like `"   "` are stripped to `""` and caught by `min_length` instead of bypassing validation.
3. **Timezone-aware UTC timestamps**: `created_at` uses a callable (`lambda: datetime.now(timezone.utc)`) rather than a naive timestamp or a static value evaluated at import time.
4. **Strict DB/schema boundary**: ORM persistence (`models.py`) and transport validation (`schemas.py`) are separated, with `from_attributes=True` handling explicit conversion.
5. **Cached settings object**: `get_settings()` uses `@lru_cache` to avoid re-reading `.env` on every request or import.

---

## Quick Verification

Until the `pytest` suite is added in `tests/`, you can verify the current modules directly:

```powershell
# Verify config, database engine, and ORM table registration
.\.venv\Scripts\python.exe -c "from app.config import get_settings; from app.database import Base; import app.models; print(get_settings().app_name, list(Base.metadata.tables.keys()))"

# Verify Pydantic schema normalization and validation
.\.venv\Scripts\python.exe -c "from app.schemas import ContactMessageCreate; print(ContactMessageCreate(name='  Rohan  ', email='rohan@example.com', subject='  Hi there  ', message='  This is a valid test message.  '))"
```

---

## Git History & Workflow

Recent commits on `feat/backend-db-setup`:
- `5aa119c` — `chore: initialize FastAPI portfolio project setup`
- `fa26dcc` — `feat: add SQLAlchemy database setup`
- `3f1ac55` — `feat: add ContactMessage SQLAlchemy model`
- `a4d9df0` — `feat: add Pydantic contact message schemas`

This branch stays scoped to **project setup + database/data layer + validation schemas**. New features should be developed on dedicated feature branches after merging `feat/backend-db-setup` into `main`.

---

## Roadmap

- [x] FastAPI, Jinja2, static files, and `pydantic-settings` setup
- [x] SQLAlchemy 2.0 engine, session factory, and `get_db` dependency
- [x] `ContactMessage` ORM model
- [x] Pydantic v2 `ContactMessageCreate` and `ContactMessageResponse` schemas
- [ ] Table creation on startup (`lifespan`) and contact submission API endpoint
- [ ] Email notification integration (Resend)
- [ ] Portfolio data layer, Jinja2 UI templates, and static assets
- [ ] Automated tests with `pytest` and `httpx`
