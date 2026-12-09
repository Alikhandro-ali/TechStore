import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy import Integer, String, ForeignKey, Text, update
from pydantic import BaseModel, Field
import hashlib, secrets, hmac, json

from .support import router as support_router

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./techstore.db")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)

class Base(DeclarativeBase):
    pass

class Discount(Base):
    __tablename__ = "discounts"
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), primary_key=True)
    percent: Mapped[int] = mapped_column(Integer)

def effective_price(db, product):
    discount = db.get(Discount, product.id)
    return product.price_kzt * (100 - (discount.percent if discount else 0)) // 100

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
    ("MSI PRO B760M-A WIFI DDR4", "Материнские платы", 89000, 7),
    ("Corsair Vengeance 16GB DDR4", "Оперативная память", 26000, 12),
    ("Seagate Barracuda 2TB", "HDD", 32000, 10),
    ("Corsair RM750e", "Блоки питания", 62000, 8),
    ("DeepCool AK400", "Охлаждение", 18000, 15),
    ("DeepCool CH560", "Корпуса", 45000, 6),
    ("Logitech G502 HERO", "Периферия", 29000, 9),
    ("AMD Radeon RX 7800 XT", "Видеокарты", 299000, 0),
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
app.include_router(support_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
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
            {"id": p.id, "name": p.name, "category": p.category, "price_kzt": effective_price(db,p), "original_price": p.price_kzt, "stock": p.stock}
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
    admin_email = os.getenv("ADMIN_EMAIL","").strip().lower()
    if admin_email and data.email.lower()==admin_email:
        admin_password=os.getenv("ADMIN_PASSWORD","")
        if not admin_password or not hmac.compare_digest(data.password.encode(),admin_password.encode()):
            raise HTTPException(403,"Reserved account")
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
            price = effective_price(db,product)
            total += price*qty
            lines.append({"product_id":pid,"name":product.name,"quantity":qty,"price_kzt":price})
        order = Order(account_id=account_id,total=total,lines=json.dumps(lines,ensure_ascii=False))
        db.add(order)
        db.commit()
        return {"id":order.id,"total":total,"status":order.status,"items":lines}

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

def require_admin(db, authorization):
    account = db.get(Account,current_account(db,authorization))
    admin_email = os.getenv("ADMIN_EMAIL","").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD","")
    salt, expected = account.password_hash.split(":")
    if not admin_email or account.email != admin_email or not admin_password or not hmac.compare_digest(expected,password_hash(admin_password,salt)):
        raise HTTPException(403,"Admin access required")
    return account

class ProductInput(BaseModel):
    name: str = Field(min_length=1,max_length=150)
    category: str = Field(min_length=1,max_length=80)
    price_kzt: int = Field(gt=0,le=100000000)
    stock: int = Field(ge=0,le=1000000)

@app.get("/api/admin/orders")
def admin_orders(authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        return [{"id":o.id,"account_id":o.account_id,"total":o.total,"status":o.status,"items":json.loads(o.lines)} for o in db.scalars(select(Order).order_by(Order.id.desc()))]

@app.post("/api/admin/products",status_code=201)
def create_product(data: ProductInput, authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        product=Product(**data.model_dump())
        db.add(product)
        db.commit()
        return {"id":product.id}

@app.put("/api/admin/products/{pid}")
def edit_product(pid:int,data:ProductInput,authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        product=db.get(Product,pid)
        if not product:
            raise HTTPException(404,"Product not found")
        for key,value in data.model_dump().items():
            setattr(product,key,value)
        db.commit()
        return {"id":pid}

class OrderStatus(BaseModel):
    status: str = Field(pattern="^(pending|processing|completed)$")

@app.patch("/api/admin/orders/{oid}")
def edit_order(oid:int,data:OrderStatus,authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        order=db.get(Order,oid)
        if not order:
            raise HTTPException(404,"Order not found")
        order.status=data.status
        db.commit()
        return {"id":oid,"status":order.status}

@app.get("/api/admin/customers")
def admin_customers(authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        return [{"id":a.id,"email":a.email} for a in db.scalars(select(Account).order_by(Account.id))]

@app.get("/api/admin/stats")
def admin_stats(authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        orders=list(db.scalars(select(Order)))
        products=list(db.scalars(select(Product)))
        return {"orders":len(orders),"completed":sum(o.status=="completed" for o in orders),"completed_value":sum(o.total for o in orders if o.status=="completed"),"products":len(products),"low_stock":sum(p.stock<=3 for p in products),"customers":len(list(db.scalars(select(Account.id))))}

class DiscountInput(BaseModel):
    percent: int = Field(ge=0,le=90)

@app.put("/api/admin/products/{pid}/discount")
def set_discount(pid:int,data:DiscountInput,authorization: str | None = Header(default=None)):
    with Session(engine) as db:
        require_admin(db,authorization)
        if not db.get(Product,pid):
            raise HTTPException(404,"Product not found")
        db.merge(Discount(product_id=pid,percent=data.percent))
        db.commit()
        return {"product_id":pid,"percent":data.percent}
