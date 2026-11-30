from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import decode_token, require_admin
from ..database import get_db

router = APIRouter(prefix="/api/orders", tags=["orders"])


def _optional_user_id(authorization: str) -> Optional[int]:
    """If the customer is logged in, attach the order to their profile."""
    if authorization.startswith("Bearer "):
        payload = decode_token(authorization.removeprefix("Bearer ").strip())
        if payload:
            return payload.get("sub")
    return None

VALID_STATUSES = ["pending", "confirmed", "delivered", "cancelled"]

# Delivery fee by region (Daraz-style): Dhaka 60, everywhere else 120.
def delivery_fee_for(region: str) -> float:
    return 60.0 if (region or "").strip().lower().startswith("dhaka") else 120.0


# Voucher codes: code -> percent off the items total.
VOUCHERS = {"WELCOME10": 10}


@router.post("", response_model=schemas.OrderOut)
def create_order(
    data: schemas.OrderCreate,
    authorization: str = Header(default=""),
    db: Session = Depends(get_db),
):
    if not data.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = 0.0
    fee = delivery_fee_for(data.region)
    order = models.Order(
        user_id=_optional_user_id(authorization),
        customer_name=data.customer_name,
        phone=data.phone,
        address=data.address,
        building=data.building,
        landmark=data.landmark,
        region=data.region,
        city=data.city,
        area=data.area,
        delivery_label=data.delivery_label,
        delivery_fee=fee,
        voucher_code=(data.voucher_code or "").strip().upper() or None,
        payment_method=data.payment_method,
        payment_number=data.payment_number,
        total=0,
    )
    db.add(order)
    db.flush()  # get order.id before adding items

    for item in data.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            db.rollback()
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        if product.stock < item.quantity:
            db.rollback()
            raise HTTPException(status_code=400, detail=f"Not enough stock for {product.name_en}")
        product.stock -= item.quantity
        total += product.price * item.quantity
        db.add(
            models.OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name_en,
                price=product.price,
                quantity=item.quantity,
            )
        )

    pct = VOUCHERS.get(order.voucher_code or "", 0)
    order.discount = round(total * pct / 100, 2)
    order.total = total - order.discount + fee
    db.commit()
    db.refresh(order)
    return order


@router.get("", response_model=List[schemas.OrderOut], dependencies=[Depends(require_admin)])
def list_orders(db: Session = Depends(get_db)):
    return db.query(models.Order).order_by(models.Order.id.desc()).all()


@router.put("/{order_id}/status", response_model=schemas.OrderOut, dependencies=[Depends(require_admin)])
def update_order_status(order_id: int, data: schemas.OrderStatusUpdate, db: Session = Depends(get_db)):
    if data.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = data.status
    db.commit()
    db.refresh(order)
    return order
