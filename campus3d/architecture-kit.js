// Geometry builder and painted materials for the buildings. Metres everywhere.
import * as THREE from 'three';
import { rng, canvas, texture, area } from './shared.js';

// ---- a local frame: x along the wall, y up, z outwards ----
export const at = (x, z, a = 0, y = 0) => ({ x, y, z, c: Math.cos(a), s: Math.sin(a), a, o: (x * .37 + z * .61) % 50 });
export const sub = (M, x, y, z, a = 0) => ({ ...at(M.x + M.c * x + M.s * z, M.z - M.s * x + M.c * z, M.a + a, M.y + y) });
const matrix = M => new THREE.Matrix4().makeRotationY(M.a).setPosition(M.x, M.y, M.z);
const C = new THREE.Color(), cache = new Map(), rgb = k => { let v = cache.get(k); if (!v) { C.set(k); cache.set(k, v = [C.r, C.g, C.b]); } return v; };
const dim = new Map(); export const shade = (k, f) => { const id = k + f; let v = dim.get(id); if (!v) dim.set(id, v = '#' + C.set(k).multiplyScalar(f).getHexString()); return v; };

// Vertices carry D = [metres below the ledge above, metres above the ground, how dirty]
export class Mesher {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.d = []; this.i = []; }
  quad(M, pts, n, uv, color, D) {
    const k = this.p.length / 3, q = rgb(color), nx = M.c * n[0] + M.s * n[2], nz = -M.s * n[0] + M.c * n[2];
    for (let i = 0; i < 4; i++) { const a = pts[i], t = D && D[i]; this.p.push(M.x + M.c * a[0] + M.s * a[2], M.y + a[1], M.z - M.s * a[0] + M.c * a[2]); this.n.push(nx, n[1], nz); this.u.push(uv[i][0], uv[i][1]); this.c.push(q[0], q[1], q[2]); t ? this.d.push(t[0], t[1], t[2]) : this.d.push(9, 9, 0); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // base centre (x, y, z). skip: faces to leave out (f b l r t d). led: height of the ledge the rain runs from. g: dirt
  box(M, x, y, z, w, h, d, color, skip = 'd', g = 1, led = y + h) {
    const X0 = x - w / 2, X1 = x + w / 2, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, o = M.o, up = M.y;
    const q = rgb(color), yb = y + up, yt = Y1 + up, dl = led - y, dt = led - Y1;
    const side = (ax, az, bx, bz, nx, nz, a, b) => { const k = this.p.length / 3, wx = M.x + M.c * ax + M.s * az, wz = M.z - M.s * ax + M.c * az, vx = M.x + M.c * bx + M.s * bz, vz = M.z - M.s * bx + M.c * bz, X = M.c * nx + M.s * nz, Z = -M.s * nx + M.c * nz;
      this.p.push(wx, yb, wz, vx, yb, vz, vx, yt, vz, wx, yt, wz); this.n.push(X, 0, Z, X, 0, Z, X, 0, Z, X, 0, Z); this.u.push(a, yb, b, yb, b, yt, a, yt); this.c.push(q[0], q[1], q[2], q[0], q[1], q[2], q[0], q[1], q[2], q[0], q[1], q[2]); this.d.push(dl, yb, g, dl, yb, g, dt, yt, g, dt, yt, g); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    if (!skip.includes('f')) side(X0, Z1, X1, Z1, 0, 1, X0 + o, X1 + o);
    if (!skip.includes('b')) side(X1, Z0, X0, Z0, 0, -1, -X1 + o, -X0 + o);
    if (!skip.includes('l')) side(X0, Z0, X0, Z1, -1, 0, Z0 + o, Z1 + o);
    if (!skip.includes('r')) side(X1, Z1, X1, Z0, 1, 0, -Z1 + o, -Z0 + o);
    if (skip.includes('t') && skip.includes('d')) return;
    const uv = [[X0 + o, -Z1], [X1 + o, -Z1], [X1 + o, -Z0], [X0 + o, -Z0]], T = [9, 9, g * .6], F = [T, T, T, T];
    if (!skip.includes('t')) this.quad(M, [[X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0]], [0, 1, 0], uv, color, F);
    if (!skip.includes('d')) this.quad(M, [[X0, y, Z0], [X1, y, Z0], [X1, y, Z1], [X0, y, Z1]], [0, -1, 0], uv, shade(color, .62), F);
  }
  face(M, x, y, z, w, h, uv, color = '#ffffff') { this.quad(M, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], [0, 0, 1], uv, color); }
  add(geo, M, color, D = [9, 9, .5]) { geo.applyMatrix4(matrix(M)); const k = this.p.length / 3, a = geo.attributes, q = rgb(color), n = a.position.count; for (const v of a.position.array) this.p.push(v); for (const v of a.normal.array) this.n.push(v); for (const v of a.uv.array) this.u.push(v); for (let i = 0; i < n; i++) { this.c.push(...q); this.d.push(...D); } if (geo.index) for (const v of geo.index.array) this.i.push(v + k); else for (let i = 0; i < n; i++) this.i.push(k + i); }
  // flat or folded polygon; y is a number or a function of (x, z)
  poly(p, y, color, g = .6) { const s = new THREE.Shape(p.map(q => new THREE.Vector2(q[0], -q[1]))), geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, typeof y === 'function' ? y(x, z) : y); U.setXY(i, x, -z); } if (typeof y === 'function') geo.computeVertexNormals(); this.add(geo, at(0, 0), color, [9, 9, g]); }
  mesh(mat, cast = true) { if (!this.i.length) return null; const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('dirt', F(this.d, 3)); g.setIndex(new THREE.Uint32BufferAttribute(this.i, 1)); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
// walls run so that +z points out of the footprint
export const edgesOf = p0 => { const p = p0.slice(), e = p[p.length - 1]; if (p[0][0] === e[0] && p[0][1] === e[1]) p.pop(); if (area(p) > 0) p.reverse(); return p; };
// part of a polygon on one side of the line through (x, z) with normal (nx, nz)
export const clip = (p, x, z, nx, nz) => { const out = [], f = q => (q[0] - x) * nx + (q[1] - z) * nz; p.forEach((a, i) => { const b = p[(i + 1) % p.length], A = f(a), B = f(b); if (A >= 0) out.push(a); if (A * B < 0) { const t = A / (A - B); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return out; };

// ---- painted textures ----
// tiling value noise, 0..1
function field(S, seed, octaves) { const R = rng(seed), f = new Float32Array(S * S); let sum = 0; for (const [n, amp] of octaves) { sum += amp; const l = new Float32Array(n * n).map(() => R()), k = n / S, X = new Int32Array(S), T = new Float32Array(S); for (let i = 0; i < S; i++) { const v = i * k; X[i] = v | 0; const t = v - X[i]; T[i] = t * t * (3 - 2 * t); } for (let j = 0; j < S; j++) { const a = X[j] * n, b = (X[j] + 1) % n * n, v = T[j]; for (let i = 0; i < S; i++) { const c = X[i], d = (c + 1) % n, u = T[i], p = l[a + c], q = l[b + c]; f[j * S + i] += amp * ((p + (l[a + d] - p) * u) * (1 - v) + (q + (l[b + d] - q) * u) * v); } } } for (let i = 0; i < f.length; i++) f[i] /= sum; return f; }
const paint = (S, fn) => { const [c, g] = canvas(S), d = g.createImageData(S, S), a = d.data; for (let i = 0; i < S * S; i++) { const v = fn(i % S, i / S | 0, i); a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return [c, g]; };
function normals(S, h, k) { const o = [0, 0, 0]; const [c] = paint(S, (x, y, i) => { const a = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) * k, b = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * k, l = 127.5 / Math.sqrt(a * a + b * b + 1); o[0] = 127.5 - a * l; o[1] = 127.5 + b * l; o[2] = 127.5 + l; return o; }); return c; }

function plaster(S) { const h = field(S, 3, [[8, .5], [32, .7], [128, 1], [S / 2, .9]]), o = [0, 0, 0], [c, g] = paint(S, (x, y, i) => { const v = 243 + (h[i] - .5) * 34; o[0] = v; o[1] = v - 1; o[2] = v - 3; return o; }), R = rng(4);
  g.lineWidth = 1; for (let i = 0; i < 5 && S > 256; i++) { let x = R() * S, y = R() * S, a = R() * 6; g.strokeStyle = 'rgba(95,82,70,.2)'; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (R() - .5) * 1.3; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); } g.stroke(); }
  return [texture(c, { repeat: [1 / 3, 1 / 3] }), texture(normals(S, h, 1.6), { repeat: [1 / 3, 1 / 3], srgb: false })]; }
function concrete(S) { const h = field(S, 9, [[4, 1], [16, .8], [64, .7], [S / 2, .6]]), q = field(S, 10, [[6, 1], [24, .5]]), o = [0, 0, 0], [c, g] = paint(S, (x, y, i) => { const v = 208 + (h[i] - .5) * 60 - Math.max(0, q[i] - .55) * 70; o[0] = v; o[1] = v - 3; o[2] = v - 9; return o; }), R = rng(12);
  for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,250,240' : '80,74,68'},${.05 + R() * .08})`; g.fillRect(R() * S * .8, R() * S * .8, 30 + R() * S * .25, 20 + R() * S * .2); } g.strokeStyle = 'rgba(60,54,48,.4)'; g.lineWidth = S / 256; for (const k of [0, S / 2]) { g.beginPath(); g.moveTo(k + 1, 0); g.lineTo(k + 1, S); g.moveTo(0, k + 1); g.lineTo(S, k + 1); g.stroke(); }
  return texture(c, { repeat: [1 / 11, 1 / 11] }); }
function sheet(S) { // corrugated metal: ribs run along v, seams every metre
  const n = field(S, 15, [[8, 1], [64, .5]]), h = new Float32Array(S * S), o = [0, 0, 0]; for (let i = 0; i < S * S; i++) h[i] = Math.pow(.5 + .5 * Math.sin((i % S) / S * Math.PI * 2 * 16), .6) * 3;
  const [c, g] = paint(S, (x, y, i) => { const v = 196 + (n[i] - .5) * 30 + h[i] * 9 - (x % (S / 4) < 3 ? 45 : 0); o[0] = v; o[1] = v; o[2] = v; return o; }), R = rng(5); for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, l = S * (.1 + R() * .3), q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(120,72,44,.3)'); q.addColorStop(1, 'rgba(120,72,44,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 7, l); }
  return [texture(c, { repeat: [1 / 4, 1 / 6] }), texture(normals(S, h, .55), { repeat: [1 / 4, 1 / 6], srgb: false })]; }
// r: large patches, g: rain streaks under a ledge (v = 0 at the ledge), b: medium noise
function weather() { const S = 256, a = field(S, 21, [[3, 1], [7, .7], [19, .4]]), b = field(S, 22, [[16, 1], [48, .8]]), R = rng(23), o = [0, 0, 0], k = new Float32Array(S), l = new Float32Array(S); for (let i = 0; i < 46; i++) { const x = R() * S | 0, w = 1 + R() * 5 | 0, s = .25 + R() * .75, t = .2 + R() * .8; for (let j = -w; j <= w; j++) { const q = (x + j + S) % S, v = s * (1 - Math.abs(j) / (w + 1)); if (v > k[q]) { k[q] = v; l[q] = t; } } }
  const [c] = paint(S, (x, y, i) => { const v = y / S; o[0] = a[i] * 255; o[1] = 255 * Math.min(1, k[x] * Math.max(0, 1 - v / (l[x] || 1)) ** 1.3 + .3 * Math.max(0, 1 - v * 7)); o[2] = b[i] * 255; return o; }); const t = texture(c, { srgb: false }); t.flipY = false; return t; }

// window atlas, 4 x 4: 0-7 main building casements, 8-10 wide windows, 11 glass doors, 12-14 plain windows, 15 wooden door
export const cell = k => { const x = k % 4 / 4, y = 1 - ((k >> 2) + 1) / 4, e = .0035; return [[x + e, y + e], [x + .25 - e, y + e], [x + .25 - e, y + .25 - e], [x + e, y + .25 - e]]; };
function windows(low) { const T = low ? 256 : 512, S = T * 4, [c, g] = canvas(S), [rc, k] = canvas(low ? 512 : 1024), R = rng(31), q = T / 256, rk = rc.width / S; g.fillStyle = '#20252a'; g.fillRect(0, 0, S, S); k.fillStyle = '#000e00'; k.fillRect(0, 0, S, S); k.scale(rk, rk);
  for (let n = 0; n < 16; n++) { const X = n % 4 * T, Y = (n >> 2) * T; g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip(); g.translate(X, Y); g.scale(q, q); k.save(); k.translate(X, Y); k.scale(q, q);
    const wide = n >= 8 && n < 11, plain = n >= 12 && n < 15, fr = plain ? ['#d9d6cf', '#6d5038', '#3a3d40'][n - 12] : n === 15 ? '#5a3c28' : '#26292d', bar = (x, y, w, h, col = fr) => { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.16)'; w > h ? g.fillRect(x, y, w, 1.3) : g.fillRect(x, y, 1.3, h); k.fillStyle = '#009000'; k.fillRect(x, y, w, h); };
    if (n === 15) { bar(0, 0, 256, 256, '#7d5a40'); g.fillStyle = 'rgba(30,18,10,.35)'; for (const x of [22, 140]) for (const y of [20, 136]) g.fillRect(x, y, 94, 98); bar(124, 0, 6, 256); g.restore(); k.restore(); continue; }
    let v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#161b20'); v.addColorStop(.55, '#2b343b'); v.addColorStop(1, '#222a2f'); g.fillStyle = v; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${R() < .5 ? '150,140,120' : '60,95,140'},${.08 + R() * .2})`; g.fillRect(R() * 230, 130 + R() * 90, 14 + R() * 50, 70); } g.fillStyle = 'rgba(235,240,235,.35)'; for (let i = 0; i < 2; i++) g.fillRect(20 + R() * 150, 30 + R() * 34, 50 + R() * 30, 3); // things in the room, a tube light
    const panes = n === 11 ? 4 : wide ? 4 : 3, pw = 256 / panes, tr = n === 11 ? 58 : wide ? 74 : 78; // blinds and curtains
    if (!wide && n !== 11) for (let i = 0; i < panes; i++) { const h = plain ? (R() < .5 ? 0 : 256 * R()) : n === 3 || n === 6 ? 78 : [78, 170, 256, 0, 225, 78, 0, 100][n] * (.93 + R() * .1); if (h < 4) continue; const w = R() < .7 ? pw : pw * .55, t = plain ? ['#cdbfa6', '#a9b3b8', '#c9c2b4'][i] : ['#b9bfc0', '#c6c8c4', '#aab2b6'][R() * 3 | 0]; g.fillStyle = t; g.fillRect(i * pw, 0, w, h); for (let s = 0; s < w; s += 9) { g.fillStyle = `rgba(70,80,90,${.06 + R() * .16})`; g.fillRect(i * pw + s, 0, 4, h); } }
    v = g.createLinearGradient(0, 0, 256, 256); v.addColorStop(0, 'rgba(120,160,195,.26)'); v.addColorStop(.5, 'rgba(120,160,195,.05)'); v.addColorStop(1, 'rgba(20,30,40,.25)'); g.fillStyle = v; g.fillRect(0, 0, 256, 256); if (wide || n === 5) { g.fillStyle = 'rgba(120,155,190,.38)'; for (let i = 0; i < panes; i++) if (R() < .55) g.fillRect(i * pw, tr, pw, 256); }
    if (plain) { for (let y = 26; y < 250; y += 26) bar(0, y, 256, 3.2, n === 12 ? '#c8c5be' : '#4a4d50'); }
    const f = plain ? 9 : 11; bar(0, 0, 256, f); bar(0, 256 - f, 256, f); bar(0, 0, f, 256); bar(256 - f, 0, f, 256); for (let i = 1; i < panes; i++) bar(i * pw - f / 2, 0, f, 256); if (!plain) bar(0, tr, 256, f * .8); if (n < 8) for (let i = 0; i < panes; i++) bar(i * pw + pw / 2 - 2, 0, 4, tr);
    v = g.createLinearGradient(0, 0, 0, 80); v.addColorStop(0, 'rgba(0,0,0,.5)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 80); g.restore(); k.restore(); }
  return [texture(c, { wrap: false }), texture(rc, { srgb: false, wrap: false })]; }
function mirror() { const [c, g] = canvas(128); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#39434d'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 125, 128, 3); g.fillRect(0, 0, 3, 128); g.fillRect(125, 0, 3, 128); return texture(c, { wrap: false }); }

// what the glass sees, drawn as a panorama 45 m away: sky, a few clouds, trees and the block across the road
function surroundings() { const W = 1024, H = 512, [c, g] = canvas(W, H), R = rng(41), v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#5f94cf'); v.addColorStop(.3, '#8fbbe2'); v.addColorStop(.5, '#dbe8ee'); v.addColorStop(.5, '#6a747b'); v.addColorStop(1, '#8a8780'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = R() * W, y = 60 + R() * 170, r = 14 + R() * 46, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let x = -10; x < W; x += 7 + R() * 9) { const h = 9 + R() * 11; g.fillStyle = `rgb(${84 + R() * 18 | 0},${88 + R() * 16 | 0},${100 + R() * 16 | 0})`; g.beginPath(); g.ellipse(x, 262, 13, h, 0, 0, 7); g.fill(); }
  for (const [x, w, h] of [[650, 60, 22], [735, 75, 28], [840, 50, 20]]) { g.fillStyle = '#74808b'; g.fillRect(x, 256 - h, w, h); g.fillStyle = '#5d6872'; for (let i = 5; i < w - 6; i += 8) for (let y = 256 - h + 4; y < 252; y += 7) g.fillRect(x + i, y, 5, 3); }
  return texture(c); }

export function materials(low) {
  const S = low ? 256 : 512, W = weather(), env = surroundings(), [pm, pn] = plaster(S), [sm, sn] = sheet(S), [wm, wr] = windows(low);
  // rain streaks, dust near the ground, contact shade and large patches so nothing tiles visibly
  const age = (m, k = 1) => { m.onBeforeCompile = s => { s.uniforms.uW = { value: W }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 dirt;varying vec3 vDirt;varying vec2 vM;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvDirt=dirt;vM=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uW;varying vec3 vDirt;varying vec2 vM;').replace('#include <color_fragment>', `#include <color_fragment>
      float big=texture2D(uW,vM*.031+.13).r,mid=texture2D(uW,vM*.11).b,run=texture2D(uW,vec2(vM.x*.083,clamp(vDirt.x/3.2,0.004,.99))).g*step(vDirt.x,3.2);
      diffuseColor.rgb*=mix(1.,.88+.24*big,${(.9 * k).toFixed(2)})*(.95+.1*mid);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.49,.45),clamp(run*vDirt.z*(.3+.7*mid),0.,1.)*.62);
      float low_=clamp(1.-(vDirt.y+(mid-.5)*.7)/1.1,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.5),low_*low_*.75);
      diffuseColor.rgb*=1.-.42*exp(-max(vDirt.y,0.)*3.2);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.14*mid+.1*run,.2,1.);'); }; m.customProgramCacheKey = () => 'age' + k; return m; };
  // reflections without an environment pass: follow the mirrored ray to the panorama wall and look the colour up
  const glass = (m, f) => { m.onBeforeCompile = s => { s.uniforms.uE = { value: env }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uE;varying vec3 vW;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {vec3 v=normalize(vW-cameraPosition),n=inverseTransformDirection(normal,viewMatrix),r=reflect(v,n);float h=max(length(r.xz),.05);vec3 q=vec3(vW.x-46.,vW.y,vW.z-60.)*vec3(.5,1.,.5)+r*(45./h);vec2 uv=vec2(atan(q.z,q.x)*.1591549+.5,atan(q.y,length(q.xz))*.3183099+.5);
      vec3 e=textureLod(uE,uv,length(vW-cameraPosition)*.012).rgb;float k=pow(1.-clamp(-dot(v,n),0.,1.),5.);totalEmissiveRadiance+=e*(${f});}`); }; m.customProgramCacheKey = () => 'glass' + f; return m; };
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  return {
    wall: age(std({ map: pm, normalMap: low ? null : pn, normalScale: new THREE.Vector2(.3, .3), roughness: .92 })), roof: age(std({ map: concrete(S), roughness: .95 }), .8),
    sheet: age(std({ map: sm, normalMap: sn, roughness: .55, side: THREE.DoubleSide }), .7),
    win: glass(std({ map: wm, roughnessMap: wr, roughness: 1 }), '(.15+.75*k)*(1.-smoothstep(.2,.5,roughnessFactor))'),
    mirror: glass(std({ map: mirror(), color: '#39444e', roughness: .25 }), 'vec3(.72,.82,.9)*(.72+.28*k)*smoothstep(.006,.024,diffuseColor.r)'), metal: std({ roughness: .5 }),
  };
}
// all lettering on one sheet
export function signs(rows) { const W = 2048, H = 160, [c, g] = canvas(W, H * rows.length); rows.forEach(([t, bg, fg, font], i) => { g.fillStyle = bg; g.fillRect(0, i * H, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font; const w = g.measureText(t).width; g.save(); g.translate(W / 2, (i + .53) * H); g.scale(Math.min(1, W * .94 / w), 1); g.fillText(t, 0, 0); g.restore(); }); return new THREE.MeshStandardMaterial({ map: texture(c, { wrap: false }), roughness: .6, vertexColors: true }); }
