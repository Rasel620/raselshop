import os
import smtplib
from email.message import EmailMessage

SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USER)


def email_configured() -> bool:
    return bool(SMTP_HOST and SMTP_USER and SMTP_PASS)


def send_verification_code(to_email: str, code: str) -> bool:
    """Send the admin login code by email. Returns False when SMTP is not
    configured yet (local testing then uses the dev_code in the API reply)."""
    if not email_configured():
        return False

    msg = EmailMessage()
    msg["Subject"] = "RaselShop admin login code"
    msg["From"] = SMTP_FROM
    msg["To"] = to_email
    msg.set_content(
        f"Your RaselShop admin login code is: {code}\n\n"
        "This code will expire in 10 minutes. "
        "If you did not try to log in, ignore this email."
    )
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT) as server:
        server.login(SMTP_USER, SMTP_PASS)
        server.send_message(msg)
    return True
