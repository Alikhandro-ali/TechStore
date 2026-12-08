"""Lab 6: 10,000 simulations based on 12 complete weeks of public issue history."""
import datetime as dt
import json
import random
from pathlib import Path
import metrics
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

def main():
    metrics.repo="psf/requests"
    today=dt.datetime.now(dt.timezone.utc).date()
    end=today-dt.timedelta(days=today.weekday())
    start=end-dt.timedelta(weeks=12)
    rows=metrics.get(f"issues?state=closed&since={start.isoformat()}T00:00:00Z")
    history=[0]*12
    ids=[]
    for i in rows:
        if "pull_request" in i or not i.get("closed_at"): continue
        day=dt.date.fromisoformat(i["closed_at"][:10])
        if start<=day<end:
            history[(day-start).days//7]+=1
            ids.append(i["number"])
    if not sum(history): raise RuntimeError("No throughput: forecast not supported")
    rng=random.Random(42)
    backlog=16
    runs=[]
    for _ in range(10000):
        remaining=backlog
        weeks=0
        while remaining>0:
            remaining-=rng.choice(history)
            weeks+=1
        runs.append(weeks)
    runs.sort()
    quantiles={f"P{p}":runs[(p*len(runs)+99)//100-1] for p in (50,70,85,95)}
    output={"source":"https://github.com/psf/requests/issues","from":str(start),"to_exclusive":str(end),"throughput":history,"closed_issue_ids":ids,"backlog":backlog,"runs":10000,"quantiles_weeks":quantiles,"forecast_dates":{k:str(today+dt.timedelta(weeks=v)) for k,v in quantiles.items()},"warning":"External reference team, not TechStore velocity; indicative scenario only."}
    Path("forecast.json").write_text(json.dumps(output,indent=2))
    fig,ax=plt.subplots()
    ax.hist(runs,bins=range(1,max(runs)+2))
    ax.set(xlabel="Weeks",ylabel="Runs",title="Monte Carlo: 16 issues")
    fig.savefig("forecast-histogram.png")
    fig,ax=plt.subplots()
    ax.plot(runs,[(i+1)/len(runs) for i in range(len(runs))])
    ax.set(xlabel="Weeks",ylabel="Cumulative probability",title="Completion probability")
    fig.savefig("forecast-cdf.png")
    print(json.dumps(output,indent=2))
if __name__=="__main__": main()
