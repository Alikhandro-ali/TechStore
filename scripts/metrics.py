import os,json,urllib.request,datetime,collections
repo=os.environ.get("GITHUB_REPOSITORY","Alikhandro-ali/TechStore")
def get(path):
    rows=[]
    for page in range(1,101):
        url=f"https://api.github.com/repos/{repo}/{path}"+("&" if "?" in path else "?")+f"per_page=100&page={page}"
        headers={"Accept":"application/vnd.github+json"}
        if os.getenv("GITHUB_TOKEN"): headers["Authorization"]="Bearer "+os.environ["GITHUB_TOKEN"]
        with urllib.request.urlopen(urllib.request.Request(url,headers=headers)) as r: data=json.load(r)
        if not isinstance(data,list): raise ValueError("Expected list")
        rows.extend(data)
        if len(data)<100: return rows
    raise RuntimeError("Pagination limit reached")
def main():
    issues=[i for i in get("issues?state=all") if "pull_request" not in i]
    closed=[i for i in issues if i["closed_at"]]
    weeks=collections.Counter(i["closed_at"][:10] for i in closed)
    deployments=get("deployments?environment=production")
    releases=get("releases")
    result={"repository":repo,"open_issues":sum(i["state"]=="open" for i in issues),"closed_issues":len(closed),"closed_by_day":dict(weeks),"release_count":len(releases),"production_deployment_records":len(deployments),"dora":{"deployment_frequency":None,"lead_time_for_changes":None,"change_failure_rate":None,"failed_deployment_recovery_time":None},"limitations":"Release count is not deployment frequency. Successful production deployments, commit linkage and incident recovery evidence are required. Issue closure is not cycle time without start events."}
    with open("metrics.json","w",encoding="utf-8") as f: json.dump(result,f,indent=2)
    print(json.dumps(result,indent=2))
if __name__=="__main__": main()
