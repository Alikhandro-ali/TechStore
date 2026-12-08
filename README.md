# TechStore

Интернет-магазин компьютерных комплектующих — учебный IT-проект.

## Команда
| Участник | Роль |
|---|---|
| Туленов Мухаммедали | Project Manager, Backend Developer |
| Максат Мирас | Frontend Developer |
| Сапабек Аян | UI/UX Designer, QA Engineer |

## Стек
- Backend: Python, FastAPI, SQLAlchemy, PostgreSQL
- Frontend: React, Vite
- Тестирование: pytest
- CI: GitHub Actions

## Локальный запуск
Требуются Python 3.11+ и Node.js 20+.

### Backend
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API: http://127.0.0.1:8000/docs

По умолчанию для учебного локального запуска используется SQLite. Для PostgreSQL задайте DATABASE_URL в переменных окружения.

### Frontend
Откройте вторую консоль:
```bash
cd frontend
npm install
npm run dev
```
Сайт: http://localhost:5173

## Текущее состояние
Реализованы каталог, корзина, регистрация, вход, оформление и история заказов, администрирование, конфигуратор ПК и переключение RU/KZ. Учебный магазин без онлайн-оплаты. Backend CI и браузерная проверка регистрации и заказа прошли успешно; запуск на конкретном компьютере отдельно не подтверждён.

## Лабораторные работы
[**Открыть папку labs — №1–14**](labs/README.md). В каждой папке — ссылки на соответствующий код, артефакты и статус выполнения. Word-файлы не изменены.
