"""Offline experiment; does not integrate AI into the store."""
import json, time, urllib.request
from pathlib import Path
from collections import Counter

data=json.loads(Path("scripts/evals/support.json").read_text())
rules={"account":["регист","парол","email","сесси","войти","аккаунт","входе","401"],"catalog":["видеокарт","ryzen","фильтр","ssd","отсортир","материнск","остатки","сравнить","каталог","оперативн","товар отсутствует"],"order":["заказ","корзин","оформлен","409"]}
def baseline(text):
    return max(rules,key=lambda k:sum(w in text.lower() for w in rules[k]))
def predict(text):
    prompt="Classify support request as account, catalog, or order. Return JSON with key label and one of those three values. Request: "+text
    body=json.dumps({"model":"qwen2.5:1.5b","prompt":prompt,"format":"json","stream":False,"options":{"temperature":0}}).encode()
    req=urllib.request.Request("http://127.0.0.1:11434/api/generate",data=body,headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=120) as r: result=json.load(r)
    try: label=json.loads(result["response"])["label"]
    except (ValueError,KeyError,TypeError): label="invalid"
    return label,result.get("prompt_eval_count",0),result.get("eval_count",0)
rows=[]
for case in data:
    start=time.monotonic()
    label,inp,out=predict(case["text"])
    rows.append({**case,"baseline":baseline(case["text"]),"model":label,"input_tokens":inp,"output_tokens":out,"seconds":round(time.monotonic()-start,3)})
n=len(rows)
model=sum(r["model"]==r["label"] for r in rows)/n
base=sum(r["baseline"]==r["label"] for r in rows)/n
result={"n":n,"baseline_accuracy":base,"model_accuracy":model,"acceptance_threshold":.9,"meets_threshold":model>=.9 and model>=base,"input_tokens":sum(r["input_tokens"] for r in rows),"output_tokens":sum(r["output_tokens"] for r in rows),"cases":rows,"decision":"Do not deploy AI automatically; small synthetic evaluation only."}
Path("eval-results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
print(json.dumps({k:v for k,v in result.items() if k!="cases"},indent=2))
