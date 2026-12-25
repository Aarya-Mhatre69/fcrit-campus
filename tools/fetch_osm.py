"""Fetch the campus area from OpenStreetMap and write data/campus.json in local metres.
x = east, z = south, origin = centre of the complex. Data (c) OpenStreetMap contributors, ODbL."""
import json, math, urllib.request, xml.etree.ElementTree as ET, pathlib
LA, LO, D = 19.07655, 72.99130, .0027
root = pathlib.Path(__file__).resolve().parent.parent
u = f"https://api.openstreetmap.org/api/0.6/map?bbox={LO-D},{LA-D},{LO+D},{LA+D}"
x = ET.fromstring(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "campus-map/1.0"}), timeout=60).read())
kx = 111320 * math.cos(math.radians(LA)); ky = 110650
N = {n.get("id"): [round((float(n.get("lon"))-LO)*kx, 2), round(-(float(n.get("lat"))-LA)*ky, 2)] for n in x.iter("node")}
out = []
for w in x.iter("way"):
    t = {k.get("k"): k.get("v") for k in w.iter("tag")}
    if "hostel" in t.get("name", "").lower(): del t["name"]  # hostels stay unlabelled
    p = [N[k.get("ref")] for k in w.iter("nd") if k.get("ref") in N]
    if len(p) > 1 and any(k in t for k in ("building", "highway", "leisure", "natural", "landuse", "amenity")):
        out.append({"id": int(w.get("id")), "t": {k: v for k, v in t.items() if k in ("building", "highway", "leisure", "natural", "landuse", "amenity", "name", "sport", "building:levels")}, "p": p})
(root/"data/campus.json").write_text(json.dumps(out, separators=(",", ":")))
print(len(out), "ways")
