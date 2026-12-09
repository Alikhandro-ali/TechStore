# 12 — ЖИ компоненті бар жобалар / Оценка ИИ

## Файлы и результаты

- [ADR-002](../../docs/adr/ADR-002-ai-experiment.md) — `docs/adr/ADR-002-ai-experiment.md`
- [30 эталонных примеров](../../scripts/evals/support.json) — `scripts/evals/support.json`
- [Скрипт оценки](../../scripts/evaluate.py) — `scripts/evaluate.py`
- [Workflow](../../.github/workflows/ai-eval.yml) — `.github/workflows/ai-eval.yml`
- [Запуски](https://github.com/Alikhandro-ali/TechStore/actions/workflows/ai-eval.yml)

[← Все лабораторные](../README.md)

## Интеграция в TechStore

Локальная демонстрация использует модель qwen2.5:1.5b и категории account, catalog и order из эксперимента. Виджет отправляет вопрос на POST /api/support/ask, FastAPI передаёт его в Ollama. Запуск и проверка описаны в [README проекта](../../README.md#docker-и-ии-помощник).
