from collections.abc import Generator 
from pathlib import Path 
from types import SimpleNamespace 
from unittest.mock import patch 

import pytest 
from fastapi.testclient import TestClient 
from sqlalchemy import create_engine, inspect 
from sqlalchemy.orm import Session, sessionmaker

import app.main as main_module 
import app.services.email as email_service 
from app.database import get_db 
from app.models import ContactMessage 

@pytest.fixture
def test_env(tmp_path: Path) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    db_file = tmp_path / "test_portfolio.db" 
    test_engine = create_engine(
        f"sqlite:///{db_file}", 
        connect_args={"check_same_thread": False},
    ) 
    
    TestingSession = sessionmaker(autocommit=False,autoflush=False, bind=test_engine) 
    
    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()
            
    main_module.app.dependency_overrides[get_db] = override_get_db
    try:
        with(
            patch.object(main_module, "engine", test_engine),
            TestClient(main_module.app) as client,
        ):
            assert "contact_messages" in inspect(test_engine).get_table_names() 
            yield client, TestingSession
    finally:
        main_module.app.dependency_overrides.clear() 
        test_engine.dispose() 
        
def test_health_and_home(test_env: tuple[TestClient, sessionmaker[Session]]) -> None:
    client, _ = test_env 
    
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    
    home = client.get("/")
    assert home.status_code == 200
    assert "text/html" in home.headers["content-type"]
    assert "Pratik Tiruwa" in home.text
    assert "RideNest" in home.text
    assert "MadeOverInfluence" in home.text
    assert 'id="contact-form"' in home.text
    assert client.get("/static/css/styles.css").status_code == 200
    assert client.get("/static/js/app.js").status_code == 200
    
    
def test_create_contact_message_email_sent_true(
    test_env: tuple[TestClient, sessionmaker[Session]], 
) -> None:
    client, session_factory = test_env 
    
    with patch.object(main_module, "send_contact_notification", return_value=True) as mock_email:
        response = client.post(
            "/api/contact", 
            json={
                "name" : "  Rohan  ", 
                "email" :"rohan@example.com",
                "subject": "  Project Inquiry  ", 
                "message": "  Hi, I would love to collaborate on a project!  "
            }, 
        )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Rohan" 
    assert data["subject"] == "Project Inquiry"
    assert data["message"] == "Hi, I would love to collaborate on a project!"
    assert data["email_sent"] is True
    mock_email.assert_called_once() 
    
    with session_factory() as db:
        saved = db.get(ContactMessage, data["id"])
        assert saved is not None
        assert saved.email_sent is True
        

def test_create_contact_message_persists_when_email_fails(
    test_env: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = test_env 
    
    with patch.object(main_module, "send_contact_notification", return_value=False):
        response = client.post(
            "/api/contact", 
            json={
                "name":"Priya", 
                "email":"priya@example.com", 
                "subject":"Quick Question", 
                "message":"Testing fallback when email delivery fails."
            },
        )
        assert response.status_code == 201
        data = response.json()
        assert data["email_sent"] is False 
        
        with session_factory() as db:
            saved = db.get(ContactMessage, data["id"])
            assert saved is not None 
            assert saved.email_sent is False 
            
def test_create_contact_messasge_rejects_invalid_paylaod(
    test_env: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = test_env 
    
    response = client.post(
        "/api/contact",
        json={
            "name":"   ", 
            "email" :"not-an-email",
            "subject": "Hi",
            "message": "short",
        } ,
    )
    assert response.status_code == 422
    
    with session_factory() as db:
        assert db.query(ContactMessage).count() == 0
        
def test_email_service_skips_when_api_key_is_missing() -> None:
    settings = SimpleNamespace(
        app_name="Test Portfolio", 
        owner_email="owner@example.com",
        resend_api_key="",
        resend_from_email="onboarding@resend.dev"
    )
    with(
        patch.object(email_service, "get_settings", return_value=settings),
        patch.object(email_service.resend.Emails,"send") as mock_send,
    ):
        assert(
            email_service.send_contact_notification(
                name="Rohan", 
                email="rohan@example.com",
                subject="Hello",
                message="Testing missing API key fallback."
            )
            is False
        )
        mock_send.assert_not_called()
        
def test_email_service_escapes_html_and_sets_reply_to() -> None:
    settings = SimpleNamespace(
        app_name="Test Portfolio", 
        owner_email="owner@example.com",
        resend_api_key="re_test_123",
        resend_from_email="onboarding@resend.dev",
    )
    with(
        patch.object(email_service, "get_settings", return_value=settings),
        patch.object(email_service.resend.Emails, "send", return_value={"id": "msg-1"}) as mock_send
    ):
        result = email_service.send_contact_notification(
            name="rohan <b>Dev</b>",
            email="rohan@example.com", 
            subject="Hello",
            message="Line 1\n<script>alert(1)</script>",
        )
        
        assert result is True
        params = mock_send.call_args.args[0]
        assert params["reply_to"] == "rohan@example.com"
        assert params["to"] == ["owner@example.com"]
        assert "&lt;script&gt;alert(1)&lt;/script&gt;" in params["html"]
        assert "Line 1<br>" in params["html"]
        
def test_email_service_returns_false_on_exception() -> None:
    settings = SimpleNamespace(
        app_name="Test Portfolio",
        owner_email="owner@example.com",
        resend_api_key="re_test_123",
        resend_from_email="onboarding@resend.dev",
    )
    with (
        patch.object(email_service, "get_settings", return_value=settings),
        patch.object(email_service.resend.Emails, "send", side_effect=RuntimeError("API down")),
    ):
        assert (
            email_service.send_contact_notification(
                name="Rohan",
                email="rohan@example.com",
                subject="Hello",
                message="Testing resend exception handling.",
            )
            is False
        ) 