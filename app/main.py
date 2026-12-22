
from pathlib import Path 

from fastapi import FastAPI, Request 
from fastapi.responses import HTMLResponse 
from fastapi.staticfiles import StaticFiles 
from fastapi.templating import Jinja2Templates

from app.config import get_settings 

BASE_DIR = Path(__file__).resolve().parent
settings = get_settings() 

app = FastAPI(title=settings.app_name) 

app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static") 
templates = Jinja2Templates(directory=BASE_DIR / "templates") 

@app.get("/", response_class=HTMLResponse) 
def home(request:Request) -> HTMLResponse:
    return templates.TemplateResponse(
        request=request,
        name="index.html", 
        context={"app_name": settings.app_name}
    )

@app.get("/health")
def health_check() -> dict[str, str]: 
    return {"status": "ok", "app": settings.app_name}