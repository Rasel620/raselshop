import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, SessionLocal, engine
from .routers import admin_auth, admin_manage, auth_users, orders, products, settings
from .seed import seed_categories, seed_products, seed_settings

Base.metadata.create_all(bind=engine)

app = FastAPI(title="RaselShop API", version="1.0.0")

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        seed_products(db)
        seed_categories(db)
        seed_settings(db)
    finally:
        db.close()


@app.get("/health")
def health():
    return {"ok": True}


app.include_router(products.router)
app.include_router(orders.router)
app.include_router(auth_users.router)
app.include_router(admin_auth.router)
app.include_router(admin_manage.router)
app.include_router(settings.router)
