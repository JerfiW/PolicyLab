"""WGI 2026. Retain only the aggregate estimate, reported uncertainty and source count."""
from datetime import datetime, timezone
from xml.etree import ElementTree as ET
from zipfile import ZipFile

URL="https://www.worldbank.org/content/dam/sites/govindicators/doc/wgidataset_with_sourcedata-2026.xlsx"
HASH="67c38d2e9253fb1a72ee302c3b7c47b2ba7b177a04673163796ca1666f506ecb"
DIMENSIONS={
    "va":("Voice and accountability","Participation in choosing government, freedom of expression, association and media."),
    "pv":("Political stability","Risk of political instability or politically motivated violence."),
    "ge":("Government effectiveness","Quality of public services, civil service, policy formulation and implementation, and credibility of commitments."),
    "rq":("Regulatory quality","Ability to formulate and implement policies and regulations supporting private sector development."),
    "rl":("Rule of law","Confidence in and adherence to rules, including contracts, property rights, courts, police and crime."),
    "cc":("Control of corruption","Use of public power for private gain, including state capture.")
}


def append(path, years, places, meta, rows, notes, sha, check, number):
    check(sha(path.read_bytes())==HASH,"Re-review WGI source and terms")
    with ZipFile(path) as w:
        ss=[''.join(x.itertext()) for x in ET.fromstring(w.read("xl/sharedStrings.xml"))]
        def cells(r):
            return [ss[int(c[0].text)] if c.get("t")=="s" else c[0].text for c in r[:12]]
        for j,(key,(name,concept)) in enumerate(DIMENSIONS.items(),1):
            t=ET.fromstring(w.read(f"xl/worksheets/sheet{j}.xml")).find('{*}sheetData')
            check(cells(t[0])[9]=="Standard error (estimate)","WGI schema")
            i=key.upper()+".EST"
            meta[i]=dict(id=i, domain="Institutions", unit="estimate · SD scale",topic="Governance",
                name=name,provider="World Bank · WGI 2026",source="World Bank, Worldwide Governance Indicators 2026, sheet "+key,
                definition="Perceptions-based composite. "+concept+" Higher estimates indicate more favourable governance perceptions.",
                limits="Inspect 90% intervals and standard errors. Small differences can reflect measurement error. Historical values revised. No official Bank rating.",
                basis="2026 edition · approximately −2.5 to +2.5",method="No aggregation",frequency="Annual",
                url="https://www.worldbank.org/en/publication/worldwide-governance-indicators/documentation",
                version="WGI 2026",retrieved=datetime.fromtimestamp(path.stat().st_mtime,timezone.utc).isoformat())
            data=rows[i]={c:[None]*len(years) for c in places}
            n=notes[i]={}
            for row in t[1:]:
                uid,_,c,_,_,yr,dim,count,est,se,lo,hi=cells(row)
                check(uid==c+key+yr and dim==key and 1996<=int(yr)<=2025,"WGI identity")
                if c not in places:
                    continue
                v,err,a,b=map(number,(est,se,lo,hi))
                k=c+":"+yr
                check(k not in n and err>=0 and a<=v<=b and places[c]["kind"]!="Aggregate","WGI interval")
                data[c][years.index(int(yr))]=v
                n[k]=f"SE {err} · 90% CI [{a}, {b}] · {count} sources"
