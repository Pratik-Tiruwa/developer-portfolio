import html
import logging
from urllib.parse import quote

import resend

from app.config import get_settings

logger = logging.getLogger(__name__)


def _build_html_email(
    *,
    app_name: str,
    name: str,
    email: str,
    subject: str,
    message: str,
) -> str:
    """Render an email-client-safe HTML message matching the portfolio theme."""
    safe_app = html.escape(app_name)
    safe_name = html.escape(name)
    safe_email = html.escape(email, quote=True)
    safe_subject = html.escape(subject)
    safe_message = html.escape(message).replace("\n", "<br>")
    reply_href = f"mailto:{quote(email, safe='@.')}?subject={quote(f'Re: {subject}')}"
    safe_reply_href = html.escape(reply_href, quote=True)
    initials = "".join(part[0].upper() for part in app_name.split()[:2] if part) or "PT"

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{safe_subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f7efe4;color:#171c2e;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    New message from {safe_name} — {safe_subject}
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f7efe4;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#fffcf7;border:1px solid #e4dbcf;border-radius:16px;overflow:hidden;">
          <!-- Terracotta top accent strip -->
          <tr>
            <td style="height:4px;background-color:#c24912;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #ece3d7;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" valign="middle" style="width:32px;height:32px;border-radius:8px;background-color:#c24912;color:#ffffff;font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;font-weight:600;letter-spacing:0.02em;">
                          {initials}
                        </td>
                        <td style="padding-left:10px;font-size:15px;font-weight:600;color:#171c2e;letter-spacing:-0.01em;">
                          {safe_app}
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle" style="font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;font-weight:500;color:#a13d0f;letter-spacing:0.06em;text-transform:uppercase;">
                    New Inquiry
                  </td>
                </tr>
              </table>

              <h1 style="margin:22px 0 0 0;font-size:26px;line-height:1.18;font-weight:700;letter-spacing:-0.025em;color:#171c2e;">
                {safe_subject}
              </h1>
            </td>
          </tr>

          <!-- Metadata table -->
          <tr>
            <td style="padding:6px 32px 0 32px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #ece3d7;width:92px;font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#52586c;text-transform:uppercase;letter-spacing:0.04em;">
                    From
                  </td>
                  <td style="padding:12px 0;border-bottom:1px solid #ece3d7;font-size:14px;font-weight:600;color:#171c2e;">
                    {safe_name}
                  </td>
                </tr>
                <tr>
                  <td style="padding:12px 0;border-bottom:1px solid #ece3d7;width:92px;font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#52586c;text-transform:uppercase;letter-spacing:0.04em;">
                    Email
                  </td>
                  <td style="padding:12px 0;border-bottom:1px solid #ece3d7;font-size:14px;">
                    <a href="mailto:{safe_email}" style="color:#a13d0f;text-decoration:none;border-bottom:1px solid #d9b29f;">{safe_email}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Message body -->
          <tr>
            <td style="padding:24px 32px 8px 32px;">
              <div style="font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#52586c;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:10px;">
                Message
              </div>
              <div style="background-color:#f2e8da;border:1px solid #e4dbcf;border-radius:12px;padding:18px 20px;font-size:15px;line-height:1.65;color:#171c2e;">
                {safe_message}
              </div>
            </td>
          </tr>

          <!-- Reply CTA -->
          <tr>
            <td style="padding:20px 32px 30px 32px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="border-radius:999px;background-color:#c24912;">
                    <a href="{safe_reply_href}" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">
                      Reply to {safe_name} &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px;background-color:#f2e8da;border-top:1px solid #ece3d7;font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:#52586c;">
              Sent via {safe_app} portfolio contact form &middot; Reply directly to respond.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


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

    html_body = _build_html_email(
        app_name=settings.app_name,
        name=name,
        email=email,
        subject=subject,
        message=message,
    )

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
        "html": html_body,
    }

    try:
        response = resend.Emails.send(params)
        logger.info("Contact notification sent successfully (id=%s).", response.get("id"))
        return True
    except Exception:
        logger.exception("Failed to send contact notification email.")
        return False