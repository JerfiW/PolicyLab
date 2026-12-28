"""Optional provider cross-check. Raw API responses remain private."""
import argparse
from .observatory import OUT, RAW, json, gzip, math, time, check, fetch

SERIES="NY.GDP.PCAP.CD NY.GDP.PCAP.KD NY.GDP.PCAP.PP.KD SL.UEM.TOTL.ZS SI.POV.GINI SP.DYN.LE00.IN SE.PRM.CMPT.ZS EN.GHG.ALL.PC.CE.AR5 NE.TRD.GNFS.ZS".split()
def verify(acquire=False):
    m=json.loads((OUT/"manifest.json").read_bytes())
    for i in ["SP.POP.TOTL",*SERIES]:
        pop=i=="SP.POP.TOTL"
        areas="USA;BRA;IND;WLD" if pop else "KEN;GBR;DEU;CHN;MEX;EUU"
        dates="1960:2025" if pop else "1995:2025"
        url=f"https://api.worldbank.org/v2/country/{areas}/indicator/{i}?source=2&date={dates}&format=json&per_page=300"
        path=RAW/("pop.json" if pop else i+".json")
        if acquire and not path.exists():
            time.sleep(2)
            body=fetch(url)
            check(json.loads(body)[0].get("total"),"API response")
            path.write_bytes(body)
        hdr,reference=json.loads(path.read_bytes())
        check(hdr["lastupdated"]==m["version"] and hdr["total"]==len(reference)==(264 if pop else 186),"API version or coverage")
        s=next(x for x in m["series"] if x["id"]==i)
        data=json.loads(gzip.decompress((OUT/s["path"]).read_bytes()))["rows"]
        available=0
        for r in reference:
            v=r["value"]
            x=data[r["countryiso3code"]][m["years"].index(int(r["date"]))]
            check(r["indicator"]["id"]==i and (x==v or v is not None and x is not None and math.isclose(x,v,rel_tol=1e-10,abs_tol=1e-8)),str(r)+" "+str(x))
            available+=v is not None
        print(i,available,len(reference)-available)

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--fetch",action="store_true")
    verify(cli.parse_args().fetch)
