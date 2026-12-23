import html 
import logging 

import resend 

from app.config import get_settings 

logger = logging.getLogger(__name__) 

def send_contact_notification(
    *,
    name: str,
    email: str,
    subject: str,
    message: str,
) -> bool: 
    settings = get_settings() 
    
    
    if not settings.resend_api_key: 
        logger.warning("RESEND_API_KEY is not set; skipping email notification.") 
        return False
    
    resend.api_key = settings.resend_api_key 
    
    safe_name = html.escape(name)
    safe_email = html.escape(email) 
    safe_subject = html.escape(subject) 
    safe_message = html.escape(message).replace("\n", "<br>") 
    
    params: resend.Emails.SendParams = {
        "from": settings.resend_from_email,
        "to": [settings.owner_email],
        "reply_to": email,
        "subject": f"[{settings.app_name}] {subject}",
        "text": (
            f"New contact message from {name} <{email}>\n\n"
            f"Subject: {subject}\n\n"
            f"{message}"
        ),
        "html": (
            f"<h2>New Contact Message</h2>"
            f"<p><strong>Name:</strong> {safe_name}</p>"
            f"<p><strong>Email:</strong> {safe_email}</p>"
            f"<p><strong>Subject:</strong> {safe_subject}</p>"
            f"<hr>"
            f"<p>{safe_message}</p>"
        ),
    }
    
    try:
        response = resend.Emails.send(params)
        logger.info("Contact notification sent successfully (id=%s).", response.get("id"))
        return True 
    except Exception:
        logger.exception("Failed to send contact notification email.")
        return False