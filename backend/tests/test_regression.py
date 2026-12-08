from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app, engine, LoginSession
from sqlalchemy.orm import Session
import hashlib

def test_registration_checkout_rollback_and_session():
    with TestClient(app) as client:
        assert client.post("/api/register",json={"email":"bad","password":"123"}).status_code==422
        creds={"email":f"{uuid4().hex}@example.com","password":"TestPassword123"}
        assert client.post("/api/register",json=creds).status_code==201
        token=client.post("/api/login",json=creds).json()["token"]
        headers={"Authorization":f"Bearer {token}"}
        p=next(p for p in client.get("/api/products").json() if p["stock"]>0)
        response=client.post("/api/orders",headers=headers,json={"items":[{"product_id":p["id"],"quantity":1},{"product_id":999999,"quantity":1}]})
        assert response.status_code==409
        assert next(x for x in client.get("/api/products").json() if x["id"]==p["id"])["stock"]==p["stock"]
        assert client.get("/api/orders",headers=headers).json()==[]
        assert client.get("/api/orders",headers={"Authorization":"Bearer invalid"}).status_code==401
        with Session(engine) as db:
            session=db.get(LoginSession,hashlib.sha256(token.encode()).hexdigest())
            session.expires=0
            db.commit()
        assert client.get("/api/orders",headers=headers).status_code==401
