import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

data=json.loads(Path("metrics.json").read_text())
fig, axes=plt.subplots(2,2,figsize=(12,8))
fig.suptitle("TechStore | Actual repository metrics")
ax=axes[0,0]
ax.bar(["Open","Closed"],[data["open_issues"],data["closed_issues"]])
ax.set_title("Issues")
ax=axes[0,1]
days=sorted(data["closed_by_day"])
if days:
    ax.bar(days,[data["closed_by_day"][d] for d in days])
    ax.tick_params(axis="x",rotation=30)
else:
    ax.text(.5,.5,"No closed issues",ha="center")
ax.set_title("Throughput (closed issues/day)")
ax=axes[1,0]
ax.bar(["Releases","Production records"],[data["release_count"],data["production_deployment_records"]])
ax.set_title("Repository evidence (not DORA frequency)")
ax=axes[1,1]
ax.axis("off")
ax.set_title("DORA")
for i,(name,val) in enumerate(data["dora"].items()):
    ax.text(.02,.9-i*.18,name.replace("_"," ")+": "+("N/A" if val is None else str(val)),transform=ax.transAxes)
fig.text(.02,.015,"N/A = insufficient evidence. Releases do not establish production deployment.")
fig.tight_layout(rect=(0,.04,1,.95))
fig.savefig("dashboard.png",dpi=150)
