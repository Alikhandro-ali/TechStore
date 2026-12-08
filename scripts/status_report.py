"""Lab 13: generate an evidence-based report with local Ollama."""
import datetime as dt
import json
import os
from pathlib import Path
import urllib.request
from metrics import get

def main():
    now=dt.datetime.now(dt.timezone.utc)
    issues=[i for i in get("issues?state=all") if "pull_request" not in i]
    periods=[]
    for offset in (14,7):
        start=now-dt.timedelta(days=offset)
        end=start+dt.timedelta(days=7)
        def inside(value):
            return bool(value) and start<=dt.datetime.fromisoformat(value.replace("Z","+00:00"))<end
        periods.append({"from":start.isoformat(),"to":end.isoformat(),"created":[i["number"] for i in issues if inside(i["created_at"])],"closed":[i["number"] for i in issues if inside(i["closed_at"])]})
    facts={"periods":periods,"currently_open":[i["number"] for i in issues if i["state"]=="open"],"note":"Two rolling weeks, not verified sprint boundaries."}
    Path("status-facts.json").write_text(json.dumps(facts,indent=2))
    prompt=Path("scripts/status-prompt.txt").read_text()+"\n"+json.dumps(facts)
    payload=json.dumps({"model":os.getenv("OLLAMA_MODEL","qwen2.5:1.5b"),"prompt":prompt,"stream":False,"options":{"temperature":0}}).encode()
    req=urllib.request.Request("http://127.0.0.1:11434/api/generate",data=payload,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=300) as response: result=json.load(response)
    Path("status-report.md").write_text(result["response"],encoding="utf-8")
    Path("verification.md").write_text("# Human verification pending\nCompare every numeric statement to status-facts.json. Record discrepancies, time and corrected statement. Do not publish unverified report.\n")
if __name__=="__main__": main()
