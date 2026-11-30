"""Admin management: categories and registered customers.

Everything here is behind the admin token (X-Admin-Token header), the
same protection as product/order management.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import require_admin
from ..database import get_db

router = APIRouter(prefix="/api/admin", tags=["admin-manage"])


def _category_out(db: Session, category: models.Category) -> dict:
    count = (
        db.query(models.Product)
        .filter(models.Product.category == category.name)
        .count()
    )
    return {"id": category.id, "name": category.name, "product_count": count}


# ---------- Categories ----------
@router.get(
    "/categories",
    response_model=List[schemas.CategoryOut],
    dependencies=[Depends(require_admin)],
)
def list_categories_admin(db: Session = Depends(get_db)):
    rows = db.query(models.Category).order_by(models.Category.name).all()
    return [_category_out(db, c) for c in rows]


@router.post(
    "/categories",
    response_model=schemas.CategoryOut,
    dependencies=[Depends(require_admin)],
)
def create_category(data: schemas.CategoryIn, db: Session = Depends(get_db)):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Category name is empty")
    exists = db.query(models.Category).filter(models.Category.name == name).first()
    if exists:
        raise HTTPException(status_code=400, detail="This category already exists")
    category = models.Category(name=name)
    db.add(category)
    db.commit()
    db.refresh(category)
    return _category_out(db, category)


@router.put(
    "/categories/{category_id}",
    response_model=schemas.CategoryOut,
    dependencies=[Depends(require_admin)],
)
def rename_category(category_id: int, data: schemas.CategoryIn, db: Session = Depends(get_db)):
    category = db.query(models.Category).filter(models.Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    new_name = data.name.strip()
    if not new_name:
        raise HTTPException(status_code=400, detail="Category name is empty")
    clash = (
        db.query(models.Category)
        .filter(models.Category.name == new_name, models.Category.id != category_id)
        .first()
    )
    if clash:
        raise HTTPException(status_code=400, detail="This category already exists")
    old_name = category.name
    category.name = new_name
    if old_name != new_name:
        # Products store the category name — rename it there too
        db.query(models.Product).filter(models.Product.category == old_name).update(
            {"category": new_name}
        )
    db.commit()
    db.refresh(category)
    return _category_out(db, category)


@router.delete("/categories/{category_id}", dependencies=[Depends(require_admin)])
def delete_category(category_id: int, db: Session = Depends(get_db)):
    category = db.query(models.Category).filter(models.Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    in_use = (
        db.query(models.Product)
        .filter(models.Product.category == category.name)
        .count()
    )
    if in_use:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete: {in_use} product(s) use this category",
        )
    db.delete(category)
    db.commit()
    return {"ok": True}


# ---------- Customers (registered users) ----------
@router.get(
    "/users",
    response_model=List[schemas.AdminUserOut],
    dependencies=[Depends(require_admin)],
)
def list_users_admin(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.id.desc()).all()
    result = []
    for user in users:
        order_count = (
            db.query(models.Order).filter(models.Order.user_id == user.id).count()
        )
        result.append(
            {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "phone": user.phone or "",
                "address": user.address or "",
                "auth_provider": user.auth_provider,
                "created_at": user.created_at,
                "order_count": order_count,
            }
        )
    return result


@router.delete("/users/{user_id}", dependencies=[Depends(require_admin)])
def delete_user_admin(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # Keep the order history (it is the shop's sales record) — just detach it
    db.query(models.Order).filter(models.Order.user_id == user_id).update(
        {"user_id": None}
    )
    db.delete(user)
    db.commit()
    return {"ok": True}
