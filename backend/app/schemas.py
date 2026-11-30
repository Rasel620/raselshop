from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


# ---------- Products ----------
class ProductBase(BaseModel):
    name_en: str
    name_bn: str = ""
    description_en: str = ""
    description_bn: str = ""
    price: float = Field(gt=0)
    old_price: Optional[float] = None
    category: str = "General"
    keywords: str = ""
    image_url: str = ""
    stock: int = 0


class ProductCreate(ProductBase):
    pass


class ProductUpdate(ProductBase):
    pass


class ProductOut(ProductBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ---------- Orders ----------
class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


class OrderItemOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    price: float
    quantity: int

    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    customer_name: str
    phone: str
    address: str
    building: str = ""
    landmark: str = ""
    region: str = ""
    city: str = ""
    area: str = ""
    delivery_label: str = "home"  # home | office
    voucher_code: Optional[str] = None
    payment_method: str = "cod"  # cod | bkash | rocket | nagad
    payment_number: Optional[str] = None
    items: List[OrderItemIn]


class OrderOut(BaseModel):
    id: int
    customer_name: str
    phone: str
    address: str
    building: str = ""
    landmark: str = ""
    region: str = ""
    city: str = ""
    area: str = ""
    delivery_label: str = "home"
    delivery_fee: float = 0
    discount: float = 0
    voucher_code: Optional[str] = None
    payment_method: str
    payment_number: Optional[str] = None
    total: float
    status: str
    created_at: Optional[datetime] = None
    items: List[OrderItemOut] = []

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    status: str  # pending | confirmed | delivered | cancelled


# ---------- User accounts ----------
class UserRegister(BaseModel):
    name: str
    email: str
    phone: str = ""
    password: str = Field(min_length=6)


class UserLogin(BaseModel):
    email: str
    password: str


class GoogleAuthIn(BaseModel):
    credential: str  # Google ID token from the "Continue with Google" button


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    phone: str = ""
    address: str = ""
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    name: str
    phone: str = ""
    address: str = ""


class TokenOut(BaseModel):
    token: str
    user: UserOut


# ---------- Admin (email + password, then an email verification code) ----------
class AdminLogin(BaseModel):
    email: str
    password: str


class AdminCodeSent(BaseModel):
    code_sent: bool
    # Only returned when email (SMTP) is not configured yet, so the owner can
    # still test the login locally. Never returned in real use with SMTP on.
    dev_code: Optional[str] = None


class AdminVerify(BaseModel):
    email: str
    code: str


class AdminLoginOut(BaseModel):
    token: str


# ---------- Admin management (categories + customers) ----------
class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class CategoryOut(BaseModel):
    id: int
    name: str
    product_count: int = 0

    class Config:
        from_attributes = True


class AdminUserOut(BaseModel):
    id: int
    name: str
    email: str
    phone: str = ""
    address: str = ""
    auth_provider: str = "email"
    created_at: Optional[datetime] = None
    order_count: int = 0

    class Config:
        from_attributes = True
