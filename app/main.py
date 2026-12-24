from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, Request, status
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from app.config import get_settings
from app.data.portfolio import PORTFOLIO
from app.database import Base, engine, get_db
from app.models import ContactMessage
from app.schemas import ContactMessageCreate, ContactMessageResponse
from app.services.email import send_contact_notification

BASE_DIR = Path(__file__).resolve().parent
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")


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
    db: Session = Depends(get_db),
) -> ContactMessage:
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
