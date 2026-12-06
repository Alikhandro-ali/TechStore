from fastapi.testclient import TestClient
from app.main import app

def test_health():
    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

def test_products():
    with TestClient(app) as client:
        response = client.get("/api/products")
        assert response.status_code == 200
        assert len(response.json()) >= 1
        assert all(product["price_kzt"] > 0 for product in response.json())
