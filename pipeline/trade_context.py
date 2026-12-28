"""Read-only bridge for the reviewed Nexus release. No Nexus import at runtime."""
import hashlib
import json
import math
from pathlib import Path

PIN=Path("pipeline/concentration.json")
RIGHTS="https://www.data.gouv.fr/pages/legal/licences/etalab-2-0"


def prepare(base):
    manifest=json.loads((base/"manifest.json").read_bytes())
    ref=manifest["baci"]
    if ref["updated"]!="2026-01-30" or ref["classification"]!="HS22" or ref["license"]!=RIGHTS:
        raise ValueError("Review BACI edition")
    hashes={}
    def load(name):
        content=(base/name).read_bytes()
        hashes[name]=hashlib.sha256(content).hexdigest()
        if hashes[name]!=manifest["files"][name]:
            raise ValueError("Checksum "+name)
        return json.loads(content)
    cross=load("economies.json")
    rows={}
    for y in ("2022","2023","2024"):
        totals=load("flows-"+y+".json")
        incoming={}
        for suppliers in totals.values():
            for importer,v in suppliers.items():
                incoming.setdefault(importer,[]).append(v)
        for c,rec in load("hhi-"+y+".json").items():
            if cross[c].get("wdi")!=c or cross[c].get("iso3")!=c:
                continue
            for k,values in (("supplierHhi",incoming.get(c,[])),("marketHhi",totals.get(c,{}).values())):
                total=sum(values)
                h=rec[k]
                if not total and h is None:
                    continue
                if not total or not math.isclose(sum((x/total)**2 for x in values),h,abs_tol=1e-12,rel_tol=0):
                    raise ValueError("Concentration check "+c+y)
                rows.setdefault(k,{}).setdefault(c,{})[y]=h
    result=dict(baci=ref,hashes=hashes,archive=manifest["inputs"]["BACI_HS22_V202601.zip"],rows=rows)
    PIN.write_text(json.dumps(result,sort_keys=True,indent=2)+"\n",encoding="utf8")


def append(years,places,meta,rows,notes,check):
    data=json.loads(PIN.read_bytes())
    ref=data["baci"]
    check(ref["license"]==RIGHTS and ref["provisionalYears"]==[2024],"Trade terms")
    for key,direction in (("supplierHhi","import suppliers"),("marketHhi","export destinations")):
        i="NEXUS."+key
        meta[i]=dict(id=i, domain="Trade & industry",unit="HHI index (0–1)",topic="Partner concentration",
            name="Merchandise concentration · "+direction,provider="CEPII BACI via Supply Chain Nexus",
            source=ref["attribution"]+" HS22. Updated 2026-01-30. Etalab 2.0 "+RIGHTS,
            definition="Sum of squared annual partner value shares across all traded goods for "+direction+
                ". The maximum of one means a single partner.",
            limits="2024 provisional. Complete recorded merchandise flows, including residual partners. Concentration alone cannot identify dependency, substitutability or risk.",
            basis="Current US dollar shares",method="No aggregation",frequency="Annual",url=ref["url"],
            version="HS22 V202601 · 2026-01-30",retrieved="2026-12-19",rights=RIGHTS)
        rows[i]={c:[None]*len(years) for c in places}
        notes[i]={"*:2024":"Provisional · CEPII BACI HS22 V202601"}
        for c,obs in data["rows"][key].items():
            check(places[c]["iso3"]==c,"Unmatched BACI area")
            for y,h in obs.items():
                check(0<=h<=1 and y in ref["years"],"BACI range")
                rows[i][c][years.index(int(y))]=h
    return dict(archive=data["archive"],normalized=data["hashes"])


if __name__=="__main__":
    import argparse
    cli=argparse.ArgumentParser()
    cli.add_argument("reviewed_data",type=Path)
    prepare(cli.parse_args().reviewed_data)
