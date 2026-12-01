from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .database import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name_en = Column(String(200), nullable=False)
    name_bn = Column(String(200), nullable=False, default="")
    description_en = Column(Text, nullable=False, default="")
    description_bn = Column(Text, nullable=False, default="")
    price = Column(Float, nullable=False)  # in BDT
    old_price = Column(Float, nullable=True)  # before discount, optional
    category = Column(String(100), nullable=False, default="General", index=True)
    # Search words in English, Bangla and mixed/transliterated forms,
    # so search finds this product no matter what language the visitor types in.
    keywords = Column(Text, nullable=False, default="")
    image_url = Column(String(500), nullable=False, default="")
    stock = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)


class Category(Base):
    """Shop categories, managed from the admin panel. Products keep the
    category NAME as a string (simple + search-friendly); renaming a
    category rewrites the name on its products."""

    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    email = Column(String(200), nullable=False, unique=True, index=True)
    phone = Column(String(50), nullable=False, default="")
    address = Column(Text, nullable=False, default="")
    password_hash = Column(String(300), nullable=True)  # empty for Google-only accounts
    auth_provider = Column(String(20), nullable=False, default="email")  # email | google
    created_at = Column(DateTime, default=datetime.utcnow)


class VerificationCode(Base):
    """One-time email codes, used for the admin login (2FA)."""

    __tablename__ = "verification_codes"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(200), nullable=False, index=True)
    code_hash = Column(String(100), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    used = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # set when ordered while logged in
    customer_name = Column(String(200), nullable=False)
    phone = Column(String(50), nullable=False)
    address = Column(Text, nullable=False)
    payment_method = Column(String(50), nullable=False, default="cod")  # cod | bkash | rocket | nagad
    payment_number = Column(String(50), nullable=True)  # sender number for bkash/nagad
    # Daraz-style delivery information
    building = Column(String(300), nullable=False, default="")    # house / floor / street
    landmark = Column(String(300), nullable=False, default="")    # colony / suburb / locality
    region = Column(String(100), nullable=False, default="")
    city = Column(String(100), nullable=False, default="")
    area = Column(String(100), nullable=False, default="")
    delivery_label = Column(String(20), nullable=False, default="home")  # home | office
    delivery_fee = Column(Float, nullable=False, default=0)
    discount = Column(Float, nullable=False, default=0)
    voucher_code = Column(String(50), nullable=True)
    total = Column(Float, nullable=False)
    status = Column(String(50), nullable=False, default="pending", index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)  # snapshot at order time
    price = Column(Float, nullable=False)  # snapshot at order time
    quantity = Column(Integer, nullable=False, default=1)

    order = relationship("Order", back_populates="items")


class SiteSetting(Base):
    """Tiny key-value store for shop-wide settings the owner can change
    from the admin panel (currently: the announcement bar)."""

    __tablename__ = "settings"

    key = Column(String(100), primary_key=True)
    value = Column(String, nullable=False, default="")
