// Ground, roads, kerbs, road paint and the lake. Roads live in a distance field, so edges stay sharp at every zoom and junctions round off by themselves.
import * as THREE from 'three';
import { ways, way, roads, footprints, LAKE, MAIN, mp, S as SV, E as EV, inside, segDist, canvas, rng } from './shared.js';
import { MAP } from './nature-map.js';
export const NEAR = { x: -175, z: -145, size: 390, n: 512 }, FAR = { x: -1000, z: -1020, size: 2048, n: 512 };
const HALF = { secondary: 4.2, tertiary: 4.8, residential: 4, service: 3.3, footway: 1.1, path: 1.1 }, OWN = { 907498823: 2.6, 1071058972: 1.5 }; // drawn half widths; the lakeside lane and the lawn cross path are narrower on the ground
// the block north of the main building, on the satellite picture but not on the map; same place as in architecture.js
const BLOCKS = [[58.2, 12, 18.8, 14.4], [54.6, 1.6, 16.4, 5], [43, 10.8, 10.6, 15.4]].map(([x, z, w, d]) => ({ p: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + EV[0] * u + SV[0] * v, z + EV[1] * u + SV[1] * v]) }));
const foot = k => k === 'footway' || k === 'path';
export const drawn = roads.map(r => ({ ...r, h: OWN[r.id] || HALF[r.kind] || 2, foot: foot(r.kind) }));
// the lake: shared edge on the campus side, mapped bank on the far side
export const lakeEdge = (() => { const k = [[-245, 136], [-160, 143], [-88, 150], [-85.5, 120], [-80, 60], [-74.5, -14], [-69, -88], [-83, -115], [-90, -119], [-99, -119], [-108, -113], [-160, -48], [-256, 68], [-234, 91]], R = rng(5), o = [];
  k.forEach((a, i) => { const b = k[(i + 1) % k.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 9)), wild = i === 0 || i > 8; for (let j = 0; j < n; j++) { const t = j / n, w = wild && j ? (R() - .5) * 5 : 0; o.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * w, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * w, wild]); } }); return o; })();

const half = THREE.DataUtils.toHalfFloat, smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function band(G, pts, reach, hit, closed) { // visit every cell within reach of a polyline
  const c = G.size / G.n, m = pts.length - (closed ? 0 : 1);
  for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - reach - G.x) / c)), i1 = Math.min(G.n - 1, Math.ceil((Math.max(a[0], b[0]) + reach - G.x) / c)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - reach - G.z) / c)), j1 = Math.min(G.n - 1, Math.ceil((Math.max(a[1], b[1]) + reach - G.z) / c)), dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) { const z = G.z + (j + .5) * c - a[1]; for (let k = i0; k <= i1; k++) { const x = G.x + (k + .5) * c - a[0], t = Math.max(0, Math.min(1, (x * dx + z * dz) / q)), d = Math.hypot(x - dx * t, z - dz * t); if (d < reach) hit(j * G.n + k, d); } } }
}
function polyField(G, pts, D, reach) { // signed distance to a polygon, negative inside, kept as the minimum
  const n = G.n * G.n, t = polyField.t && polyField.t.length === n ? polyField.t : (polyField.t = new Float32Array(n).fill(99)), seen = []; band(G, pts, reach, (k, d) => { if (t[k] === 99) seen.push(k); if (d < t[k]) t[k] = d; }, true);
  const c = G.size / G.n, xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), i0 = Math.max(0, Math.floor((Math.min(...xs) - G.x) / c)), i1 = Math.min(G.n - 1, Math.ceil((Math.max(...xs) - G.x) / c)), j0 = Math.max(0, Math.floor((Math.min(...zs) - G.z) / c)), j1 = Math.min(G.n - 1, Math.ceil((Math.max(...zs) - G.z) / c));
  for (const k of seen) { const x = G.x + (k % G.n + .5) * c, z = G.z + ((k / G.n | 0) + .5) * c; D[k] = Math.min(D[k], inside(x, z, pts) ? -t[k] : t[k]); }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * G.n + i; if (t[k] === 99 && inside(G.x + (i + .5) * c, G.z + (j + .5) * c, pts)) D[k] = -reach; }
  for (const k of seen) t[k] = 99;
}
const rect = (u0, v0, u1, v1) => [mp(u0, v0), mp(u1, v0), mp(u1, v1), mp(u0, v1)];
export const GARDENS = [rect(3, 34.7, 27, 40.1), rect(41, 34.7, 65.5, 40.1)];
function fields(G, near) {
  const n = G.n * G.n, D = new Float32Array(n).fill(8), C = new Float32Array(n).fill(8), P = new Float32Array(n).fill(8), Kd = new Float32Array(n), own = new Int16Array(n).fill(-1), B = new Float32Array(n).fill(9), tmp = new Float32Array(n).fill(99), best = new Float32Array(n).fill(99), W = new Float32Array(n).fill(8);
  drawn.forEach((r, ri) => { if (!near && r.foot) return; const seen = [], reach = r.h + 8; band(G, r.p, reach, (k, d) => { if (tmp[k] === 99) seen.push(k); if (d < tmp[k]) tmp[k] = d; }); for (const k of seen) { const d = tmp[k] - r.h; if (r.foot) P[k] = Math.min(P[k], d); else { D[k] = smin(D[k], d, near ? 3.2 : .01); if (d < best[k]) { best[k] = d; C[k] = tmp[k]; own[k] = ri; } } tmp[k] = 99; } });
  for (const b of footprints.concat(BLOCKS)) { const xs = b.p[0][0], zs = b.p[0][1]; if (xs > G.x - 60 && xs < G.x + G.size + 60 && zs > G.z - 60 && zs < G.z + G.size + 60) polyField(G, b.p, B, near ? 9 : 12); }
  if (near) { const back = [rect(-3.5, -6, 90, 33)], front = [rect(-3.5, 32, 90, 43.5)], gar = new Float32Array(n).fill(9), fr = new Float32Array(n).fill(9), g = G; for (const p of back) polyField(g, p, P, 6); for (const p of front) polyField(g, p, fr, 6); for (const p of GARDENS) polyField(g, p, gar, 4); for (let k = 0; k < n; k++) { if (fr[k] < 6) { P[k] = Math.min(P[k], fr[k]); Kd[k] = fr[k] < .4 ? 1 : 0; } if (gar[k] < 4) P[k] = Math.max(P[k], -gar[k]); } }
  else { polyField(G, way(257479176).p.slice(0, -1), W, 30); }
  const o = new Uint16Array(n * 4); for (let k = 0; k < n; k++) { o[k * 4] = half(D[k]); o[k * 4 + 1] = half(C[k]); o[k * 4 + 2] = half(near ? P[k] : W[k]); o[k * 4 + 3] = half(Kd[k]); }
  const t = new THREE.DataTexture(o, G.n, G.n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const look = A => (x, z) => { const c = G.size / G.n, i = Math.floor((x - G.x) / c), j = Math.floor((z - G.z) / c); return i < 0 || j < 0 || i >= G.n || j >= G.n ? 8 : A[j * G.n + i]; };
  return { t, D, P, W, own, road: look(D), paver: look(P), build: look(B), water: look(W) };
}
export function makeFields() { const near = fields(NEAR, true), far = fields(FAR, false), isNear = (x, z) => x > NEAR.x + 1 && x < NEAR.x + NEAR.size - 1 && z > NEAR.z + 1 && z < NEAR.z + NEAR.size - 1;
  return { near, far, road: (x, z) => (isNear(x, z) ? near : far).road(x, z), build: (x, z) => (isNear(x, z) ? near : far).build(x, z), paver: near.paver, lake: (x, z) => inside(x, z, lakeEdge), water: far.water, isNear }; }
export const mapAt = (x, z) => { const i = Math.floor((x - MAP.x) / MAP.cell), j = Math.floor((z - MAP.z) / MAP.cell); if (i < 0 || j < 0 || i >= MAP.n || j >= MAP.n) return -1; return parseInt(MAP.d[j * MAP.n + i], 16); };

export function noiseTexture() { // three different tiling noises, one per channel
  const n = 256, o = new Uint8Array(n * n * 4), R = rng(12); for (let ch = 0; ch < 3; ch++) { const A = new Float32Array(n * n); let amp = 1, tot = 0; for (const f of ch === 2 ? [16, 32, 64, 128] : [4, 8, 16, 32, 64]) { const g = Float32Array.from({ length: f * f }, R), s = f / n, sx = new Float32Array(n), ix = new Int32Array(n); for (let i = 0; i < n; i++) { const x = i * s; ix[i] = x | 0; const q = x - ix[i]; sx[i] = q * q * (3 - 2 * q); } for (let j = 0; j < n; j++) { const a = ix[j] * f, b = (ix[j] + 1) % f * f, v = sx[j]; for (let i = 0; i < n; i++) { const c = ix[i], d = (c + 1) % f, u = sx[i], p = g[a + c] + (g[a + d] - g[a + c]) * u, q = g[b + c] + (g[b + d] - g[b + c]) * u; A[j * n + i] += (p + (q - p) * v) * amp; } } tot += amp; amp *= .55; } for (let k = 0; k < n * n; k++) o[k * 4 + ch] = Math.max(0, Math.min(255, ((A[k] / tot - .5) * 1.9 + .5) * 255)); }
  for (let k = 0; k < n * n; k++) o[k * 4 + 3] = 255; const t = new THREE.DataTexture(o, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
function detailTexture() { // red: grass blades, green: soil and grit, blue: asphalt
  const S = 512, R = rng(8), out = new Uint8Array(S * S * 4), lay = [];
  const wrap = (x, y, r, f) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -r && x + ox < S + r && y + oy > -r && y + oy < S + r) f(x + ox, y + oy); };
  { const g = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true }); g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, S, S); g.lineCap = 'round'; for (let i = 0; i < 9000; i++) { const v = 40 + i / 9000 * 120 + R() * 70 | 0, x = R() * S, y = R() * S, a = R() * 6.28, l = 6 + R() * 13; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + R() * 1.4; wrap(x, y, 20, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }); } lay.push(g); }
  { const g = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 7000; i++) { const v = 70 + R() * 130 | 0; g.fillStyle = `rgba(${v},${v},${v},.55)`; const r = .6 + R() * R() * 3.2; g.beginPath(); g.ellipse(R() * S, R() * S, r, r * .7, R() * 3, 0, 7); g.fill(); } for (let i = 0; i < 130; i++) { const x = R() * S, y = R() * S, r = 2 + R() * 3.5; wrap(x, y, 9, (X, Y) => { g.fillStyle = 'rgba(40,40,40,.6)'; g.beginPath(); g.ellipse(X - 1, Y - 1.4, r, r * .8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(205,205,205,.9)'; g.beginPath(); g.ellipse(X, Y, r, r * .75, 0, 0, 7); g.fill(); }); } lay.push(g); }
  { const g = Object.assign(document.createElement('canvas'), { width: S, height: S }).getContext('2d', { willReadFrequently: true }); g.fillStyle = '#7c7c7c'; g.fillRect(0, 0, S, S); for (let i = 0; i < 15000; i++) { const v = 60 + R() * 150 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; const r = 1 + R() * 2.2; g.fillRect(R() * S, R() * S, r, r); } g.strokeStyle = 'rgba(35,35,35,.55)'; g.lineWidth = 1.3; for (let i = 0; i < 4; i++) { let x = 60 + R() * 390, y = 60 + R() * 390, a = R() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 16; k++) { a += (R() - .5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; if (x < 6 || y < 6 || x > S - 6 || y > S - 6) break; g.lineTo(x, y); } g.stroke(); } lay.push(g); }
  lay.forEach((g, ch) => { const d = g.getImageData(0, 0, S, S).data; for (let k = 0; k < S * S; k++) out[k * 4 + ch] = d[k * 4]; }); for (let k = 3; k < out.length; k += 4) out[k] = 255;
  const t = new THREE.DataTexture(out, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function paverTexture() { const S = 512, [c, g] = canvas(S), R = rng(21); g.fillStyle = '#5b5650'; g.fillRect(0, 0, S, S); const w = 64, h = 32; for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 176 + R() * 58 | 0, x = i * w + (j % 2) * w / 2; g.fillStyle = `rgb(${v},${v - 3},${v - 7})`; for (const o of i < 0 ? [0, S] : [0]) { g.fillRect(x + 1.5 + o, j * h + 1.5, w - 3, h - 3); } } for (let i = 0; i < 6000; i++) { const v = R() < .5 ? 60 : 250; g.fillStyle = `rgba(${v},${v},${v},.08)`; g.fillRect(R() * S, R() * S, 2, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

// broad surface colours: red bare soil, green lawn, blue open light (dark under trees)
function zones(G, S, trees, near) {
  const [c, g] = canvas(S), k = S / G.size, T = p => [(p[0] - G.x) * k, (p[1] - G.z) * k], poly = (p, col) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...T(q))); g.closePath(); g.fillStyle = col; g.fill(); };
  g.fillStyle = 'rgb(120,40,255)'; g.fillRect(0, 0, S, S); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  { const [m, q] = canvas(MAP.n), I = q.createImageData(MAP.n, MAP.n); for (let i = 0; i < MAP.n * MAP.n; i++) { const v = parseInt(MAP.d[i], 16), s = v & 3; I.data.set(s === 1 ? [30, 170, 255, 255] : s === 2 ? [235, 60, 255, 255] : s === 3 ? [225, 190, 255, 255] : [115, 50, 255, 255], i * 4); } q.putImageData(I, 0, 0); const [x, z] = T([MAP.x, MAP.z]); g.drawImage(m, x, z, MAP.n * MAP.cell * k, MAP.n * MAP.cell * k); }
  if (near) { poly([[-25.4, 19], [-29.6, 75], [-1.8, 77.4], [2.8, 21]], 'rgb(12,235,255)'); poly([[-19, -49], [6, -47], [3, 5], [-23, 3]], 'rgb(40,205,255)'); poly([[42, -65], [80, -62], [77, -6], [38, -9]], 'rgb(235,205,255)'); for (const p of GARDENS) poly(p, 'rgb(10,245,255)'); }
  const [blob, bg] = canvas(64), q = bg.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgb(105,38,0)'); q.addColorStop(.6, 'rgba(105,38,0,.8)'); q.addColorStop(1, 'rgba(105,38,0,0)'); bg.fillStyle = q; bg.fillRect(0, 0, 64, 64);
  for (const t of trees) { const r = t.r * (near ? 1.12 : 1.25), out = Math.max(Math.abs(t.x - 20), Math.abs(t.z - 20)) > 122, h = out ? t.h * .32 : 0, [x, z] = T([t.x - h, t.z - h * 1.08]), R = r * k; g.globalAlpha = out ? .62 : .3; g.drawImage(blob, x - R, z - R, 2 * R, 2 * R); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
const C3 = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export function buildGround(ctx, F, noise, trees) {
  const { scene, low } = ctx, U = { uN: { value: F.near.t }, uF: { value: F.far.t }, uZ: { value: zones(NEAR, low ? 512 : 1024, trees, true) }, uY: { value: zones(FAR, 512, trees, false) }, uD: { value: detailTexture() }, uP: { value: paverTexture() }, uO: { value: noise } };
  const m = new THREE.MeshLambertMaterial({ color: '#fff' });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;uniform sampler2D uN,uF,uZ,uY,uD,uP,uO;').replace('#include <map_fragment>', `
    vec2 a=(vG-vec2(${NEAR.x}.,${NEAR.z}.))/${NEAR.size}.,b=(vG-vec2(${FAR.x}.,${FAR.z}.))/${FAR.size}.;vec2 e=min(a,1.-a);float k=smoothstep(.004,.03,min(e.x,e.y));
    vec4 n=texture2D(uN,a),f=texture2D(uF,b);vec3 z=mix(texture2D(uY,b).rgb,texture2D(uZ,a).rgb,k);if(min(b.x,1.-b.x)<.004||min(b.y,1.-b.y)<.004){f=vec4(8.,8.,30.,0.);z=vec3(.47,.16,.9);}
    vec3 o1=texture2D(uO,vG*.0042).rgb,o2=texture2D(uO,vG*.031+.37).rgb,o3=texture2D(uO,vG*.21).rgb;float fa=smoothstep(.15,.7,fwidth(vG.x)+fwidth(vG.y));o3=mix(o3,vec3(.5),fa);o2=mix(o2,texture2D(uO,mat2(.7,.72,-.72,.7)*vG*.0113).rgb,.3+fa*.6);
    vec3 d1=texture2D(uD,vG*.37).rgb,d2=texture2D(uD,mat2(.8,.6,-.6,.8)*vG*.113).rgb;float px=fwidth(vG.x)+fwidth(vG.y);vec3 dt=(d1*.62+d2*.38-.44)*1.5*(1.-smoothstep(.06,.45,px));
    float D=mix(f.x,n.x,k),C=mix(f.y,n.y,k),P=mix(8.,n.z,k),W=f.z;
    float mott=o1.r*.45+o2.g*.35+o3.b*.2;
    float soil=smoothstep(.34,.62,z.r+(mott-.5)*.95+(o3.r-.5)*.25),lawn=z.g,dusty=min(z.r,z.g);
    float verge=smoothstep(2.3,.1,D+(o3.g-.5)*2.2);soil=max(soil,verge*.85*(1.-.55*step(.8,lawn)));
    vec3 gr=mix(${C3('#66743a')},${C3('#85814c')},smoothstep(.35,.72,o2.r*.6+o1.b*.4));gr=mix(gr,${C3('#5f7238')},smoothstep(.45,.95,lawn));gr=mix(gr,${C3('#4c5c2e')},(1.-k)*.75);soil*=mix(.35,1.,k);gr*=.86+o3.r*.28;gr*=1.+dt.r*.95;
    vec3 so=mix(${C3('#8d6a4d')},${C3('#a08c6e')},smoothstep(.3,.75,o2.b*.5+o1.g*.5));so=mix(so,${C3('#a19481')},smoothstep(.45,.75,dusty));so=mix(so,${C3('#6d5a3e')},(1.-z.b)*.7);so*=(.88+o3.g*.24)*(1.+dt.g*.6);
    vec3 col=mix(gr,so,soil);
    float aa=max(px,.02)*.6;
    // pavers
    vec2 pv=vec2(dot(vG,vec2(${EV[0].toFixed(5)},${EV[1].toFixed(5)})),dot(vG,vec2(${SV[0].toFixed(5)},${SV[1].toFixed(5)})));vec3 pt=texture2D(uP,pv*.5).rgb;
    vec3 pc=mix(${C3('#b7ad9e')},${C3('#b98f7d')},n.w)*(pt*1.25)*(.84+o2.r*.2+o3.b*.14);pc=mix(pc,so*1.15,smoothstep(.55,.85,o3.r*.5+o2.g*.5)*.5);
    col=mix(col,pc,1.-smoothstep(-aa,aa,P));
    // asphalt
    float w=max(C-D,1.),tr=abs(C-w*.5)-.78;tr=exp(-tr*tr*9.);vec3 as=mix(${C3('#6c6a66')},${C3('#5b5a57')},o2.g);as*=.9+o3.b*.2;as*=1.+dt.b*.55;as=mix(as,as*.8,tr*.75*(.55+o2.r*.7));
    float pa=smoothstep(.655,.672,o2.r*.72+o1.b*.28+(o3.g-.5)*.05);as=mix(as,${C3('#4c4c4b')}*(1.+dt.b*.4),pa*.28);
    float dust=smoothstep(-1.25,.05,D+(o3.r-.5)*1.5)*(.35+.65*o2.b);as=mix(as,${C3('#ab9b80')}*(1.+dt.g*.3),dust*.5);
    col=mix(col,as,1.-smoothstep(-aa,aa,D-.1));
    // creek water far off
    float cr=1.-smoothstep(-2.,2.,W+(o2.g-.5)*9.);col=mix(col,mix(${C3('#5d6b5c')},${C3('#7d8b8c')},o1.r),cr);
    // light held back under crowns
    col*=mix(.42,1.,z.b);
    diffuseColor.rgb=col;`); };
  const sh = new THREE.Shape([[-1500, -1500], [1500, -1500], [1500, 1500], [-1500, 1500]].map(([x, z]) => new THREE.Vector2(x, -z))); sh.holes.push(new THREE.Path(lakeEdge.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); const G = new THREE.Mesh(g, m); G.receiveShadow = true; G.matrixAutoUpdate = false; scene.add(G);
  // earth bank going down into the water
  { const p = [], nn = [], ix = [], L = lakeEdge.length; lakeEdge.forEach(([x, z], i) => { const a = lakeEdge[(i + L - 1) % L], b = lakeEdge[(i + 1) % L]; let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (!inside(x + nx * 1.5, z + nz * 1.5, lakeEdge)) { nx = -nx; nz = -nz; } p.push(x, 0, z, x + nx * 2.6, -1.1, z + nz * 2.6); nn.push(nx * .35, .94, nz * .35, nx * .35, .94, nz * .35); const k = i * 2, j = (i + 1) % L * 2; ix.push(k, k + 1, j, j, k + 1, j + 1, k, j, k + 1, j, j + 1, k + 1); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); q.setIndex(ix); const M = new THREE.Mesh(q, m); M.receiveShadow = true; scene.add(M); }
  scene.add(water(noise, ctx));
}

function water(noise, ctx) {
  const e = []; for (const [i, p] of [[-245, 136], [-160, 143], [-88, 150], [-80, 60], [-69, -88], [-83, -115], [-108, -113], [-160, -48], [-256, 68], [-234, 91]].entries()) e.push(new THREE.Vector2(...p));
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { T: { value: 0 }, sun: { value: ctx.sunDir }, hz: { value: new THREE.Color('#d5e4ee') } }]); u.nz = { value: noise }; u.E = { value: e }; u.I = { value: [[-105.9, -43.3, 4, 4], [-107.6, 3, 8.5, 6], [-123.4, 21, 5.5, 5], [-131.3, 38, 3.6, 4], [-149.2, 47.5, 5.5, 4.5], [-157.3, 81, 3.7, 4], [-124.8, 78.3, 6, 5], [-121, 74, 4.4, 4.5]].map(a => new THREE.Vector4(...a)) };
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: u, vertexShader: '#include <fog_pars_vertex>\nvarying vec3 w;void main(){w=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nvarying vec3 w;uniform float T;uniform vec3 sun,hz;uniform sampler2D nz;uniform vec2 E[10];uniform vec4 I[8];
    void main(){vec3 V=cameraPosition-w;float ds=length(V);V/=ds;vec2 q=w.xz;vec2 a=texture2D(nz,q*.034+vec2(T*.006,T*.004)).rg-.5,b=texture2D(nz,q*.11-vec2(T*.013,-T*.009)).gb-.5;
    float calm=smoothstep(.35,.7,texture2D(nz,q*.0065).r);vec3 n=normalize(vec3((a+b)*(.03+.05*calm)/(1.+ds*.004),1.).xzy);
    vec3 R=reflect(-V,n);R.y=abs(R.y)+.001;float hr=length(R.xz);vec2 d=R.xz/max(hr,.001);float el=R.y/max(hr,.001),t=400.;
    for(int i=0;i<10;i++){vec2 A=E[i],B=E[i<9?i+1:0]-A,O=A-q;float c=d.x*B.y-d.y*B.x;float s=(O.x*B.y-O.y*B.x)/c,v=(O.x*d.y-O.y*d.x)/c;if(s>0.&&v>=0.&&v<=1.)t=min(t,s);}
    vec2 h=q+d*t;float top=(7.+6.*texture2D(nz,h*.03).r+3.*texture2D(nz,h*.13).b)/(t+2.);
    vec3 sky=mix(vec3(.72,.82,.88),vec3(.20,.38,.62),smoothstep(0.,.8,R.y));vec3 tree=vec3(.045,.066,.03)*(.7+.7*texture2D(nz,h*.09+vec2(0.,el)).r);
    float iso=0.;for(int i=0;i<8;i++){vec2 O=I[i].xy-q;float s=dot(O,d),p=abs(O.x*d.y-O.y*d.x)/I[i].z;if(s>-I[i].z*.3&&p<1.)iso=max(iso,1.-smoothstep(.75,1.1,el*max(s,1.)/(I[i].w*sqrt(1.-p*p)+.01)));}vec3 re=mix(tree,sky,smoothstep(top*.7,top*1.2,el)*(1.-iso));
    float fr=.035+.965*pow(1.-max(dot(V,n),0.),5.);float m1=texture2D(nz,q*.0052+.2).g,m2=texture2D(nz,q*.021).r;
    vec3 body=mix(vec3(.052,.068,.050),vec3(.115,.140,.130),smoothstep(.25,.85,m1*.75+m2*.25)*.6);body=mix(body,vec3(.15,.175,.165),smoothstep(60.,150.,q.y)*.55);
    vec3 c=body*1.15+re*max(fr,.09)*1.05;c+=vec3(1.,.93,.8)*pow(max(dot(R,sun),0.),900.)*.8;
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` });
  const g = new THREE.ShapeGeometry(new THREE.Shape(lakeEdge.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); g.translate(0, -.62, 0); ctx.tick.push((dt, t) => { m.uniforms.T.value = t; }); const W = new THREE.Mesh(g, m); W.matrixAutoUpdate = false; return W;
}

// ---- kerbs: the outline of the road field, followed, straightened and extruded ----
export function kerbs(F, geo) {
  const G = NEAR, n = G.n, D = F.near.D, own = F.near.own, c = G.size / n, next = new Map(), pt = new Map(), key = (k, s) => k * 2 + s, P = (k, s) => { const id = key(k, s); if (!pt.has(id)) { const i = k % n, j = k / n | 0, a = D[k], b = D[s ? k + n : k + 1], t = a / (a - b); pt.set(id, [G.x + (i + .5 + (s ? 0 : t)) * c, G.z + (j + .5 + (s ? t : 0)) * c, own[k]]); } return id; };
  for (let j = 2; j < n - 3; j++) for (let i = 2; i < n - 3; i++) { const k = j * n + i, a = D[k] < 0, b = D[k + 1] < 0, d = D[k + n] < 0, e = D[k + n + 1] < 0; if (a === b && b === d && d === e) continue; const top = () => P(k, 0), bot = () => P(k + n, 0), lef = () => P(k, 1), rig = () => P(k + 1, 1), L = (x, y) => next.set(x, y); // road kept on the left when walking along
    const q = a * 8 + b * 4 + e * 2 + d; if (q === 1) L(lef(), bot()); else if (q === 2) L(bot(), rig()); else if (q === 3) L(lef(), rig()); else if (q === 4) L(rig(), top()); else if (q === 5) { L(rig(), top()); L(lef(), bot()); } else if (q === 6) L(bot(), top()); else if (q === 7) L(lef(), top()); else if (q === 8) L(top(), lef()); else if (q === 9) L(top(), bot()); else if (q === 10) { L(top(), lef()); L(bot(), rig()); } else if (q === 11) L(top(), rig()); else if (q === 12) L(rig(), lef()); else if (q === 13) L(rig(), bot()); else if (q === 14) L(bot(), lef()); }
  const ends = new Set(next.values()), used = new Set(), chains = [], walk = s => { const o = []; let k = s; while (k !== undefined && !used.has(k)) { used.add(k); o.push(pt.get(k)); k = next.get(k); } if (k === s) o.push(pt.get(k)); if (o.length > 3) chains.push(o); };
  for (const s of next.keys()) if (!ends.has(s)) walk(s); for (const s of next.keys()) if (!used.has(s)) walk(s);
  const dp = (p, a, b, keep) => { let m = 0, w = 0; for (let i = a + 1; i < b; i++) { const d = segDist(p[i][0], p[i][1], p[a], p[b])[0]; if (d > m) { m = d; w = i; } } if (m > .07) { dp(p, a, w, keep); keep.push(w); dp(p, w, b, keep); } };
  for (const p of chains) { const keep = [0]; const mid = p.length >> 1; dp(p, 0, mid, keep); keep.push(mid); dp(p, mid, p.length - 1, keep); keep.push(p.length - 1); let q = keep.map(i => p[i]); const o = []; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = drawn[a[2]], pub = r && (r.kind === 'tertiary' || r.kind === 'secondary'), m = Math.max(1, Math.round(L / (pub ? (Math.hypot(a[0] - 100, a[1] - 60) < 120 ? 1.5 : 5) : 12))); for (let j = 0; j < m; j++) o.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m, pub]); } o.push(q[q.length - 1]);
    const N = o.map((_, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }), s0 = F.road(o[0][0] + N[0][0] * 1.2, o[0][1] + N[0][1] * 1.2) > 0 ? 1 : -1;
    for (let i = 0; i < o.length - 1; i++) { const a = o[i], b = o[i + 1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (F.paver(x, z) < -.1 && F.near.road(x, z) < 1 && drawn.some(r => r.foot && r.p.some((q, j) => j && segDist(x, z, r.p[j - 1], q)[0] < 1.5)) || F.build(x, z) < .5) continue; const w = .17 * s0, h = .13, A = [a[0] + N[i][0] * w, a[1] + N[i][1] * w], B = [b[0] + N[i + 1][0] * w, b[1] + N[i + 1][1] * w], col = a[2] ? (i % 2 ? '#e4e0d4' : '#3b3b3a') : (i % 3 ? '#b4ada0' : '#aaa294'), n0 = [-N[i][0] * s0, .15, -N[i][1] * s0];
      geo.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], n0, col); geo.quad([a[0], h, a[1]], [b[0], h, b[1]], [B[0], h - .02, B[1]], [A[0], h - .02, A[1]], [0, 1, 0], col); const o1 = [N[i][0] * s0 * .09, N[i][1] * s0 * .09], o2 = [N[i + 1][0] * s0 * .09, N[i + 1][1] * s0 * .09]; geo.quad([A[0], h - .02, A[1]], [B[0], h - .02, B[1]], [B[0] + o2[0], 0, B[1] + o2[1]], [A[0] + o1[0], 0, A[1] + o1[1]], [-n0[0] * .4, .9, -n0[2] * .4], '#8f8168'); } }
}
// dashed centre lines, public roads only
export function roadPaint(F, geo) { for (const r of drawn) { if (r.kind !== 'tertiary' && r.kind !== 'secondary' && r.id !== 1148709846) continue; let run = 0; for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; for (let s = -run; s < L; s += 7.5) { const e = Math.min(L, s + 3), q = Math.max(0, s); if (e <= q) continue; const X = a[0] + x * (q + e) / 2, Z = a[1] + z * (q + e) / 2; if (Math.hypot(X - 20, Z - 30) > 330 || F.isNear(X, Z) && F.near.road(X, Z) < -r.h - .12) continue; const w = .07, P = (t, k) => [a[0] + x * t - z * w * k, .022, a[1] + z * t + x * w * k]; geo.quad(P(q, 1), P(e, 1), P(e, -1), P(q, -1), [0, 1, 0], '#d9d6cb'); } run = (L + run) % 7.5; } } }
