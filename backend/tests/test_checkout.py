from uuid import uuid4
from fastapi.testclient import TestClient
from app.main import app

def test_checkout_and_permissions():
    with TestClient(app) as client:
        credentials={"email":f"{uuid4().hex}@example.com","password":"TestPassword123"}
        assert client.post("/api/register",json=credentials).status_code==201
        assert client.post("/api/register",json=credentials).status_code==409
        assert client.post("/api/login",json={**credentials,"password":"incorrect123"}).status_code==401
        token=client.post("/api/login",json=credentials).json()["token"]
        headers={"Authorization":f"Bearer {token}"}
        assert client.get("/api/admin/orders",headers=headers).status_code==403
        assert client.get("/api/orders").status_code==401
        p=next(p for p in client.get("/api/products").json() if p["stock"]>0)
        body={"items":[{"product_id":p["id"],"quantity":1}]}
        assert client.post("/api/orders",json=body).status_code==401
        response=client.post("/api/orders",json=body,headers=headers)
        assert response.status_code==201
        assert response.json()["total"]==p["price_kzt"]
        assert client.get("/api/orders",headers=headers).json()[0]["id"]==response.json()["id"]
        after=next(x for x in client.get("/api/products").json() if x["id"]==p["id"])
        assert after["stock"]==p["stock"]-1
        assert client.post("/api/orders",headers=headers,json={"items":[{"product_id":999999,"quantity":1}]}).status_code==409
        assert client.post("/api/logout",headers=headers).status_code==200
        assert client.get("/api/orders",headers=headers).status_code==401
