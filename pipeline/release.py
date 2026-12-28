"""Build normalized, compressed partitions from local checkpoints. No live requests."""
import re
import json
import gzip
from hashlib import sha256
from pipeline.acquire import ROOT, OUT, cached, normalize, doi, clean, public_authors
from pipeline.expand import CONFIG, queries

def read(p):
    return json.loads(p.read_text(encoding="utf8"))

def tokens(s):
    return {re.sub(r"(ies|es|s)$", "", w)[:5] for w in re.findall('[a-z]+',s.lower()) if len(w)>2 and w not in ('for','and','the')}

def accept(row,term):
    # Discovery, not a verified classification. Prefer lexical precision.
    need = tokens(term)
    found = tokens(row["title"]) & need
    return (1990 <= row["year"] <= 2025 and row["format"]=="journal-article"
            and not re.search(r"^(correction|erratum|retraction|withdrawn|editorial|book review)\b",row["title"],re.I)
            and len(found) >= min(len(need),2))

def links(base):
    works, institutions, cites = {},set(),set()
    bydoi = {p["doi"]:p["id"] for p in base}
    for req in read(OUT/"manifest.json")["requests"]:
        if not req["url"].startswith("https://api.openalex.org/works?"):
            continue
        for w in cached(req["url"],False,True)["data"]["results"]:
            if doi(w.get("doi")) in bydoi:
                works[w["id"]]=w
    for work,w in works.items():
        pid=bydoi[doi(w["doi"])]
        for author in w["authorships"]:
            for inst in author["institutions"]:
                if inst.get("id") and clean(inst.get("display_name")):
                    institutions.add((pid,inst["id"],clean(inst["display_name"]),work))
        for target in w["referenced_works"]:
            if target in works and target!=work:
                cited=bydoi[doi(works[target]["doi"])]
                if cited!=pid:
                    cites.add((pid,cited,work,target))
    return dict(citations=sorted(cites),affiliations=sorted(institutions))

def snapshot(records,cfg,excluded,logs):
    for n,j,term,url in queries(cfg):
        response=cached(url,False,True)
        stamp=response["time"]
        msg=response["data"]["message"]
        items=msg["items"]
        log=dict(term=term,url=url,time=stamp,returned=len(items),available=msg["total-results"],skipped=0,outside=0,duplicates=0,added=0)
        for item in items:
            try:
                row=normalize("Crossref",item,cfg["domains"][n][0],stamp,url)
            except (KeyError,TypeError,IndexError,AttributeError,ValueError):
                log["skipped"]+=1
                continue
            if not accept(row,term):
                log["outside"]+=1
                continue
            d=row["doi"]
            if d in excluded or d in records:
                log["duplicates"]+=1
                if d in records and row['provenance'][0] not in records[d]['provenance']:
                    records[d]['provenance'].extend(row['provenance'])
            else:
                records[d]=row
                log["added"]+=1
        logs.append(log)

def main(retain=False):
    cfg=read(CONFIG)
    base=read(OUT/"publications.json")
    curated=read(ROOT/"src/evidence/anchors.json")
    excluded={p["doi"] for p in base+curated}
    # The Phase 2 OpenAlex samples are immutable. Keep the reviewed edge list
    # when running from a fresh checkout without those historical responses.
    try:
        edges=links(base)
    except FileNotFoundError:
        edges=read(ROOT/"src/evidence/relations.json")
    (ROOT/"src/evidence/relations.json").write_text(json.dumps(edges,indent=1,ensure_ascii=False)+"\n",encoding="utf8")
    records={}
    logs=[]
    snapshot(records,cfg,excluded,logs)
    target=OUT/"release.json"
    fresh=len(records)
    if retain and target.exists():
        for part in read(target)["files"]:
            blob=(OUT/part["path"]).read_bytes()
            assert sha256(blob).hexdigest()==part["sha256"]
            for row in json.loads(gzip.decompress(blob)):
                if row["doi"] not in excluded:
                    row["authors"] = public_authors(row["authors"])
                    records.setdefault(row["doi"],row)
    files=[]
    for domain,*terms in cfg["domains"]:
        rows=[x for x in records.values() if x['topic']==domain]
        for i in range(0,len(rows),1500):
            block=rows[i:i+1500]
            data=json.dumps(block,ensure_ascii=False,separators=(',',':')).encode()
            packed=gzip.compress(data,mtime=0)
            digest=sha256(packed).hexdigest()
            path=digest[:16]+".json.gz"
            (OUT/path).write_bytes(packed)
            files.append(dict(domain=domain,path=path,records=len(block),bytes=len(packed),rawBytes=len(data),sha256=digest,decodedHash=sha256(data).hexdigest()))
    assert sum(f["records"] for f in files)==len(records) and len({x["id"] for x in records.values()})==len(records)
    info=dict(schema=1,authorContactPolicy="omit-email-v1",version=cfg['version'],protocol=cfg,files=files,retained=len(records)-fresh,records=len(records),
              base=len(excluded)+1,rights="Crossref factual metadata only. No publication text.",requests=logs,
              license="https://www.crossref.org/documentation/retrieve-metadata/rest-api/")
    tmp=target.with_suffix(".tmp")
    tmp.write_text(json.dumps(info,indent=1,ensure_ascii=False)+"\n",encoding="utf8",newline="\n")
    tmp.replace(target)
    print({k:sum(x[k] for x in logs) for k in ('returned','skipped','outside','duplicates','added')})
    print({k:len(v) for k,v in edges.items()},len(excluded)+1,len(files))
    print([sum(f['records'] for f in files if f['domain']==d[0]) for d in cfg['domains']])
if __name__=="__main__":
    import sys
    main("--incremental" in sys.argv)
