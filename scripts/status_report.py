"""Generate a draft TechStore PM report with local Ollama."""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from metrics import get

DEFAULT_MODEL = "qwen2.5:1.5b"


def issue_summary(label, issues):
    numbers = ", ".join(f"#{number}" for number in issues)
    return f"- {label} — {len(issues)}. {numbers}".rstrip()


def fetch_facts():
    now = dt.datetime.now(dt.timezone.utc)
    issues = [issue for issue in get("issues?state=all") if "pull_request" not in issue]
    periods = []
    for offset in (14, 7):
        start = now - dt.timedelta(days=offset)
        end = start + dt.timedelta(days=7)

        def issue_numbers(field):
            return sorted(
                issue["number"]
                for issue in issues
                if issue[field]
                and start <= dt.datetime.fromisoformat(issue[field]) < end
            )

        periods.append({
            "from": start.isoformat(),
            "to": end.isoformat(),
            "created": issue_numbers("created_at"),
            "closed": issue_numbers("closed_at"),
        })

    return {
        "periods": periods,
        "currently_open": sorted(issue["number"] for issue in issues if issue["state"] == "open"),
        "note": "Two rolling weeks, not verified sprint boundaries.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path.cwd())
    parser.add_argument("--facts-file", type=Path, help="Use saved facts instead of requesting GitHub")
    parser.add_argument("--advice", action="store_true", help="Generate project advice with Ollama")
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)

    if args.facts_file:
        try:
            facts = json.loads(args.facts_file.read_text(encoding="utf-8"))
        except (OSError, ValueError) as error:
            parser.error(f"Cannot read saved facts: {error}")
    else:
        try:
            facts = fetch_facts()
        except HTTPError as error:
            if error.code == 429 or (
                error.code == 403 and (
                    error.headers.get("X-RateLimit-Remaining") == "0"
                    or "rate limit" in error.read().decode(errors="replace").lower()
                )
            ):
                raise SystemExit(
                    "GitHub API rate limit reached. Try later with fresh data, "
                    "or pass --facts-file with a previously saved status-facts.json."
                ) from None
            raise SystemExit(f"GitHub API request failed (HTTP {error.code}).") from None

    (args.output_dir / "status-facts.json").write_text(
        json.dumps(facts, indent=2) + "\n", encoding="utf-8"
    )

    instructions = Path(__file__).with_name("status-prompt.txt").read_text(encoding="utf-8")
    prompt = instructions + "\n" + json.dumps(facts)
    if args.advice:
        prompt = (
            "Дай три конкретных совета по проверке учебного магазина TechStore. "
            "Совет 1: проверка каталога и остатков. Совет 2: проверка оформления заказа. "
            "Совет 3: приоритизация открытых задач GitHub. "
            "Для каждого напиши действие и один измеримый критерий успеха. "
            "Описывай план проверок, не утверждай, что ошибки уже найдены. "
            "Ответ на русском, три пункта Markdown, без заключения.\n"
            f"Создано за последнюю неделю: {len(facts['periods'][-1]['created'])}. "
            f"Закрыто: {len(facts['periods'][-1]['closed'])}. "
            f"Открыто на момент выгрузки: {len(facts['currently_open'])}."
        )
    model = os.getenv("OLLAMA_MODEL", DEFAULT_MODEL)
    base_url = os.getenv("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")
    payload = json.dumps({
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {"temperature": 0},
    }).encode()
    request = Request(
        base_url + "/api/generate", data=payload, headers={"Content-Type": "application/json"}
    )
    try:
        with urlopen(request, timeout=300) as response:
            draft = json.load(response)["response"].strip()
    except (URLError, TimeoutError) as error:
        raise SystemExit(f"Ollama request failed at {base_url} for {model}: {error}") from error
    if not draft:
        raise SystemExit(f"Ollama returned an empty report for {model}.")

    if args.advice:
        (args.output_dir / "project-advice.md").write_text(
            "# Советы Ollama по TechStore\n\n" + draft + "\n", encoding="utf-8"
        )
        return

    (args.output_dir / "status-ai-draft.md").write_text(draft + "\n", encoding="utf-8")
    report = ["# TechStore — апталық статус-есеп", ""]
    for period in facts["periods"]:
        report.extend([
            f"## {period['from'][:10]} — {period['to'][:10]} (UTC)",
            "",
            issue_summary("Ашылған тапсырмалар", period["created"]),
            issue_summary("Жабылған тапсырмалар", period["closed"]),
            "",
        ])
    report.extend([
        issue_summary("Қазір ашық тапсырмалар", facts["currently_open"]),
        "",
        "Есеп екі жылжымалы аптаны қамтиды. Спринт шекаралары расталмаған.",
        "",
    ])
    (args.output_dir / "status-report.md").write_text("\n".join(report), encoding="utf-8")
    (args.output_dir / "verification.md").write_text(
        "# Human verification pending\n"
        "Compare the model draft in status-ai-draft.md to status-facts.json. "
        "Record discrepancies, time and corrected statement. "
        "Do not publish an unverified report.\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
