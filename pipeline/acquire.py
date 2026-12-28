"""Rebuild a small bibliographic index. Python 3.13, no third-party packages or keys."""
from pathlib import Path
from urllib import request, parse, error
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from hashlib import sha256
from contextlib import contextmanager
import argparse
import html
import json
import re
import time

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "raw" / "metadata"
OUT = ROOT / "public" / "catalogue"
CR = "https://api.crossref.org/works"
OA = "https://api.openalex.org/works"
DC = "https://api.datacite.org/dois"
MAX = 8_000_000


def digest(s):
    return sha256(s.encode("utf8")).hexdigest()


def doi(value):
    if not isinstance(value, str):
        return ""
    key = re.sub(r"^(?:doi:\s*|https?://(?:dx\.)?doi.org/)", "", value.strip().lower())
    return key if re.fullmatch(r"10\.\d{4,9}/[^\s<>]{1,240}", key) else ""


def clean(s):
    if not isinstance(s, str):
        return ""
    return " ".join(html.unescape(re.sub("<[^>]*>", "", s)).split())


# Bibliographic sources sometimes append a correspondence address to a name.
def public_authors(names):
    return re.sub(r"[\w.%+'-]+@[\w.-]+\.[a-zA-Z]{2,}", "[contact omitted]", names)


def get_json(url, opener=request.urlopen, sleep=time.sleep):
    req = request.Request(url, headers={"User-Agent": "PolicyLab-local-research/0.2", "Accept": "application/json"})
    for attempt in range(4):
        delay = 2 ** attempt
        try:
            with opener(req, timeout=25) as f:
                data = f.read(MAX + 1)
                if len(data) > MAX:
                    raise ValueError("response size limit")
                return json.loads(data)
        except error.HTTPError as exc:
            if exc.code not in (408, 429, 500, 502, 503, 504) or attempt == 3:
                raise
            retry = (exc.headers or {}).get("Retry-After")
            if retry:
                try:
                    wait = float(retry) if retry.isdigit() else parsedate_to_datetime(retry).timestamp() - time.time()
                    if wait > 90:
                        raise RuntimeError("rate limited, retry later")
                    delay = max(delay, wait)
                except (ValueError, TypeError):
                    pass
        except (OSError, json.JSONDecodeError):
            if attempt == 3:
                raise
        sleep(delay)


@contextmanager
def serial_request(folder):
    """Fail closed if another local refresh process owns the network slot."""
    folder.mkdir(parents=True, exist_ok=True)
    guard = folder / "acquisition.lock"
    try:
        guard.touch(exist_ok=False)
    except FileExistsError as exc:
        raise RuntimeError("Acquisition already active. Wait for it to finish before retrying.") from exc
    try:
        yield
    finally:
        guard.unlink()


def cached(url, refresh, offline):
    path = CACHE / (digest(url) + ".json")
    if path.exists() and not refresh:
        return json.loads(path.read_text(encoding="utf8"))
    if offline:
        raise FileNotFoundError("missing cached response")
    with serial_request(CACHE):
        time.sleep(1.1)
        response = {"time": datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00","Z"),
                "data": get_json(url)}
    path.parent.mkdir(parents=True, exist_ok=True)
    pending=path.with_suffix(".pending")
    pending.write_text(json.dumps(response), encoding="utf8")
    pending.replace(path)
    return response


def normalize(provider, item, topic, stamp, query):
    if not isinstance(item, dict):
        raise ValueError("not an object")
    access = "Unknown"
    if provider == "Crossref":
        if not isinstance(item.get("title"),list) or not item["title"]:
            raise ValueError("missing title list")
        d = doi(item.get("DOI"))
        title = clean(item.get("title", [None])[0])
        year = item.get("published", {}).get("date-parts", [[None]])[0][0]
        authors = [a.get("name") or " ".join(filter(None, [a.get("given"), a.get("family")])) for a in item.get("author", [])]
        venue = clean((item.get("container-title") or [item.get("publisher")])[0])
        form = clean(item.get("type"))
        external = d
    elif provider == "OpenAlex":
        d = doi(item.get("doi"))
        title, year = clean(item.get("title")), item.get("publication_year")
        external = clean(item.get("id"))
        if not re.fullmatch(r"https://openalex.org/W\d+", external):
            raise ValueError("missing OpenAlex ID")
        authors = [a["author"]["display_name"] for a in item.get("authorships", [])]
        venue = clean(((item.get("primary_location") or {}).get("source") or {}).get("display_name"))
        form = clean(item.get("type"))
        if item.get("open_access", {}).get("is_oa") is True:
            access = "Open"
    else:
        a = item["attributes"]
        d = doi(a["doi"])
        title, year = clean(a["titles"][0]["title"]), a["publicationYear"]
        authors = [x["name"] for x in a["creators"]]
        venue, form, external = clean(a["publisher"]), clean(a["types"]["resourceTypeGeneral"]), d
    names = public_authors("; ".join(clean(a) for a in authors if clean(a)))
    if not (d and 8 <= len(title) <= 800 and type(year) is int and 1800 <= year <= datetime.now(UTC).year
            and 1 <= len(names) <= 3000 and len(venue) <= 500 and 0 < len(form) <= 100):
        raise ValueError("incomplete metadata")
    return dict(kind="Publication", id="pub-"+digest(d)[:20], title=title, doi=d, authors=names, year=year,
                format=form, venue=venue, access=access, url="https://doi.org/"+d, topic=topic,
                source=provider, external=external, retrieved=stamp, verification="Unverified",
                rights="Bibliographic facts only" if provider == "Crossref" else "CC0 metadata only",
                provenance=[dict(provider=provider, identifier=external, retrieved=stamp, query=query)])


def jobs(topics, rows, providers):
    for topic, term, seeds in topics:
        if "Crossref" in providers:
            for d in seeds:
                yield "Crossref", topic, CR+"/"+d, d
        if "Crossref" in providers:
            yield "Crossref", topic, CR+"?"+parse.urlencode({"query.title":term,"rows":rows,"filter":"type:journal-article"}), ""
        if "OpenAlex" in providers:
            yield "OpenAlex", topic, OA+"?"+parse.urlencode({"filter":"title.search:"+term+",type:article","per_page":rows}), ""
        if "DataCite" in providers:
            yield "DataCite", topic, DC+"?"+parse.urlencode({"query":'titles.title:"'+term+'"',"page[size]":min(4,rows)}), ""


def merge(records, row):
    key = row["doi"]
    if key in records:
        old = records[key]
        old["provenance"].extend(row["provenance"])
        if row["access"] == "Open":
            old["access"] = "Open"
        return True
    records[key] = row
    return False


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--topics", type=Path, default=ROOT/"pipeline/topics.json")
    cli.add_argument("--rows", type=int, default=12, choices=range(1,51))
    cli.add_argument("--providers", nargs="+", default=["Crossref","OpenAlex","DataCite"], choices=["Crossref","OpenAlex","DataCite"])
    cli.add_argument("--refresh", action="store_true")
    cli.add_argument("--offline", action="store_true")
    cli.add_argument("--incremental", action="store_true", help="retain older unmatched records")
    args = cli.parse_args()
    topics = json.loads(args.topics.read_text(encoding="utf8"))
    records, log, errors = {}, [], []
    # Custom jobs write isolated previews until source rights and coding are reviewed.
    official = args.topics.resolve() == (ROOT/"pipeline/topics.json").resolve() and set(args.providers) == {"Crossref","OpenAlex","DataCite"}
    folder = OUT if official else ROOT/"private"/"preview"
    target = folder/"publications.json"
    for provider, topic, url, pinned in jobs(topics,args.rows,args.providers):
        try:
            response = cached(url,args.refresh,args.offline)
            data = response["data"]
            if provider == "Crossref":
                items = [data["message"]] if pinned else data["message"]["items"]
            else:
                items = data["results" if provider=="OpenAlex" else "data"]
            if not isinstance(items,list):
                raise ValueError("invalid result envelope")
            entry = dict(url=url,topic=topic,retrieved=response["time"],total=len(items),skipped=0,duplicates=0)
            for raw in items:
                try:
                    row = normalize(provider,raw,topic,response["time"],url)
                    if pinned and row["doi"] != doi(pinned):
                        raise ValueError("seed mismatch")
                    entry["duplicates"] += int(merge(records,row))
                except (KeyError, TypeError, ValueError, IndexError, AttributeError):
                    entry["skipped"] += 1
            if pinned and pinned not in records:
                raise ValueError("seed missing")
            log.append(entry)
            print(topic, provider, len(records), flush=True)
        except Exception as exc:
            errors.append((url,str(exc)))
            print("Stopped request", url, str(exc), flush=True)
    if errors or not records:
        raise SystemExit("Incomplete run. Existing snapshot unchanged. Retry with cached successes.")
    retained = 0
    if args.incremental and target.exists():
        for old in json.loads(target.read_text(encoding="utf8")):
            if old["doi"] not in records:
                retained += 1
                records[old["doi"]] = old
    payload = json.dumps(list(records.values()),ensure_ascii=False,indent=1)+"\n"
    manifest = dict(version=1,sha256=digest(payload),records=len(records),retained=retained,requests=log)
    folder.mkdir(parents=True,exist_ok=True)
    selected = {doi(d) for _,_,seeds in topics for d in seeds}
    anchors = [records[k] for k in sorted(selected) if k in records]
    anchor_path = ROOT/"src/evidence/seeds.json" if official else folder/"seeds.json"
    if official and anchor_path.exists():
        expected = {p["doi"] for p in json.loads(anchor_path.read_text(encoding="utf8"))}
        if not expected.issubset(selected):
            raise SystemExit("Missing linked starter DOI. Review coding first.")
    for path, text in [(anchor_path,json.dumps(anchors,indent=2,ensure_ascii=False)+"\n"),(target,payload),(folder/"manifest.json",json.dumps(manifest,indent=2)+"\n")]:
        tmp = path.with_suffix(".tmp")
        tmp.write_text(text,encoding="utf8",newline="\n")
        tmp.replace(path)


if __name__ == "__main__":
    main()
