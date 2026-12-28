"""Geographical crosswalk, explicitly bounded to the reviewed WDI economy list."""
from collections import Counter

# Analytical subregions. Keep separate from provider region/income memberships.
GROUPS = {
    "Northern America":"BMU CAN GRL USA",
    "Central America":"BLZ CRI GTM HND MEX NIC PAN SLV",
    "Caribbean":"ABW ATG BHS BRB CUB CUW CYM DMA DOM GRD HTI JAM KNA LCA MAF PRI SXM TCA TTO VCT VGB VIR",
    "South America":"ARG BOL BRA CHL COL ECU GUY PER PRY SUR URY VEN",
    "Northern Africa":"DZA EGY LBY MAR SDN TUN",
    "Western Africa":"BEN BFA CIV CPV GHA GIN GMB GNB LBR MLI MRT NER NGA SEN SLE TGO",
    "Middle Africa":"AGO CAF CMR COD COG GAB GNQ STP TCD",
    "Eastern Africa":"BDI COM DJI ERI ETH KEN MDG MOZ MUS MWI RWA SOM SSD SYC TZA UGA ZMB ZWE",
    "Southern Africa":"BWA LSO NAM SWZ ZAF",
    "Northern Europe":"CHI DNK EST FIN FRO GBR IMN IRL ISL LTU LVA NOR SWE",
    "Southern Europe":"ALB AND BIH ESP GIB GRC HRV ITA MKD MLT MNE PRT SMR SRB SVN XKX",
    "Western Europe":"AUT BEL CHE DEU FRA LIE LUX MCO NLD",
    "Eastern Europe":"BGR BLR CZE HUN MDA POL ROU RUS SVK UKR",
    "Central Asia":"KAZ KGZ TJK TKM UZB",
    "Southern Asia":"AFG BGD BTN IND IRN LKA MDV NPL PAK",
    "Western Asia":"ARE ARM AZE BHR CYP GEO IRQ ISR JOR KWT LBN OMN PSE QAT SAU SYR TUR YEM",
    "Eastern Asia":"CHN HKG JPN KOR MAC MNG PRK",
    "South-eastern Asia":"BRN IDN KHM LAO MMR MYS PHL SGP THA TLS VNM",
    "Australia and New Zealand":"AUS NZL",
    "Melanesia":"FJI NCL PNG SLB VUT",
    "Micronesia":"FSM GUM KIR MHL MNP NRU PLW",
    "Polynesia":"ASM PYF TON TUV WSM",
}
TERRITORIES="ABW ASM BMU CUW CYM FRO GIB GRL GUM HKG IMN MAC MAF MNP NCL PRI PYF SXM TCA VGB VIR".split()
ALIASES = {
    "SOM":"Somalia","PRI":"Puerto Rico","TZA":"United Republic of Tanzania", "COD":"Democratic Republic of the Congo|DR Congo|Zaire",
    "COG":"Republic of the Congo","RUS":"Russia","BHS":"The Bahamas","TLS":"East Timor",
    "VEN":"Venezuela","CIV":"Ivory Coast|Côte d’Ivoire","SWZ":"eSwatini|Swaziland",
    "PSE":"Palestine","GMB":"Gambia","LAO":"Laos","VNM":"Vietnam","PRK":"North Korea",
    "KOR":"South Korea","KGZ":"Kyrgyzstan","IRN":"Iran","SYR":"Syria","TUR":"Turkey",
    "BRN":"Brunei","SVK":"Slovakia","CZE":"Czech Republic","YEM":"Yemen","EGY":"Egypt",
    "SRB":"Republic of Serbia","GBR":"UK","USA":"United States of America","MMR":"Burma",
    "MKD":"North Macedonia","CPV":"Cape Verde","BOL":"Bolivia","HKG":"Hong Kong","MAC":"Macao"
}
EU="AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE ISL LIE NOR CHE GBR".split()
OECD="AUS AUT BEL CAN CHL COL CRI CZE DNK EST FIN FRA DEU GRC HUN ISL IRL ISR ITA JPN KOR LVA LTU LUX MEX NLD NZL NOR POL PRT SVK SVN ESP SWE CHE TUR GBR USA".split()


def crosswalk(rows):
    regions = {c:g for g,v in GROUPS.items() for c in v.split()}
    out = {}
    for r in rows:
        c = r["Country Code"]
        agg = not r["Region"]
        if c in out or (c in regions) == agg:
            raise ValueError("Review geographic coverage " + c)
        iso = not agg and c not in ("XKX","CHI")
        a = r["2-alpha code"] if iso else ""
        kind = ("Aggregate" if agg else "Other economy" if c in ("CHI","XKX","PSE")
                else "Territory" if c in TERRITORIES else "Country")
        out[c]=dict(code=c, name=r["Table Name"], kind=kind, region=r["Region"],
                    income=r["Income Group"], subregion=regions.get(c,""),
                    iso2=a, iso3=c if iso else "", wb2=r["WB-2 code"],
                    eurostat=({"GRC":"EL","GBR":"UK"}.get(c,a) if c in EU else ""),
                    oecd=c if c in OECD else "",
                    aliases=sorted(set([r["Short Name"],*ALIASES.get(c,"").split("|")])-{"",r["Table Name"]}))
    if not regions.keys() <= out.keys() or len(out)!=265:
        raise ValueError("Unreviewed geographic change")
    print(Counter(r["kind"] for r in out.values()))
    return out
