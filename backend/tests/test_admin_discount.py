from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app

def test_admin_discount_and_checkout(monkeypatch):
    email=f"{uuid4().hex}@example.com"
    password="AdminTest123!"
    monkeypatch.setenv("ADMIN_EMAIL",email)
    monkeypatch.setenv("ADMIN_PASSWORD",password)
    with TestClient(app) as client:
        assert client.post("/api/register",json={"email":email,"password":"WrongPassword123"}).status_code==403
        creds={"email":email,"password":password}
        assert client.post("/api/register",json=creds).status_code==201
        token=client.post("/api/login",json=creds).json()["token"]
        headers={"Authorization":f"Bearer {token}"}
        response=client.post("/api/admin/products",headers=headers,json={"name":"Test discount "+uuid4().hex,"category":"SSD","price_kzt":10000,"stock":3})
        assert response.status_code==201
        pid=response.json()["id"]
        assert client.put(f"/api/admin/products/{pid}/discount",headers=headers,json={"percent":101}).status_code==422
        assert client.put(f"/api/admin/products/{pid}/discount",headers=headers,json={"percent":15}).status_code==200
        p=next(p for p in client.get("/api/products").json() if p["id"]==pid)
        assert p["original_price"]==10000 and p["price_kzt"]==8500
        order=client.post("/api/orders",headers=headers,json={"items":[{"product_id":pid,"quantity":2}]})
        assert order.status_code==201 and order.json()["total"]==17000
        assert client.get("/api/admin/stats",headers=headers).status_code==200
        monkeypatch.setenv("ADMIN_PASSWORD","DifferentPassword123")
        assert client.get("/api/admin/orders",headers=headers).status_code==403
