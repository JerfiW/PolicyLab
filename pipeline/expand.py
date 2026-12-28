"""Bounded Crossref search. Each response is an independent resumable checkpoint."""
from pipeline.acquire import ROOT, CR, cached, parse
import argparse
import json

CONFIG = ROOT / "pipeline/protocol.json"
FIELDS = "DOI,title,published,author,container-title,publisher,type"
def queries(cfg):
    if cfg["provider"] != "Crossref" or not 0 < cfg["rows"] <= 500 or not 0 < cfg["pages"] <= 10:
        raise ValueError("Provider or retrieval limits outside supported protocol")
    for n,(domain,*topics) in enumerate(cfg["domains"]):
        for j,term in enumerate(topics):
            for page in range(cfg["pages"]):
                yield n,j,term,CR+"?"+parse.urlencode({"query.title":term,"filter":cfg["filter"],
                    "select":FIELDS,"rows":cfg["rows"],"offset":page*cfg["rows"]})

def fetch(cfg,refresh=False,offline=False):
    for n,j,term,url in queries(cfg):
        r = cached(url,refresh,offline)
        items = r["data"]["message"]["items"]
        if not isinstance(items,list):
            raise ValueError("malformed response")
        print(n,j,term,len(items),flush=True)

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--offline",action="store_true")
    cli.add_argument("--refresh",action="store_true")
    args=cli.parse_args()
    fetch(json.loads(CONFIG.read_text()),args.refresh,args.offline)
