// Phone orientation and drawing the path on the real floor.
import { along, wrap } from './nav.js';
// expo-sensors gives Z-X-Y angles in radians. Android counts from east with north at zero, iPhone's frame is north-west-up, a quarter turn apart.
export function basis(rotation, ios) {
  const a = rotation.alpha + (ios ? Math.PI / 2 : 0), b = rotation.beta, g = rotation.gamma, [ca, sa, cb, sb, cg, sg] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g)];
  const world = (e, nn, u) => [e, u, -nn]; // east-north-up to x, y, z
  return { f: world(-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg), -cb * cg), u: world(-sa * cb, ca * cb, sb) };
}
// Browser angles are in degrees. On an iPhone, learn how far its free angle is from north while the phone is not upright, where the heading is steady.
export function northed() {
  let off = null; const D = Math.PI / 180, turn = a => ((a + 540) % 360 + 360) % 360 - 180;
  return ({ alpha, beta, gamma, absolute, webkitCompassHeading: h }) => {
    if (!Number.isFinite(alpha) || !Number.isFinite(beta)) return null;
    if (Number.isFinite(h)) { const want = turn(-h - alpha); if (off === null) off = want; else if (Math.abs(beta) < 65) off = turn(off + turn(want - off) * 0.05); } else if (!absolute) return null; else off = 0;
    return { alpha: (alpha + off) * D, beta: beta * D, gamma: gamma * D };
  };
}
export const look = (face, pitch) => ({ f: [Math.sin(face) * Math.cos(pitch), Math.sin(pitch), -Math.cos(face) * Math.cos(pitch)], u: [-Math.sin(face) * Math.sin(pitch), Math.cos(pitch), Math.cos(face) * Math.sin(pitch)] });
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function ease(a, b, k) { const f = norm(a.f.map((v, i) => v + (b.f[i] - v) * k)); let u = a.u.map((v, i) => v + (b.u[i] - v) * k); const d = dot(u, f); u = norm(u.map((v, i) => v - f[i] * d)); return { f, u }; }
export const turned = (b, a) => { const c = Math.cos(a), s = Math.sin(a), r = v => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c]; return { f: r(b.f), u: r(b.u) }; }; // clockwise from above
export const facing = b => Math.abs(b.f[1]) < 0.94 ? Math.atan2(b.f[0], -b.f[2]) : Math.atan2(b.u[0] * -Math.sign(b.f[1]), b.u[2] * Math.sign(b.f[1])); // phone held flat: use its top edge
const EYE = 1.4, FOV = 65 * Math.PI / 180;
export function projector(b, w, h) { const r = [b.f[1] * b.u[2] - b.f[2] * b.u[1], b.f[2] * b.u[0] - b.f[0] * b.u[2], b.f[0] * b.u[1] - b.f[1] * b.u[0]], F = h / 2 / Math.tan(FOV / 2); return (dx, y, dz) => { const v = [dx, y - EYE, dz], d = dot(v, b.f); return d < 0.25 ? null : [w / 2 + dot(v, r) / d * F, h / 2 - dot(v, b.u) / d * F, d]; }; }

const fmt = p => p.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
export function ribbon(path, m0, L, b, w, h) { // path on the floor from m0 onwards, as screen polygons
  const P = projector(b, w, h), end = Math.min(L, m0 + 42), o = along(path, m0), mid = [];
  const soft = m => { let x = 0, z = 0; for (let i = -2; i <= 2; i++) { const q = along(path, Math.min(L, Math.max(m0, m + i * 0.55))); x += q[0]; z += q[1]; } return [x / 5 - o[0], z / 5 - o[1]]; };
  for (let m = m0; m <= end; m += m - m0 < 8 ? 0.4 : 1) mid.push([m, ...soft(m)]);
  const runs = []; let run = null, y0 = -1e9, y1 = 1e9;
  mid.forEach(([, x, z], i) => { const a = mid[Math.max(0, i - 1)], c = mid[Math.min(mid.length - 1, i + 1)], dx = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.21, nz = dx / l * 0.21, A = P(x + nx, 0, z + nz), B = P(x - nx, 0, z - nz); if (A && B) { if (!run) runs.push(run = { a: [], b: [] }); run.a.push(A); run.b.push(B); y0 = Math.max(y0, A[1], B[1]); y1 = Math.min(y1, A[1], B[1]); } else run = null; });
  const chev = []; // fixed to the ground, so you walk over them
  for (let m = Math.ceil((m0 + 1.3) / 1.8) * 1.8; m < Math.min(end - 0.6, m0 + 20); m += 1.8) { const c = soft(m), d = soft(m + 0.3), l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, fx = (d[0] - c[0]) / l, fz = (d[1] - c[1]) / l, q = [[0, 0.34], [0.13, 0.08], [0.13, -0.16], [0, 0.1], [-0.13, -0.16], [-0.13, 0.08]].map(([s, k]) => P(c[0] + fx * k - fz * s, 0.01, c[1] + fz * k + fx * s)); if (q.every(Boolean)) chev.push(fmt(q)); }
  const e = path[path.length - 1], pin = L - m0 < 60 ? P(e[0] - o[0], 1.5, e[1] - o[1]) : null;
  return { runs: runs.filter(r => r.a.length > 1).map(r => fmt([...r.a, ...r.b.reverse()])), chev, y0: Math.min(h, y0), y1, pin };
}
export { wrap };
