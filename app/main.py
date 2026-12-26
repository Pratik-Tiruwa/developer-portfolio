from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import logging
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import get_settings
from app.data.portfolio import PORTFOLIO
from app.database import Base, engine, get_db
from app.models import ContactMessage
from app.schemas import ContactMessageCreate, ContactMessageResponse
from app.services.email import send_contact_notification
from app.services.rate_limit import check_rate_limit, get_client_ip

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")


@app.exception_handler(StarletteHTTPException)
def http_exception_handler(request: Request, exc: StarletteHTTPException):
    if exc.status_code == status.HTTP_404_NOT_FOUND and not request.url.path.startswith("/api/"):
        return templates.TemplateResponse(
            request=request,
            name="404.html",
            status_code=status.HTTP_404_NOT_FOUND,
            context={
                "app_name": settings.app_name,
                "portfolio": PORTFOLIO,
                "current_year": datetime.now(timezone.utc).year,
            },
        )
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers=exc.headers,
    )


@app.get("/", response_class=HTMLResponse)
def home(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "app_name": settings.app_name,
            "portfolio": PORTFOLIO,
            "current_year": datetime.now(timezone.utc).year,
        },
    )


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name}


@app.post(
    "/api/contact",
    response_model=ContactMessageResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_contact_message(
    payload: ContactMessageCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> ContactMessage | ContactMessageResponse:
    # Silent honeypot trap: bots that fill the hidden field get a fake 201 without DB write or email
    if payload.website.strip():
        logger.warning("Blocked contact spam submission via honeypot.")
        return ContactMessageResponse(
            id=0,
            name=payload.name,
            email=payload.email,
            subject=payload.subject,
            message=payload.message,
            email_sent=False,
            created_at=datetime.now(timezone.utc),
        )

    client_ip = get_client_ip(request)
    allowed, retry_after = check_rate_limit(client_ip)
    if not allowed:
        logger.warning("Contact rate limit exceeded for IP %s.", client_ip)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many messages sent. Please try again in a few minutes.",
            headers={"Retry-After": str(retry_after)},
        )

    contact_message = ContactMessage(
        name=payload.name,
        email=str(payload.email),
        subject=payload.subject,
        message=payload.message,
    )

    db.add(contact_message)
    db.commit()
    db.refresh(contact_message)

    email_sent = send_contact_notification(
        name=contact_message.name,
        email=contact_message.email,
        subject=contact_message.subject,
        message=contact_message.message,
    )

    if email_sent:
        contact_message.email_sent = True
        db.commit()
        db.refresh(contact_message)

    return contact_message
