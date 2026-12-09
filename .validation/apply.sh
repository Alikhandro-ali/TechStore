#!/usr/bin/env bash
set -euo pipefail
base='d9d45dc8ffc45dbba6bdbf5f562443c21dd64f29'
cp .validation/techstore-pages-ollama.patch "$RUNNER_TEMP/techstore-pages-ollama.patch"
printf '%s  %s\n' '2989c47247e38cc8ce1d713d07b45f98257ac0ee9e671ea935f6908965a5c66b' "$RUNNER_TEMP/techstore-pages-ollama.patch" | sha256sum -c -
git checkout --detach "$base"
git apply --check "$RUNNER_TEMP/techstore-pages-ollama.patch"
git apply --index "$RUNNER_TEMP/techstore-pages-ollama.patch"
git diff --cached --check
echo 'PATCH_APPLIED_EXACTLY'
python - <<'PY'
from pathlib import Path
p = Path('.gitignore')
p.write_text(p.read_text() + '\n# Generated local reports and browser evidence\n/ai-report/\n/status-facts.json\n/status-report.md\n/status-ai-draft.md\n/verification.md\n/project-advice.md\n/browser-checkout.png\n/*-browser.log\n*.sqlite\n*.sqlite3\n', encoding='utf-8')
p = Path('.github/workflows/browser.yml')
s = p.read_text(encoding='utf-8')
s = s.replace('                  account = page.locator("#account")\n                  order_button = account.get_by_role("button", name="Оформить заказ", exact=True)\n                  expect(order_button).to_be_disabled()', '                  page.goto("http://127.0.0.1:5173/cart")\n                  cart = page.locator("#cart")\n                  order_button = cart.get_by_role("button", name="Оформить заказ", exact=True)\n                  expect(order_button).to_be_disabled()\n                  page.goto("http://127.0.0.1:5173/account")\n                  account = page.locator("#account")')
s = s.replace('                  expect(order_button).to_be_enabled()', '                  page.goto("http://127.0.0.1:5173/cart")\n                  expect(order_button).to_be_enabled()')
s = s.replace('                  expect(account.get_by_role("status")).to_have_text(f"Заказ №{order[\'id\']} оформлен")\n                  expect(order_button).to_be_disabled()', '                  expect(cart.get_by_role("heading", name=f"Чек заказа №{order[\'id\']}")).to_be_visible()\n                  expect(order_button).to_have_count(0)\n                  page.goto("http://127.0.0.1:5173/account")')
s = s.replace('account.get_by_text(f"Заказ №{order[\'id\']} ·", exact=False)', 'account.locator(".order-history-row").filter(has_text=f"№{order[\'id\']}")')
assert 'page.goto("http://127.0.0.1:5173/cart")' in s and 'Чек заказа' in s
p.write_text(s, encoding='utf-8')
PY
git add -- .gitignore .github/workflows/browser.yml
git diff --cached --check
git diff --cached --stat
git diff --cached --name-status
python - <<'PY'
import subprocess,re
paths=subprocess.check_output(['git','diff','--cached','--name-only','-z']).decode().split('\0')
allowed=set(['.github/workflows/status-report.yml','README.md','backend/app/main.py','backend/app/support.py','compose.ai.yaml','docs/ai-report-guide.md','frontend/public/images/pc-setup.jpg','frontend/src/SupportBot.jsx','frontend/src/i18n.js','frontend/src/main.jsx','frontend/src/pages/Account.jsx','frontend/src/pages/Admin.jsx','frontend/src/pages/Catalog.jsx','frontend/src/style.css','labs/12-ai-evaluation/README.md','scripts/status-prompt.txt','scripts/status_report.py','.gitignore','.github/workflows/browser.yml'])
assert set(filter(None,paths))==allowed, 'Unexpected changed paths'
diff=subprocess.check_output(['git','diff','--cached','--no-ext-diff']).decode('utf-8',errors='replace')
added='\n'.join(l for l in diff.splitlines() if l.startswith('+') and not l.startswith('+++'))
patterns=[r'gh[pousr]_[A-Za-z0-9]{20,}',r'github_pat_[A-Za-z0-9_]{20,}',r'BEGIN [A-Z ]*PRIVATE KEY',r'AKIA[A-Z0-9]{16}',r'sk-[A-Za-z0-9]{20,}']
assert not any(re.search(x,added) for x in patterns), 'Possible secret in added lines'
print('PATH_AND_SECRET_CHECK_PASSED')
PY
