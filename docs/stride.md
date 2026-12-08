# STRIDE — авторизация
```mermaid
flowchart LR
  U[Browser] -->|Credentials or bearer token| A[FastAPI]
  A -->|Parameterized queries| D[(Accounts and sessions)]
  A -->|Authorization check| O[(Orders)]
```
Browser/API және API/DB — сенім шекаралары.
| STRIDE | Қауіп | Қорғаныс/қалған әрекет |
|---|---|---|
| S | Credential theft | PBKDF2, session expiry; TLS deployment pending |
| T | Cart/price tampering | Server recalculation, validation, rollback #7 |
| R | Order denial | Order ID exists; audit log planned |
| I | Email/token disclosure | Hash tokens; restrict DB access and logs |
| D | Login flooding | Rate limiting pending |
| E | Buyer gains admin | require_admin, 403, regression test #5 |
Trivy және Gitleaks нәтижелері Actions-та; сканердің өтуі барлық қауіп жоқ дегенді білдірмейді.
