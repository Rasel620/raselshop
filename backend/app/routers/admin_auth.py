import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_TOKEN, hash_code, require_admin
from ..database import get_db
from ..mailer import email_configured, send_verification_code

router = APIRouter(prefix="/api/admin", tags=["admin"])

CODE_EXPIRE_MINUTES = 10
MAX_ATTEMPTS = 5


@router.post("/login", response_model=schemas.AdminCodeSent)
def admin_login(data: schemas.AdminLogin, db: Session = Depends(get_db)):
    """Step 1: email + password. If correct, a 6-digit code is emailed."""
    if data.email.strip().lower() != ADMIN_EMAIL.lower() or data.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Wrong email or password")

    # Invalidate any earlier unused codes for this email
    db.query(models.VerificationCode).filter(
        models.VerificationCode.email == ADMIN_EMAIL,
        models.VerificationCode.used == False,  # noqa: E712
    ).update({"used": True})

    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(
        models.VerificationCode(
            email=ADMIN_EMAIL,
            code_hash=hash_code(code),
            expires_at=datetime.utcnow() + timedelta(minutes=CODE_EXPIRE_MINUTES),
        )
    )
    db.commit()

    sent = False
    try:
        sent = send_verification_code(ADMIN_EMAIL, code)
    except Exception:
        sent = False

    # Without SMTP configured (local testing), return the code in the reply
    # so the owner is never locked out. With SMTP on, it only goes by email.
    dev_code = None if email_configured() else code
    return {"code_sent": sent, "dev_code": dev_code}


@router.post("/verify", response_model=schemas.AdminLoginOut)
def admin_verify(data: schemas.AdminVerify, db: Session = Depends(get_db)):
    """Step 2: the email code. Only a correct, fresh code logs the admin in."""
    if data.email.strip().lower() != ADMIN_EMAIL.lower():
        raise HTTPException(status_code=401, detail="Wrong email")

    record = (
        db.query(models.VerificationCode)
        .filter(
            models.VerificationCode.email == ADMIN_EMAIL,
            models.VerificationCode.used == False,  # noqa: E712
        )
        .order_by(models.VerificationCode.id.desc())
        .first()
    )
    if not record:
        raise HTTPException(status_code=401, detail="No code was sent — log in again")
    if record.expires_at < datetime.utcnow():
        raise HTTPException(status_code=401, detail="Code expired — log in again")
    if record.attempts >= MAX_ATTEMPTS:
        raise HTTPException(status_code=401, detail="Too many wrong tries — log in again")

    record.attempts += 1
    if hash_code(data.code.strip()) != record.code_hash:
        db.commit()
        raise HTTPException(status_code=401, detail="Wrong code")

    record.used = True
    db.commit()
    return {"token": ADMIN_TOKEN}


@router.get("/profile", dependencies=[Depends(require_admin)])
def admin_profile(db: Session = Depends(get_db)):
    """Admin profile + shop overview for the admin dashboard."""
    orders = db.query(models.Order).all()
    products = db.query(models.Product).all()
    return {
        "email": ADMIN_EMAIL,
        "shop_name": "RaselShop",
        "total_products": len(products),
        "total_customers": db.query(models.User).count(),
        "total_orders": len(orders),
        "pending_orders": sum(1 for o in orders if o.status == "pending"),
        "total_revenue": sum(o.total for o in orders if o.status != "cancelled"),
        "low_stock": [
            {"id": p.id, "name": p.name_en, "stock": p.stock}
            for p in products
            if p.stock < 5
        ],
    }
