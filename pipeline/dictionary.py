"""Create the human-readable coverage index from a validated release."""
from .observatory import json, OUT, Path


def build():
    m=json.loads((OUT/"manifest.json").read_bytes())
    lines=["# Indicator dictionary · "+m["release"],"",
           "Use the code in Choose indicator. Each series has an annual grid. Span is first to last nonmissing year anywhere. Areas include reporting aggregates. Counts exclude missing cells. A percent sign refers to the denominator in the indicator name or definition. WDI names and definitions follow series metadata. The two NEXUS IDs refer to partner shares aggregated over goods. WGI IDs refer to estimates in the named workbook sheet, with reported intervals in observation notes.","",
           "See the [manifest](../public/observatory/manifest.json) for full definitions, topic, source institutions, coverage arrays, original limitations, units, version, reuse links, retrieval times, aggregation and hashes. The [methods and data guide](OBSERVATORY.md) defines flags, export transformations and geography. Preserve credit on reuse.",""]
    for domain in sorted(set(s["domain"] for s in m["series"])):
        lines.extend(["## "+domain,"","| Series | Name | Unit | Span | Areas | Values |",
                      "|---|---|---|---|---:|---:|"])
        for s in m["series"]:
            if s["domain"]==domain:
                lines.append("| [{id}]({url}) | {name} | {unit} | {first}–{last} | {areas} | {count:,} |".format(**s))
        lines.append("")
    Path("docs/INDICATORS.md").write_text("\n".join(lines),encoding="utf8")


if __name__=="__main__":
    build()
