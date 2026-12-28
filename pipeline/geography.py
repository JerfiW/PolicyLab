"""Local public domain base map. Equirectangular, 110m scale, rounded coordinates."""
from pipeline.acquire import ROOT, cached
import json
url = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson'
def main():
    data = cached(url,False,False)["data"]
    shapes = []
    for feature in data["features"]:
        geom = feature["geometry"]
        p = feature["properties"]
        if p["ADMIN"] == "Antarctica":
            continue
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        path = "".join("M"+" ".join(f"{(x+180)*2:.1f},{(85-y)*2:.1f}" for x,y in ring)+"Z" for poly in polys for ring in poly)
        shapes.append([p["ADMIN"].replace("United States of America","United States"),p["CONTINENT"],path])
    (ROOT/"src/evidence/world.json").write_text(json.dumps(shapes,separators=(',',':')),encoding="utf8")
if __name__=='__main__':
    main()
