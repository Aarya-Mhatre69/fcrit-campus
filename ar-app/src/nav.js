// Campus positions, routes and turns. Local metres: x east, z south.
import campus from './campus.js';
const LA = 19.07655, LO = 72.9913, KX = 111320 * Math.cos(LA * Math.PI / 180), KY = 110650;
export const toLocal = (la, lo) => [(lo - LO) * KX, -(la - LA) * KY];
export const toGeo = (x, z) => [LA - z / KY, LO + x / KX];
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const offCampus = (x, z) => Math.hypot(Math.max(-95 - x, x - 130, 0), Math.max(-100 - z, z - 168, 0));
export const places = campus.places;

// ---- walkable grid, 2 m cells: 0 blocked, 1 road or path, 3 open ground ----
const n = 134, X0 = -90, Z0 = -98, N = n * n, cost = Uint8Array.from(campus.grid, Number), clampI = v => Math.min(n - 1, Math.max(0, v));
const at = k => [X0 + (k % n) * 2, Z0 + Math.floor(k / n) * 2];
const raw = (x, z) => clampI(Math.round((z - Z0) / 2)) * n + clampI(Math.round((x - X0) / 2));
function cell(x, z, ok = () => true) {
  const i = clampI(Math.round((x - X0) / 2)), j = clampI(Math.round((z - Z0) / 2)); let best = -1, bd = 1e9;
  for (let r = 0; r < 26 && r * r < bd; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
    const u = i + a, v = j + b, k = v * n + u; if (u < 0 || v < 0 || u >= n || v >= n || !cost[k] || !ok(k)) continue;
    const d = a * a + b * b; if (d < bd) { bd = d; best = k; }
  }
  return best;
}
export function flow(x, z) { // cheapest way to (x, z) from everywhere
  const d = new Float32Array(N).fill(1e9), next = new Int32Array(N).fill(-1), B = [[]], s = cell(x, z); d[s] = 0; B[0].push(s);
  for (let b = 0; b < B.length; b++) for (const k of B[b] || []) {
    if (d[k] < (b - 1) * 0.5 - 0.001) continue; const i = k % n, j = Math.floor(k / n);
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      if ((!p && !q) || i + p < 0 || j + q < 0 || i + p >= n || j + q >= n) continue;
      const m = (j + q) * n + i + p; if (!cost[m] || (p && q && (!cost[k + p] || !cost[k + q * n]))) continue;
      const c = d[k] + (cost[m] + cost[k]) / 2 * (p && q ? 1.414 : 1);
      if (c < d[m] - 1e-4) { d[m] = c; next[m] = k; const h = Math.ceil(c * 2); (B[h] = B[h] || []).push(m); }
    }
  }
  return { next, d, x, z };
}
function worst(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.ceil(L); let w = 0; for (let i = 0; i <= s; i++) { const c = cost[raw(a[0] + (b[0] - a[0]) * i / s, a[1] + (b[1] - a[1]) * i / s)]; if (!c) return 9; w = Math.max(w, c); } return w; }
export function route(f, x, z) {
  let k = cell(x, z, q => f.d[q] < 1e8); if (k < 0) return []; const p = [at(k)], c = [cost[k]];
  while (f.next[k] >= 0 && p.length < 900) { k = f.next[k]; p.push(at(k)); c.push(cost[k]); }
  if (Math.hypot(p[0][0] - x, p[0][1] - z) < 2) p[0] = [x, z];
  const o = [p[0]]; let i = 0; while (i < p.length - 1) { let j = Math.min(p.length - 1, i + 45); while (j > i + 1 && worst(p[i], p[j]) > Math.max(...c.slice(i, j + 1))) j--; i = j; o.push(p[i]); }
  const e = o[o.length - 1]; if (Math.hypot(e[0] - f.x, e[1] - f.z) > 0.5) o.push([f.x, f.z]); return o;
}

// ---- working along a route ----
export const length = p => p.reduce((s, a, i) => i ? s + Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) : 0, 0);
export const bearing = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[1])); // clockwise from north
export function along(p, m) {
  for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (L && m <= L) { const t = Math.max(0, m) / L; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } m -= L; }
  return p[p.length - 1];
}
// Turns are worked out once per route, so directions cannot flicker with GPS noise.
export function turns(p) {
  const L = length(p), o = []; let run = null;
  for (let m = 3; m < L - 3; m += 0.5) { const q = along(p, m), t = wrap(bearing(q, along(p, Math.min(L, m + 6))) - bearing(along(p, Math.max(0, m - 6)), q)); if (Math.abs(t) > 0.6) { if (run && Math.sign(run.t) === Math.sign(t)) { if (Math.abs(t) > Math.abs(run.t)) { run.t = t; run.m = m; } } else o.push(run = { m, t }); } else run = null; }
  return o;
}
// What the turn card shows. face: where the camera points. m: metres walked along p.
export function instruction(p, list, m, face) {
  const L = length(p), left = L - m, rel = wrap(bearing(along(p, m), along(p, Math.min(L, m + 5))) - face), t = list.find(q => q.m > m - 1);
  if (left > 6 && Math.abs(rel) > 2.1) return { icon: 'back', text: 'Turn Around', m: null, side: Math.sign(rel) };
  if (left > 6 && Math.abs(rel) > 0.95) return { icon: rel > 0 ? 'right' : 'left', text: rel > 0 ? 'Turn Right' : 'Turn Left', m: null, side: Math.sign(rel) };
  if (t && t.m - m <= 40) return { icon: t.t > 0 ? 'right' : 'left', text: t.t > 0 ? 'Turn Right' : 'Turn Left', m: Math.max(0, t.m - m) };
  if (!t && left <= 25) return { icon: 'end', text: 'Almost There', m: left };
  return { icon: 'on', text: 'Go Straight', m: t ? t.m - m : left };
}

// ---- GPS smoothing with a walking-speed model ----
export class Locator {
  constructor() { this.x = this.z = this.vx = this.vz = 0; this.p = 1e6; this.c = 0; this.q = 1; this.t = 0; this.seen = 0; this.acc = null; this.far = 0; this.hand = null; }
  tick(t) {
    const d = this.t ? Math.min(20, Math.max(0, t - this.t)) : 0; this.t = t; if (!d) return;
    if (t - this.seen > 4) { this.vx = this.vz = 0; this.c = 0; } // no fix for a while: stop guessing
    this.x += this.vx * d; this.z += this.vz * d; const a = 0.09;
    this.p += 2 * this.c * d + this.q * d * d + a * d ** 3 / 3; this.c += this.q * d + a * d * d / 2; this.q = Math.min(2, this.q + a * d);
  }
  fix(x, z, acc, t) {
    this.tick(t); const r = Math.max(4, acc) ** 2, dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); this.acc = acc;
    if (this.ready && d > 60 && d > acc * 2) { if (++this.far < 3) return; this.p = 1e6; this.c = 0; this.q = 1; this.vx = this.vz = 0; }
    this.far = 0; this.seen = t; const k = this.p / (this.p + r), g = this.c / (this.p + r);
    this.x += dx * k; this.z += dz * k; this.vx += dx * g; this.vz += dz * g; this.q -= g * this.c; this.c *= 1 - k; this.p *= 1 - k;
    const v = Math.hypot(this.vx, this.vz); if (v > 2.5) { this.vx *= 2.5 / v; this.vz *= 2.5 / v; }
    if (this.hand && Math.hypot(this.x - this.hand[0], this.z - this.hand[1]) > 15) this.hand = null; // you have walked on
  }
  pin(x, z, t) { Object.assign(this, { x, z, vx: 0, vz: 0, p: 9, c: 0, q: 1, t, seen: t, far: 0, acc: null, hand: [x, z] }); }
  get ready() { return this.p < 1e5; }
}

// ---- one walk to one place ----
const flows = {};
export class Trip {
  constructor(place, x, z) { this.place = place; this.flow = flows[place.id] = flows[place.id] || flow(place.x, place.z); this.plan(x, z); }
  plan(x, z) { this.p = route(this.flow, x, z); this.L = length(this.p); this.turns = this.p.length > 1 ? turns(this.p) : []; this.m = 0; this.out = 0; }
  follow(x, z, acc, dt) { // slide along the plan; replan after 4 s well away from it
    let best = 1e9, bm = this.m;
    for (let m = Math.max(0, this.m - 6); m <= Math.min(this.L, this.m + 22); m += 0.5) { const q = along(this.p, m), d = Math.hypot(q[0] - x, q[1] - z) + Math.abs(m - this.m) * 0.04; if (d < best) { best = d; bm = m; } }
    this.m = bm; this.out = best > Math.max(13, Math.min(25, acc || 0)) ? this.out + dt : 0; if (this.out > 4) { this.plan(x, z); return true; } return false;
  }
  get pos() { return along(this.p, this.m); }
  get left() { return this.L - this.m; }
  arrived(x, z, acc, dt) { // needs a decent fix, held for 2.5 s. acc is null after you set the spot by hand
    const here = (acc === null || acc <= 20) && (Math.hypot(x - this.place.x, z - this.place.z) < this.place.r || this.left < 3); this.held = here ? (this.held || 0) + dt : 0; return this.held > 2.5;
  }
  say(face) { return instruction(this.p, this.turns, this.m, face); }
}
export function distances(x, z) { const f = flow(x, z), o = {}; for (const p of places) o[p.id] = Math.round(length(route(f, p.x, p.z)) / 5) * 5; return o; }
