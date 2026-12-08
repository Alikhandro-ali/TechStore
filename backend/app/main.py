import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy import Integer, String, ForeignKey, Text, update
from pydantic import BaseModel, Field
import hashlib, secrets, hmac, json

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
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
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

class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(200))

class LoginSession(Base):
    __tablename__ = "login_sessions"
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    expires: Mapped[int] = mapped_column(Integer)

class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    total: Mapped[int] = mapped_column(Integer)
    lines: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(30), default="pending")

class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(min_length=8, max_length=128)

def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000).hex()

@app.post("/api/register", status_code=201)
def register(data: Credentials):
    from sqlalchemy.exc import IntegrityError
    salt = secrets.token_hex(16)
    with Session(engine) as db:
        db.add(Account(email=data.email.lower(), password_hash=salt+":"+password_hash(data.password,salt)))
        try:
            db.commit()
        except IntegrityError:
            raise HTTPException(409,"Email already registered")
    return {"status":"registered"}

@app.post("/api/login")
def login(data: Credentials):
    import time
    with Session(engine) as db:
        account = db.scalar(select(Account).where(Account.email==data.email.lower()))
        if not account:
            raise HTTPException(401,"Invalid credentials")
        salt, expected = account.password_hash.split(":")
        if not hmac.compare_digest(expected,password_hash(data.password,salt)):
            raise HTTPException(401,"Invalid credentials")
        token = secrets.token_urlsafe(32)
        db.add(LoginSession(token_hash=hashlib.sha256(token.encode()).hexdigest(),account_id=account.id,expires=int(time.time())+3600))
        db.commit()
        return {"token":token}

def current_account(db, authorization):
    import time
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401,"Login required")
    session = db.get(LoginSession,hashlib.sha256(authorization[7:].encode()).hexdigest())
    if not session or session.expires <= int(time.time()):
        raise HTTPException(401,"Session expired")
    return session.account_id

class CartLine(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=100)

class Checkout(BaseModel):
    items: list[CartLine] = Field(min_length=1,max_length=100)

@app.post("/api/orders", status_code=201)
def checkout(data: Checkout, authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        account_id = current_account(db,authorization)
        quantities = {}
        for line in data.items:
            quantities[line.product_id] = quantities.get(line.product_id,0)+line.quantity
        total, lines = 0, []
        for pid, qty in sorted(quantities.items()):
            result = db.execute(update(Product).where(Product.id==pid,Product.stock>=qty).values(stock=Product.stock-qty))
            if result.rowcount != 1:
                raise HTTPException(409,"Insufficient stock or unknown product")
            product = db.get(Product,pid)
            total += product.price_kzt*qty
            lines.append({"product_id":pid,"name":product.name,"quantity":qty,"price_kzt":product.price_kzt})
        order = Order(account_id=account_id,total=total,lines=json.dumps(lines,ensure_ascii=False))
        db.add(order)
        db.commit()
        return {"id":order.id,"total":total,"status":order.status}

@app.get("/api/orders")
def orders(authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        account_id = current_account(db,authorization)
        return [{"id":o.id,"total":o.total,"status":o.status,"items":json.loads(o.lines)} for o in db.scalars(select(Order).where(Order.account_id==account_id).order_by(Order.id.desc()))]

@app.post("/api/logout")
def logout(authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        current_account(db,authorization)
        db.delete(db.get(LoginSession,hashlib.sha256(authorization[7:].encode()).hexdigest()))
        db.commit()
    return {"status":"ok"}
