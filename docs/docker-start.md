# TechStore — Docker арқылы іске қосу
Docker Desktop орнатып, іске қосыңыз. Репозиторийдің түбірінде PowerShell ашыңыз.
```powershell
Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```
.env ішіндегі құпиясөзді жеке әріптер мен сандардан тұратын құпиясөзге ауыстырыңыз (бірінші іске қосуға дейін).
Сайт: http://localhost:5173
API: http://localhost:8000/docs
Журнал: docker compose logs -f
Тоқтату: docker compose down
Дерекқор pgdata томында сақталады. down -v деректерді жояды.
Бұл жергілікті әзірлеу ортасы; production deployment емес. Docker іске қосу нәтижесі әлі расталмаған.
