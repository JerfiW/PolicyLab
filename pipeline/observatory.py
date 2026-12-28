"""Offline by default. Refresh into immutable input cache. Publish the manifest last."""
import argparse, csv, gzip, hashlib, io, json, math, os, time, zipfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError
from .places import crosswalk

RAW = Path("raw/observatory")
OUT = Path("public/observatory")
WDI = "https://databank.worldbank.org/data/download/WDI_CSV.zip"
VERSION = "https://api.worldbank.org/v2/sources/2?format=json"
LICENSE = "https://creativecommons.org/licenses/by/4.0/"
TERMS = "https://www.worldbank.org/ext/en/legal/terms-conditions/datasets"
CONFIG = Path("pipeline/indicators.json")


def check(test, msg):
    if not test:
        raise ValueError(msg)


def encode(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()


def sha(b):
    return hashlib.sha256(b).hexdigest()


def fetch(url, opener=urlopen, pause=time.sleep):
    for attempt in range(4):
        try:
            with opener(url, timeout=180) as res:
                data = res.read(400_000_001)
                check(0 < len(data) <= 400_000_000, "Input size")
                return data
        except HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
            wait = e.headers.get("Retry-After", "0")
            if not wait.isdigit() or int(wait) > 300:
                raise
            pause(max(int(wait), 2**attempt))
        except OSError:
            if attempt == 3:
                raise
            pause(2**attempt)


def source_date():
    record = json.loads(fetch(VERSION))[1][0]
    check(record["code"] == "WDI", "Wrong source")
    return record["lastupdated"]


def archive(refresh):
    RAW.mkdir(parents=True, exist_ok=True)
    ref = RAW/"input.json"
    if refresh:
        version = source_date()
        path = RAW/f"WDI-{version}.zip"
        if not path.exists():
            data = fetch(WDI)
            check(source_date() == version, "Release changed in transit")
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                check(z.testzip() is None, "Corrupt download")
            temp = RAW/"download.part"
            temp.write_bytes(data)
            os.replace(temp, path)
        ref.write_bytes(encode(dict(file=path.name, version=version, sha256=sha(path.read_bytes()))))
    info = json.loads(ref.read_bytes())
    path = RAW/info["file"]
    check(sha(path.read_bytes()) == info["sha256"], "Input hash mismatch")
    info["retrieved"] = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat()
    return path, info


def table(z, name):
    with z.open("WDI"+name+".csv") as f:
        reader = csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", newline=""), strict=True)
        fields = reader.fieldnames
        check(fields and len(set(fields)) == len(fields), "Ambiguous header")
        yield from reader


def number(text, pop=False):
    if text == "":
        return None
    n = float(text)
    check(math.isfinite(n) and (not pop or n >= 0 and n.is_integer()), "Invalid observation")
    return int(n) if n.is_integer() and abs(n)<2**53 else n


def add(rows, area, values):
    check(area not in rows, "Duplicate economy in series")
    rows[area] = values


def metadata(r, domain, unit):
    i = r["Series Code"]
    check(r["License Type"] == "CC BY-4.0" and r["Periodicity"] == "Annual" and
          r["Source"] and r["Long definition"] and unit, "Review source and rights "+i)
    return dict(id=i, domain=domain, unit=unit, topic=r["Topic"], name=r["Indicator Name"],
                provider="World Bank · WDI", source=r["Source"], definition=r["Long definition"],
                limits=r["Limitations and exceptions"], basis=r["Base Period"], method=r["Aggregation method"],
                url="https://data.worldbank.org/indicator/"+i, frequency="Annual")


def read(z, config):
    check(len(z.namelist())==len(set(z.namelist())) and sum(x.file_size for x in z.infolist())<1500000000,"Archive bounds")
    places = crosswalk(table(z,"Country"))
    spec = {i:(d,u) for d,items in config.items() for i,u in items.items()}
    check(len(spec)==sum(map(len,config.values())), "Duplicate request")
    meta = {}
    for r in table(z,"Series"):
        i = r["Series Code"]
        if i in spec:
            check(i not in meta, "Duplicate metadata")
            meta[i] = metadata(r,*spec[i])
    check(meta.keys()==spec.keys(), f"Missing {spec.keys()-meta.keys()}")
    rows = {i:{} for i in meta}
    aliases = json.loads(Path("pipeline/labels.json").read_bytes())
    years = None
    for r in table(z,"CSV"):
        i = r["Indicator Code"]
        if i not in rows or (r["Country Code"]=="INX" and r["Country Name"]=="Not classified"):
            continue
        if not years:
            years=[k for k in r if k.isnumeric()]
            check(years==list(map(str,range(1960,int(years[-1])+1))),"Review years")
        check((r["Indicator Name"]==meta[i]["name"] or aliases.get(i)==[r["Indicator Name"],meta[i]["name"]]) and None not in r, "Mismatched heading "+i)
        add(rows[i], r["Country Code"], [number(r[y],i=="SP.POP.TOTL") for y in years])
    notes = {i:{} for i in meta}
    for t in ("footnote","series-time","country-series"):
        for r in table(z,t):
            i = r["SeriesCode"]
            if i in notes:
                key=r.get("CountryCode","*")+":"+r.get("Year","*").removeprefix("YR")
                notes[i][key]=(notes[i].get(key,"")+" "+r["DESCRIPTION"]).strip()
    for i in rows:
        check(rows[i].keys()==places.keys(), "Incomplete geography "+i)
    return places, meta, rows, notes, list(map(int,years))


def delta(prev, rows):
    changed=added=removed=0
    for c,vs in rows.items():
        before=prev.get(c,[])
        for j,v in enumerate(vs):
            u=before[j] if j<len(before) else None
            if u==v:
                continue
            if u is None: added+=1
            elif v is None: removed+=1
            else: changed+=1
    return dict(changed=changed,added=added,removed=removed)


def partition(out, payload):
    data=encode(payload)
    blob=gzip.compress(data,compresslevel=6,mtime=0)
    path=sha(blob)+".gz"
    check(len(data)<=8000000,"Oversized block")
    if not (out/path).exists():
        tmp=out/(path+".part")
        tmp.write_bytes(blob)
        os.replace(tmp,out/path)
    check(sha((out/path).read_bytes())==sha(blob) and gzip.decompress(blob)==data,"Invalid partition")
    return dict(path=path,sha256=sha(blob),decoded=sha(data),size=len(data))


def build(out=OUT,refresh=False):
    path,info=archive(refresh)
    with zipfile.ZipFile(path) as z:
        places, meta, rows, notes, years = read(z,json.loads(CONFIG.read_bytes()))
    from . import governance as gov
    wgi=RAW/"wgi.xlsx"
    if refresh and not wgi.exists():
        data=fetch(gov.URL)
        check(sha(data)==gov.HASH,"WGI edition changed")
        wgi.write_bytes(data)
    gov.append(wgi,years,places,meta,rows,notes,sha,check,number)
    info["governance"]=dict(source=gov.URL,sha256=gov.HASH,edition=2026)
    from . import trade_context
    info["trade"]=trade_context.append(years,places,meta,rows,notes,check)
    out.mkdir(parents=True,exist_ok=True)
    index=out/"manifest.json"
    before=json.loads(index.read_bytes()) if index.exists() else None
    previous={m["id"]:m for m in before["series"]} if before else {}
    check(previous.keys()<=meta.keys() and (not before or
        (before["years"]==years[:len(before["years"])] and before["version"]<=info["version"])), "Refuse rollback")
    changes={}
    for i,m in meta.items():
        m.setdefault("rights",LICENSE)
        m.setdefault("retrieved",info["retrieved"])
        m.setdefault("version",info["version"])
        data=rows[i]
        spans=[sum(v is not None for v in col) for col in zip(*data.values())]
        valid=[y for y,n in zip(years,spans) if n]
        check(valid,"Empty series "+i)
        payload=dict(id=i,rows=data,notes=notes[i])
        m.update(partition(out,payload), first=valid[0],last=valid[-1],coverage=spans,count=sum(spans),
                 areas=sum(any(v is not None for v in vs) for vs in data.values()))
        if i in previous:
            old=previous[i]
            if m["decoded"]!=old["decoded"]:
                blob=(out/old["path"]).read_bytes()
                check(sha(blob)==old["sha256"],"Prior block corrupt")
                changes[i]=delta(json.loads(gzip.decompress(blob))["rows"],data)
                check(m["count"]>=old["count"]*.90, "Review large coverage loss")
    doc=dict(schema=1,**info,source=WDI,rights=LICENSE,terms=TERMS,years=years,areas=places,
             series=list(meta.values()),count=sum(m["count"] for m in meta.values()))
    doc["release"]=sha(encode(doc))[:16]
    print(doc["release"],len(meta),doc["count"],"changed blocks",len(changes))
    (RAW/"revision.json").write_bytes(encode(changes))
    if before:
        (RAW/(before["release"]+".json")).write_bytes(index.read_bytes())
    temp=out/"manifest.part"
    temp.write_bytes(encode(doc))
    os.replace(temp,index)


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--refresh",action="store_true")
    cli.add_argument("--out",type=Path,default=OUT)
    args=cli.parse_args()
    build(args.out,args.refresh)
