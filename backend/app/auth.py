import base64
import hashlib
import hmac
import json
import os
import time

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .database import get_db

SECRET_KEY = os.getenv("SECRET_KEY", "change-this-secret-key")
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "change-me")
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "change-this-secret-token")


# ---------- Password hashing (PBKDF2, no extra dependency) ----------
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return base64.b64encode(salt).decode() + "$" + base64.b64encode(digest).decode()


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_b64, digest_b64 = stored.split("$")
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(digest_b64)
    except Exception:
        return False
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return hmac.compare_digest(digest, expected)


def hash_code(code: str) -> str:
    return hashlib.sha256(code.encode()).hexdigest()


# ---------- Simple signed tokens (HMAC, JWT-style) ----------
def create_token(user_id: int, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": int(time.time()) + 7 * 24 * 3600}
    body = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    signature = hmac.new(SECRET_KEY.encode(), body.encode(), hashlib.sha256).hexdigest()
    return f"{body}.{signature}"


def decode_token(token: str):
    try:
        body, signature = token.rsplit(".", 1)
        expected = hmac.new(SECRET_KEY.encode(), body.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


# ---------- Dependencies ----------
def require_admin(x_admin_token: str = Header(default="")):
    """Protect admin-only routes. The frontend sends the token it received
    after the email-code verification (POST /api/admin/verify)."""
    if x_admin_token != ADMIN_TOKEN:
        raise HTTPException(status_code=401, detail="Admin login required")
    return True


def get_current_user(
    authorization: str = Header(default=""),
    db: Session = Depends(get_db),
):
    from . import models  # avoid a circular import at module load

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Login required")
    payload = decode_token(authorization.removeprefix("Bearer ").strip())
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(models.User).filter(models.User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user
