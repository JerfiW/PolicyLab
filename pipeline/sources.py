"""Checked working-paper anchors and a bounded reference sample."""
from pipeline.acquire import cached, ROOT, CR, normalize
import json
import sys

def sources(offline=False):
    numbers = ["11753","14937","14123","24422","27267","21340","15769","20007","28758","33527","18535","8061","22499","32338","15323","20308","24181","32289","19322","18950","20327","27192","29079","21331","34111","22378","14790","32899","29294","19441","31570","7860","32263","19119","16850","17190","4509","26164","22683","23595","11832","19259"]
    papers = []
    for num in numbers:
        identifier = '10.3386/w'+num
        url = CR+'/'+identifier
        r = cached(url,False,offline)
        row = normalize("Crossref",r['data']['message'],"Policy studies",r["time"],url)
        if row["doi"]!=identifier:
            raise ValueError("Wrong source")
        row.update(url="https://www.nber.org/papers/w"+num,format="Working paper",verification="Source checked",
                   metadata="Working paper abstract or excerpt · assistant check · 2026-12-27")
        papers.append(row)
        print(num,row["title"][:65],flush=True)
    (ROOT/"src/evidence/anchors.json").write_text(json.dumps(papers,ensure_ascii=False,indent=1)+"\n",encoding="utf8")
if __name__=="__main__":
    sources("--offline" in sys.argv)
