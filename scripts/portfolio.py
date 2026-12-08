"""Lab 14: proposed WSJF scoring joined to live issue status."""
import json
from pathlib import Path
from metrics import get
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
# Proposed scores, not sponsor-approved estimates: value, urgency, risk reduction, size.
scores={8:(8,8,3,3),12:(10,10,8,5),13:(10,9,8,3),15:(9,8,4,3),16:(10,10,10,5),17:(6,5,3,3),20:(8,5,4,5),21:(8,7,6,5),22:(7,6,4,3),23:(5,4,3,3)}
issues={i["number"]:i for i in get("issues?state=all") if "pull_request" not in i}
rows=[]
for n,(value,urgency,risk,size) in scores.items():
    i=issues[n]
    rows.append({"issue":n,"title":i["title"],"state":i["state"],"value":value,"urgency":urgency,"risk_reduction":risk,"size":size,"wsjf":round((value+urgency+risk)/size,2)})
rows.sort(key=lambda x:x["wsjf"],reverse=True)
data={"source":"Live TechStore issues; WSJF ratings are proposed, not team or sponsor votes","portfolio":rows,"milestone_progress":{"catalog":"#8, #9, #10, #11","account":"#12, #13, #14","checkout":"#15, #16, #17"},"budget_actual":None,"budget_note":"Actual expenditure not provided","dependencies":["Backend availability","Database connection","Independent UAT"],"top_risks":["Registration/checkout browser verification","Unverified production deployment","No independent UAT"]}
Path("portfolio.json").write_text(json.dumps(data,ensure_ascii=False,indent=2))
fig,ax=plt.subplots(figsize=(9,5))
ax.barh([f"#{r['issue']} {r['title'].replace('[Story] ','')}" for r in reversed(rows)],[r["wsjf"] for r in reversed(rows)])
ax.set_title("Proposed WSJF | 10 real issues")
ax.set_xlabel("Cost of delay / size")
fig.tight_layout()
fig.savefig("portfolio.png",dpi=150)
print(json.dumps(data,ensure_ascii=False,indent=2))
