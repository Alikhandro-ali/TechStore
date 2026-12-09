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

## Структура репозитория

| Папка или файл | Назначение |
|---|---|
| [frontend/src/pages](frontend/src/pages) | Каталог, аккаунт и админ-панель |
| [frontend/src/SupportBot.jsx](frontend/src/SupportBot.jsx) | Виджет поддержки |
| [frontend/public](frontend/public) | Изображения товаров и фон |
| [backend/app](backend/app) | FastAPI, каталог, сессии, заказы, администрирование и интеграция Ollama |
| [backend/tests](backend/tests) | Проверки API |
| [labs](labs) | Материалы лабораторных работ |
| [scripts](scripts) | Оценка модели и отчёты по задачам |
| [docs](docs) | Архитектура, релизы и инструкции |
| [compose.yaml](compose.yaml), [compose.ai.yaml](compose.ai.yaml) | Магазин с PostgreSQL и опциональная локальная Ollama |

## Docker и ИИ-помощник

Скопируйте .env.example в .env и задайте POSTGRES_PASSWORD. Чтобы создать аккаунт администратора, задайте ADMIN_EMAIL и ADMIN_PASSWORD, запустите магазин и зарегистрируйтесь с этими данными на странице аккаунта.

```powershell
docker compose -f compose.yaml -f compose.ai.yaml --profile ai-pm up -d --build
docker compose -f compose.yaml -f compose.ai.yaml --profile ai-pm exec ollama ollama pull qwen2.5:1.5b
```

Если на компьютере есть compose.override.yaml, передайте -f compose.override.yaml после -f compose.yaml в обеих командах.

Каталог открывается по адресу http://localhost:5173/catalog, личный кабинет по /account, корзина по /cart, админ-панель по /admin. Чтобы проверить интеграцию лабораторной № 12, откройте «ИИ-помощник» и спросите «Как оформить заказ?». Ollama определяет тематику и формулирует ответ по правилам учебного магазина. Бот получает только введённый вопрос и общую справку.

Фото фона — [Jack B, Unsplash](https://unsplash.com/photos/fewhfXbCUzI).

## Как ИИ подключён к сайту и отчётам

### Лабораторная № 12 — помощник покупателя

1. Виджет [SupportBot.jsx](frontend/src/SupportBot.jsx) подключён в [main.jsx](frontend/src/main.jsx). Он передаёт вопрос, язык интерфейса и предыдущий вопрос на POST /api/support/ask.
2. [support.py](backend/app/support.py) обрабатывает запрос. Базовый сценарий сборки ПК использует проверенные ответы на русском и казахском. Для остальных вопросов FastAPI вызывает Ollama по /api/generate. Темы из лабораторной № 12 — аккаунт, каталог и заказы.
3. В [compose.ai.yaml](compose.ai.yaml) backend обращается к Ollama по адресу http://ollama:11434 внутри сети Docker. Модель по умолчанию — qwen2.5:1.5b.
4. [evaluate.py](scripts/evaluate.py) и [support.json](scripts/evals/support.json) содержат отдельный эксперимент по классификации обращений. Его метрики оценивают выбор категории обращения.

Для демонстрации откройте «ИИ-помощник», спросите «Как оформить заказ?» и покажите ответ. Затем спросите «Помоги собрать ПК» и отправьте «Для игр», чтобы показать, как бот учитывает предыдущий вопрос и открывает путь к конфигуратору.

### Лабораторная № 13 — статус-отчёт и советы для проекта

[status_report.py](scripts/status_report.py) получает задачи через GitHub API, используя [metrics.py](scripts/metrics.py). Скрипт передаёт Ollama только номера задач и сведения о двух недельных периодах вместе с [промптом отчёта](scripts/status-prompt.txt). На компьютере скрипт подключается к Ollama по http://127.0.0.1:11434.

```powershell
# Получить свежую выгрузку и сформировать отчёт
python scripts/status_report.py --output-dir ai-report

# Повторить генерацию на сохранённой выгрузке при лимите GitHub API
python scripts/status_report.py --output-dir ai-report --facts-file ai-report/status-facts.json

# Получить советы Ollama по проекту
python scripts/status_report.py --output-dir ai-report --facts-file ai-report/status-facts.json --advice
```

| Файл в ai-report | Содержимое |
|---|---|
| status-facts.json | Номера задач, даты периодов и открытые задачи на момент выгрузки |
| status-report.md | Читаемый статус-отчёт с числами из выгрузки |
| status-ai-draft.md | Ответ Ollama для сверки с исходными фактами |
| verification.md | Инструкция по сверке ответа |
| project-advice.md | Советы Ollama, созданные в режиме --advice |

[GitHub Actions](.github/workflows/status-report.yml) запускает статус-отчёт по расписанию и вручную из Actions → AI weekly status report. Файлы можно скачать в разделе Artifacts соответствующего запуска. [Материалы лабораторной № 13](labs/13-ai-pm/README.md).
