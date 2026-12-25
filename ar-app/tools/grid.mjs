// The walkable grid: 2 m cells, 0 blocked, 1 road or path, 3 open ground
import { inside, segDist } from './shape.mjs';
export const LAKE = [[-160, 143], [-88, 150], [-80, 60], [-69, -88], [-83, -115], [-90, -119], [-99, -119], [-108, -113], [-160, -48]];

export function makeNav(ways) {
  const G = { x: -90, z: -98, n: 134, s: 2 }, N = G.n * G.n, cost = new Float32Array(N), box = p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))];
  const solids = [...ways.filter(w => w.t.building).map(w => w.p), LAKE].map(p => ({ p, b: box(p) })), roads = ways.filter(w => w.t.highway).map(w => ({ p: w.p, w: ({ secondary: 6, tertiary: 5, residential: 4.4, service: 3.7 })[w.t.highway] || 1.8 }));
  const roadD = (x, z) => { let m = 1e9; for (const r of roads) for (let i = 1; i < r.p.length; i++) m = Math.min(m, segDist(x, z, r.p[i - 1], r.p[i])[0] - r.w); return m; };
  const blocked = (x, z, r) => solids.some(({ p, b }) => x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r && (inside(x, z, p) || p.some((a, i) => segDist(x, z, a, p[(i + 1) % p.length])[0] < r)));
  // Off-road ground costs three times as much: the map has no walls or fences, so mapped roads and paths are the safer bet.
  for (let k = 0; k < N; k++) { const x = G.x + k % G.n * 2, z = G.z + (k / G.n | 0) * 2; cost[k] = blocked(x, z, .8) ? 0 : roadD(x, z) < .6 ? 1 : 3; }
  const cell = (x, z, ok = () => true) => { const i = Math.min(G.n - 1, Math.max(0, Math.round((x - G.x) / 2))), j = Math.min(G.n - 1, Math.max(0, Math.round((z - G.z) / 2))); let best = -1, bd = 1e9; for (let r = 0; r < 26 && r * r < bd; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const u = i + a, v = j + b, k = v * G.n + u; if (u < 0 || v < 0 || u >= G.n || v >= G.n || !cost[k] || !ok(k)) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = k; } } return best; };
  function flow(x, z) { // cheapest way to one destination from everywhere
    const d = new Float32Array(N).fill(1e9), nx = new Int32Array(N).fill(-1), B = [[]], s = cell(x, z); d[s] = 0; B[0].push(s);
    for (let b = 0; b < B.length; b++) for (const k of B[b] || []) { if (d[k] < (b - 1) * .5 - .001) continue; const i = k % G.n, j = k / G.n | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q || i + p < 0 || j + q < 0 || i + p >= G.n || j + q >= G.n) continue; const m = (j + q) * G.n + i + p; if (!cost[m] || p && q && (!cost[k + p] || !cost[k + q * G.n])) continue; const c = d[k] + (cost[m] + cost[k]) / 2 * (p && q ? 1.414 : 1); if (c < d[m] - 1e-4) { d[m] = c; nx[m] = k; (B[Math.ceil(c * 2)] ||= []).push(m); } } }
    return { nx, d, x, z };
  }
  const at = k => [G.x + k % G.n * 2, G.z + (k / G.n | 0) * 2];
  const clear = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L); let worst = 0; for (let i = 0; i <= n; i++) { const k = cellRaw(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (!cost[k]) return 9; worst = Math.max(worst, cost[k]); } return worst; }, cellRaw = (x, z) => Math.min(G.n - 1, Math.max(0, Math.round((z - G.z) / 2))) * G.n + Math.min(G.n - 1, Math.max(0, Math.round((x - G.x) / 2)));
  function route(f, x, z) { // short list of corners, starting at the nearest walkable point
    let k = cell(x, z, q => f.d[q] < 1e8); if (k < 0) return []; const raw = [at(k)], top = [cost[k]]; while (f.nx[k] >= 0 && raw.length < 900) { k = f.nx[k]; raw.push(at(k)); top.push(cost[k]); }
    if (Math.hypot(raw[0][0] - x, raw[0][1] - z) < 2) raw[0] = [x, z]; const o = [raw[0]]; let i = 0; while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 45); while (j > i + 1 && clear(raw[i], raw[j]) > Math.max(...top.slice(i, j + 1))) j--; i = j; o.push(raw[i]); } // straighten without leaving the road
    const e = o[o.length - 1]; if (Math.hypot(e[0] - f.x, e[1] - f.z) > .5) o.push([f.x, f.z]); return o;
  }
  return { G, cost, flow, route, blocked, solids, roads };
}
