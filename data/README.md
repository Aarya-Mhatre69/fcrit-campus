# Map data

Metres on the ground: `x` east, `z` south, from the centre of the campus.

- `campus.json`: buildings, roads and water from OpenStreetMap, fetched with `python tools/fetch_osm.py`.
- `extra.json`: one building traced by eye from Esri World Imagery, about 3 m accurate.
- `places.json`: the places you can search for. `x` and `z` are where a walk ends, and `r` is how close counts as arrived, in metres.

After a change here, run `npm run map`, `npm run campus` and `npm test`.

© OpenStreetMap contributors. The files in this folder, and `ar-app/src/campus.js`, which is made from them, are under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
