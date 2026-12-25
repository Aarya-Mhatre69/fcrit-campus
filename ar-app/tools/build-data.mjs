// Packs the campus map for the app: node tools/build-data.mjs
import fs from 'node:fs'; import { makeNav, LAKE } from './grid.mjs'; import { inside } from './shape.mjs';
const read = f => JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url))), ways = read('campus.json').concat(read('extra.json')), nav = makeNav(ways), near = p => p.some(([x, z]) => x > -190 && x < 230 && z > -200 && z < 270), r = p => p.map(q => q.map(v => Math.round(v * 10) / 10));
// The two palm beds along the main front, seen in the college photo. Same corners as BED in campus3d/life.js.
const A = -.0933, mp = (u, v) => [16.34 + Math.cos(A) * u + Math.sin(A) * v, 36.55 - Math.sin(A) * u + Math.cos(A) * v]; // from the main building's corner, as in campus3d/shared.js
const beds = [[[3, 34.7], [27, 40.1]], [[41, 34.7], [65.5, 40.1]]].map(([[a, c], [b, d]]) => [mp(a, c), mp(b, c), mp(b, d), mp(a, d)]);
for (let k = 0; k < nav.cost.length; k++) if (beds.some(b => inside(nav.G.x + k % nav.G.n * 2, nav.G.z + (k / nav.G.n | 0) * 2, b))) nav.cost[k] = 0;
const out = { grid: Array.from(nav.cost).join(''), places: read('places.json'), lake: LAKE, buildings: ways.filter(w => w.t.building && near(w.p)).map(w => ({ main: w.id === 1069815987 || undefined, p: r(w.p) })), roads: nav.roads.filter(w => near(w.p)).map(w => ({ w: w.w, p: r(w.p) })) };
fs.writeFileSync(new URL('../src/campus.js', import.meta.url), '// Made by tools/build-data.mjs. Map data (c) OpenStreetMap contributors, ODbL.\nexport default ' + JSON.stringify(out) + ';\n'); console.log(out.buildings.length, 'buildings,', out.roads.length, 'roads,', out.grid.length, 'cells');
