"""Build the compact home globe only from the approved local geographic assets."""
from pathlib import Path
import json, math, hashlib, gzip, base64

root = Path(__file__).resolve().parents[1]
data = root / "public/observatory"
m = json.loads((data / "manifest.json").read_bytes())
s = next(x for x in m["series"] if x["id"] == "SP.POP.TOTL")
compressed = (data / s["path"]).read_bytes()
assert hashlib.sha256(compressed).hexdigest() == s["sha256"]
raw = gzip.decompress(compressed)
assert hashlib.sha256(raw).hexdigest() == s["decoded"]
block = json.loads(raw)
index = m["years"].index(2023)
places = []
# Representative points for the selector, not administrative boundaries or capitals.
for code, lon, lat in [("KEN", 38, 0), ("IND", 78, 22), ("JPN", 138, 36),
                      ("AUS", 134, -26), ("BRA", -49, -13), ("USA", -98, 39),
                      ("FRA", 2, 47), ("GHA", -1, 8)]:
    area = m["areas"][code]
    n = block["rows"][code][index]
    assert n is not None and area["kind"] == "Country"
    places.append(dict(code=code, name=area["name"], lon=lon, lat=lat, people=n))
# Rasterize Natural Earth paths at 1/2 degree using even-odd scanline pairs.
mask = bytearray(720 * 360 // 8)
for _, _, shape in json.loads((root / "src/evidence/world.json").read_bytes()):
    scans = {}
    for ring in shape.strip("Z").split("Z"):
        vertices = [tuple(map(float, p.split(","))) for p in ring.strip("M").split()]
        for (a, b), (c, d) in zip(vertices, vertices[1:] + vertices[:1]):
            for y in range(math.ceil(min(b, d)), math.ceil(max(b, d))):
                scans.setdefault(y, []).append(a + (c - a) * (y - b) / (d - b))
    for y, xs in scans.items():
        xs.sort()
        for left, right in zip(xs[::2], xs[1::2]):
            for x in range(math.ceil(left), math.ceil(right)):
                i = (y + 10) * 720 + x
                if 0 <= i < len(mask) * 8:
                    mask[i // 8] |= 1 << (i % 8)
out = dict(release=m["release"], edition=s["version"], url=s["url"], rights=s["rights"],
           places=places, land=base64.b64encode(mask).decode())
(root / "src/ui/atlas.json").write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf8")
