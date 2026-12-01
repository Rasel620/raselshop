"""Shop-wide settings the owner controls from the admin panel.

Currently just the announcement bar: a dismissible notice/offer strip
shown above the header. Customers close it with the X button; when the
owner changes the text, it appears again for everyone.
"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .. import models
from ..auth import require_admin
from ..database import get_db

router = APIRouter(tags=["settings"])

KEYS = ("announcement_enabled", "announcement_en", "announcement_bn")


def _read(db: Session) -> dict:
    rows = {
        row.key: row.value
        for row in db.query(models.SiteSetting).filter(models.SiteSetting.key.in_(KEYS)).all()
    }
    return {
        "enabled": rows.get("announcement_enabled", "1") == "1",
        "text_en": rows.get("announcement_en", ""),
        "text_bn": rows.get("announcement_bn", ""),
    }


@router.get("/api/settings/announcement")
def get_announcement(db: Session = Depends(get_db)):
    return _read(db)


class AnnouncementIn(BaseModel):
    enabled: bool
    text_en: str = ""
    text_bn: str = ""


@router.put("/api/admin/settings/announcement")
def update_announcement(
    data: AnnouncementIn,
    db: Session = Depends(get_db),
    _admin: str = Depends(require_admin),
):
    values = {
        "announcement_enabled": "1" if data.enabled else "0",
        "announcement_en": data.text_en.strip()[:300],
        "announcement_bn": data.text_bn.strip()[:300],
    }
    for key, value in values.items():
        row = db.query(models.SiteSetting).filter(models.SiteSetting.key == key).first()
        if row is None:
            db.add(models.SiteSetting(key=key, value=value))
        else:
            row.value = value
    db.commit()
    return _read(db)
