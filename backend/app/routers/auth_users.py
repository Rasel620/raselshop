import json
import os
import urllib.request

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import create_token, get_current_user, hash_password, verify_password
from ..database import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")


def _token_out(user: models.User) -> dict:
    return {"token": create_token(user.id, user.email), "user": user}


@router.post("/register", response_model=schemas.TokenOut)
def register(data: schemas.UserRegister, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")
    user = models.User(
        name=data.name.strip(),
        email=email,
        phone=data.phone.strip(),
        password_hash=hash_password(data.password),
        auth_provider="email",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _token_out(user)


@router.post("/login", response_model=schemas.TokenOut)
def login(data: schemas.UserLogin, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not user.password_hash or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    return _token_out(user)


@router.post("/google", response_model=schemas.TokenOut)
def google_login(data: schemas.GoogleAuthIn, db: Session = Depends(get_db)):
    """Continue with Google. Needs GOOGLE_CLIENT_ID in the backend .env —
    create it free in Google Cloud Console (see README)."""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=501,
            detail="Google login is not set up yet (GOOGLE_CLIENT_ID missing)",
        )
    try:
        url = f"https://oauth2.googleapis.com/tokeninfo?id_token={data.credential}"
        with urllib.request.urlopen(url, timeout=10) as res:
            info = json.loads(res.read())
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Google token")
    if info.get("aud") != GOOGLE_CLIENT_ID or info.get("email_verified") not in ("true", True):
        raise HTTPException(status_code=401, detail="Google account could not be verified")

    email = info["email"].lower()
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        user = models.User(
            name=info.get("name", email.split("@")[0]),
            email=email,
            phone="",
            password_hash=None,
            auth_provider="google",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return _token_out(user)


@router.get("/me", response_model=schemas.UserOut)
def me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=schemas.UserOut)
def update_me(
    data: schemas.UserUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.name = data.name.strip()
    current_user.phone = data.phone.strip()
    current_user.address = data.address.strip()
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/my-orders", response_model=list[schemas.OrderOut])
def my_orders(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Order)
        .filter(models.Order.user_id == current_user.id)
        .order_by(models.Order.id.desc())
        .all()
    )
