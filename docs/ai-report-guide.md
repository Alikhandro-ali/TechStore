# 13-ЗЖ: апталық статус-есеп

Actions → AI weekly status report → Run workflow. Python GitHub API-дан issue нөмірлері мен мерзімдерін алып, локалды Ollama контейнеріне береді. Артефакттар: status-facts.json, status-report.md, status-ai-draft.md, verification.md. Оқуға дайын есеп GitHub деректерінен құрылады, ал Ollama жауабы тексеру үшін бөлек сақталады.

## Docker арқылы жергілікті іске қосу

Репозиторий түбірінен орындаңыз. Сайтқа арналған жергілікті compose.override.yaml файлы болса, оны -f compose.yaml параметрінен кейін қосыңыз.

```powershell
docker compose -f compose.yaml -f compose.ai.yaml up -d ollama
docker compose -f compose.yaml -f compose.ai.yaml exec -T ollama ollama pull qwen2.5:1.5b
python scripts/status_report.py --output-dir ai-report
```

Скрипт әдепкіде http://127.0.0.1:11434 мекенжайына қосылады. Бұрыннан іске қосылған Ollama үшін алғашқы екі команданы өткізіп, қажет болса OLLAMA_HOST және OLLAMA_MODEL айнымалыларын көрсетіңіз.

Модель: qwen2.5:1.5b, temperature=0. Промпт: scripts/status-prompt.txt. Жіберуге тыйым салынады: парольдер, токендер, клиенттердің email-дары, төлем деректері, құпия код пен жеке хабарламалар. Скрипт тақырыптар мен issue мәтінін де жібермейді.

Тексеру: әр фактіні JSON-мен салыстыру, қате саны/тексерілген факт саны, қолмен есепке кеткен уақыт, генерация+тексеру уақыты. Үнем = қолмен есеп уақыты − генерация және тексеру уақыты. Адам растауынсыз есеп жарияланбайды. Екі апталық терезе нақты бекітілген спринт емес; ретроспектива және уақыт өлшемі командамен жүргізіледі.
