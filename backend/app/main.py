import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy import Integer, String

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./techstore.db")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)

class Base(DeclarativeBase):
    pass

class Product(Base):
    __tablename__ = "products"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(150))
    category: Mapped[str] = mapped_column(String(80))
    price_kzt: Mapped[int] = mapped_column(Integer)
    stock: Mapped[int] = mapped_column(Integer, default=0)

SEED_PRODUCTS = [
    ("AMD Ryzen 5 7600", "Процессоры", 105000, 12),
    ("Intel Core i5-14600KF", "Процессоры", 139000, 8),
    ("NVIDIA GeForce RTX 4060 8GB", "Видеокарты", 185000, 5),
    ("Kingston Fury Beast 32GB DDR5", "Оперативная память", 58000, 20),
    ("Samsung 990 EVO 1TB", "SSD", 49000, 14),
    ("MSI B650 Gaming Plus WiFi", "Материнские платы", 109000, 6),
]

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        if db.scalar(select(Product.id).limit(1)) is None:
            db.add_all(Product(name=n, category=c, price_kzt=p, stock=s) for n, c, p, s in SEED_PRODUCTS)
            db.commit()
    yield

app = FastAPI(title="TechStore API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.get("/api/products")
def products():
    with Session(engine) as db:
        result = db.scalars(select(Product).order_by(Product.id)).all()
        return [
            {"id": p.id, "name": p.name, "category": p.category, "price_kzt": p.price_kzt, "stock": p.stock}
            for p in result
        ]
