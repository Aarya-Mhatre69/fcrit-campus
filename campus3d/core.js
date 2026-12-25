// Camera, light, labels, route and the message link to the app. The campus itself comes from the three modules below.
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { places, ways, mp, MAIN } from './shared.js';
import { buildArchitecture } from './architecture.js';
import { buildNature } from './nature.js';
import { buildLife } from './life.js';
const Q = new URLSearchParams(location.search || location.hash.slice(1)), V = (x, y, z) => new THREE.Vector3(x, y, z), shot = Q.has('shot');
const low = Q.get('q') === 'low' || (!Q.has('q') && (navigator.hardwareConcurrency || 8) <= 4);
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: shot });
let pr = Math.min(devicePixelRatio, low ? 1.25 : 2); renderer.setPixelRatio(pr); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 2, 1600), HAZE = '#dfeaf1'; scene.fog = new THREE.Fog(HAZE, 420, 1150);
{ // clear late-morning sky
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { h: { value: new THREE.Color(HAZE) } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 h;float n(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+1.),f.x),f.y);}
    void main(){vec3 v=normalize(d);float e=max(v.y,0.);vec3 c=mix(h,vec3(.20,.46,.84),smoothstep(0.,.55,e));vec2 q=v.xz/(e+.18)*1.6;float k=s(q)*.5+s(q*2.1+7.)*.27+s(q*4.3)*.15+s(q*9.)*.08;c=mix(c,vec3(1.),smoothstep(.52,.8,k)*smoothstep(.04,.2,e)*.75);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), m); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); scene.userData.sky = sky;
}
const sunDir = V(.48, .80, .52).normalize(), sun = new THREE.DirectionalLight('#fff1d8', 3.1), hemi = new THREE.HemisphereLight('#d6e8ff', '#8c8470', 1.35); // late morning, from the south-east, so the college front is lit
sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 520 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .12; sun.shadow.radius = 2; sun.target.position.set(20, 0, 20); sun.position.copy(sun.target.position).addScaledVector(sunDir, 260); scene.add(sun, sun.target, hemi);

// ---- the campus ----
const ctx = { scene, low, sunDir, renderer, tick: [], pickable: [] }, times = {}; // tick: fn(dt, t, camera). pickable: meshes with userData.place = place id
for (const [k, f] of Object.entries({ architecture: buildArchitecture, nature: buildNature, life: buildLife })) { const t = performance.now(); try { f(ctx); } catch (e) { console.error(k, e); times[k + 'Error'] = String(e.stack || e).slice(0, 400); } times[k] = Math.round(performance.now() - t); }
renderer.shadowMap.needsUpdate = true;

// ---- camera ----
const ctl = new MapControls(camera, renderer.domElement); Object.assign(ctl, { enableDamping: true, dampingFactor: .09, minDistance: 16, maxDistance: 560, maxPolarAngle: shot ? Math.PI : 1.46, screenSpacePanning: false, zoomSpeed: 1.1, rotateSpeed: .55 });
// Every place is framed for the part of the screen left between the panels. at: point looked at; from: compass bearing of the eye; up: angle above ground; w, h: half size to fit, metres
const PLACE = {
  overview: { at: [16, 0, 26], from: 172, up: 54, w: 98, h: 78 }, main: { at: [47, 9, 64], from: 158, up: 38, w: 38, h: 24 }, canteen: { at: [96, 1, 74], from: 146, up: 40, w: 17, h: 15 }, alley: { at: [30, 2, 35], from: 292, up: 46, w: 17, h: 16 }, lawn: { at: [-13, 0, 48], from: 196, up: 48, w: 27, h: 34 }, lake: { at: [-80, 0, 8], from: 196, up: 32, w: 26, h: 22 }, ground: { at: [60, 0, -29], from: 186, up: 52, w: 32, h: 32 },
  'canteen-block': { at: [22, 4, 4], from: 256, up: 44, w: 25, h: 18 }, iti: { at: [25, 4, -52], from: 256, up: 44, w: 24, h: 18 }, workshop: { at: [23, 4, -24], from: 256, up: 44, w: 24, h: 18 }, 'bal-bhavan': { at: [-49, 3, 68], from: 78, up: 50, w: 20, h: 17 }, church: { at: [-52, 5, 106], from: 172, up: 40, w: 21, h: 18 }, gate: { at: [105, 3, 91], from: 102, up: 27, w: 13, h: 10 } };
const VIEW = { facade: [[88, 17, 108], [44, 13, 68]], street: [[98, 1.7, 91], [40, 5, 80]], path: [[8, 1.7, 84], [9, 3, 20]], trees: [[16, 6, 92], [46, 6, 66]], top: [[14, 330, 22], [14, 0, 21]] }; // for checking
let fly = null, follow = false, again = null, padT = 0, padB = 0, padL = 0, rising = false; const go = (e, t, ms = 1300) => { fly = { a: camera.position.clone(), b: V(...e), c: ctl.target.clone(), d: V(...t), t: 0, ms: shot || !n ? 0 : ms }; if (fly.ms === 0) { camera.position.copy(fly.b); ctl.target.copy(fly.d); fly = null; } };
function look(o, ms) { again = o; follow = false; if (o !== PLACE.overview) rising = false; const H = innerHeight, t = Math.tan(camera.fov * Math.PI / 360), tv = t * Math.max(.25, (H - padT - padB) / H), th = t * (innerWidth - padL) / H, d = Math.min(540, Math.max(o.h / tv, o.w / th) * 1.08 + 6), a = o.from * Math.PI / 180, u = o.up * Math.PI / 180, [x, y, z] = o.at; go([x + Math.sin(a) * Math.cos(u) * d, y + Math.sin(u) * d, z - Math.cos(a) * Math.cos(u) * d], o.at, ms); }
ctl.addEventListener('start', () => { fly = null; rising = false; follow = false; again = null; }); let n = 0;

// ---- route and you ----
const line = new THREE.Group(); scene.add(line); let routePts = null;
function setRoute(p) { line.traverse(o => o.geometry?.dispose()); line.clear(); routePts = p && p.length > 1 ? p : null; if (!routePts) return;
  const strip = (w, y, color, order, opacity) => { const pos = [], idx = []; p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; pos.push(x - dz * w, y, z + dx * w, x + dz * w, y, z - dx * w); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity, depthTest: opacity === 1, depthWrite: false, fog: false })); m.renderOrder = order; line.add(m); };
  strip(1, .3, '#1a6fe0', 5, .24); strip(1.4, .28, '#ffffff', 6, 1); strip(.95, .32, '#1a6fe0', 7, 1); }
const me = new THREE.Group(), meMat = {}; let cone; { for (const [k, c] of [['w', '#fff'], ['b', '#1a6fe0']]) meMat[k] = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, depthTest: false, transparent: true, fog: false }); const tri = q => new THREE.ShapeGeometry(new THREE.Shape(q.map(p => new THREE.Vector2(...p)))), flat = (g, m, o, to) => { const e = new THREE.Mesh(g, m); e.rotation.x = -Math.PI / 2; e.position.y = .5; e.renderOrder = o; to.add(e); }; cone = new THREE.Group(); flat(tri([[-2.7, 1.2], [0, 6], [2.7, 1.2]]), meMat.w, 8, cone); flat(tri([[-1.8, 1.7], [0, 5], [1.8, 1.7]]), meMat.b, 9, cone); flat(new THREE.CircleGeometry(2.6, 32), meMat.w, 10, me); flat(new THREE.CircleGeometry(1.8, 32), meMat.b, 11, me); me.add(cone); me.visible = false; scene.add(me); }

// ---- labels ----
const layer = document.getElementById('labels'), RANK = ['main', 'gate', 'canteen', 'church', 'iti', 'workshop', 'canteen-block', 'bal-bhavan', 'lawn', 'ground', 'lake', 'alley'], TOP = { main: 33, canteen: 7, gate: 9, church: 15, iti: 13, workshop: 13, 'canteen-block': 13, 'bal-bhavan': 13 };
const AT = { main: [mp(MAIN.W / 2, 24)[0], mp(MAIN.W / 2, 24)[1]], iti: [24, -52], workshop: [22, -24], 'canteen-block': [22, 2], 'bal-bhavan': [-48, 66], church: [-46, 106], canteen: [96, 64] };
const KEY = ['main', 'gate', 'canteen', 'church']; // always named on the whole-campus view
let chosen = null, showLabels = Q.get('labels') !== '0'; const tags = RANK.map(id => { const p = places.find(q => q.id === id), a = AT[id] || [p.x, p.z], el = document.createElement('button'); el.className = 'tag off'; el.innerHTML = '<span></span><i></i>'; el.firstChild.textContent = p.n; el.onclick = () => post({ type: 'pick', id }); layer.append(el); return { id, el, at: V(a[0], TOP[id] || 2.5, a[1]), w: 0 }; });
const P = V(), DIR = V(), see = new THREE.Raycaster(); let turnNo = 0;
const covered = (p, own) => { DIR.copy(p).sub(camera.position); const d = DIR.length(); see.set(camera.position, DIR.divideScalar(d)); see.far = d - 4; const h = see.intersectObjects(ctx.pickable, false)[0]; return !!h && h.object.userData.place !== own; };
function labels() { const used = [], W = innerWidth, H = innerHeight, k = turnNo++ % tags.length; tags[k].hid = covered(tags[k].at, tags[k].id); if (me.visible && turnNo % 6 === 0) { const o = covered(P.set(me.position.x, 1.5, me.position.z)) ? .6 : 1; meMat.w.opacity = meMat.b.opacity = o; }
  for (const t of tags) { if (routePts && t.id === chosen) P.set(routePts.at(-1)[0], 3, routePts.at(-1)[1]); else P.copy(t.at); P.project(camera); t.w ||= t.el.offsetWidth; const x = (P.x + 1) / 2 * W, y = (1 - P.y) / 2 * H, key = !chosen && again === PLACE.overview && KEY.includes(t.id), edge = !chosen && padB && y > H - padB - 132 ? 76 : 8, dx = Math.max(padL + t.w / 2 + 8, Math.min(W - t.w / 2 - edge, x)) - x, b = [x + dx - t.w / 2, y - 38, x + dx + t.w / 2, y + 2], ok = showLabels && !rising && P.z < 1 && (chosen ? t.id === chosen : !t.hid || key) && Math.abs(dx) < t.w / 2 + (key ? 40 : -12) && b[1] > padT + 6 && b[3] < H - padB && !used.some(u => b[0] - 4 < u[2] && b[2] + 4 > u[0] && b[1] - 4 < u[3] && b[3] + 4 > u[1]); t.el.classList.toggle('off', !ok); t.el.classList.toggle('on', t.id === chosen); if (P.z < 1) { t.el.lastChild.style.left = `${Math.max(12, Math.min(t.w - 12, t.w / 2 - dx)).toFixed(1)}px`; t.el.style.transform = `translate(${(x + dx).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } if (ok) used.push(b); } }

// ---- messages: app -> campus {type: view|select|route|me|follow|labels|pause|inset}, campus -> app {type: ready|pick|tap} ----
const post = m => { const s = JSON.stringify(m); window.ReactNativeWebView ? window.ReactNativeWebView.postMessage(s) : parent !== window && parent.postMessage(s, '*'); if (parent === window && !window.ReactNativeWebView && m.type === 'pick') api({ type: 'select', id: m.id }); };
let paused = false;
function api(m) { if (typeof m === 'string') { try { m = JSON.parse(m); } catch { return; } } if (!m || !m.type) return;
  if (m.type === 'view') { chosen = null; look(PLACE[m.id] || PLACE.overview); } else if (m.type === 'select') { chosen = m.id || null; follow = false; if (PLACE[m.id]) look(PLACE[m.id]); }
  else if (m.type === 'route') { setRoute(m.points); if (routePts && m.fit !== false) { const xs = routePts.map(p => p[0]), zs = routePts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); look({ at: [(x0 + x1) / 2, 0, (z0 + z1) / 2], from: 176, up: 62, w: Math.max(24, (x1 - x0) / 2 + 14), h: Math.max(24, (z1 - z0) / 2 + 16) }); } }
  else if (m.type === 'me') { me.visible = m.x != null; if (m.x != null) { me.position.set(m.x, 0, m.z); if (m.heading != null) me.rotation.y = -m.heading; cone.visible = m.heading != null; } } else if (m.type === 'follow') { follow = !!m.on; if (follow) { again = null; fly = null; } }
  else if (m.type === 'labels') showLabels = !!m.on; else if (m.type === 'pause') paused = !!m.on; else if (m.type === 'inset') { padB = m.bottom || 0; padT = m.top || 0; padL = m.left || 0; size(); if (again) look(again, rising ? 3600 : 500); } }
window.campus = { api }; addEventListener('message', e => api(e.data)); document.addEventListener('message', e => api(e.data));
const ray = new THREE.Raycaster(); let down = null; renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]); renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return; ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const h = ray.intersectObjects(ctx.pickable, false)[0]; post(h ? { type: 'pick', id: h.object.userData.place } : { type: 'tap' }); });

// ---- loop ----
function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 50 : 42; padB !== padT || padL ? camera.setViewOffset(w, h, -padL / 2, (padB - padT) / 2, w, h) : camera.clearViewOffset(); camera.updateProjectionMatrix(); } addEventListener('resize', () => { size(); if (again) look(again, 0); }); size();
padT = +Q.get('top') || 0; padB = +Q.get('bottom') || 0; size(); { const v = Q.get('view'); if (Q.has('cam')) { const c = Q.get('cam').split(',').map(Number); go(c.slice(0, 3), c.slice(3)); } else if (VIEW[v]) go(...VIEW[v]); else { look(PLACE[v] || PLACE.overview); if (v && v !== 'overview') chosen = v; } }
const still = Q.get('t'); let last = performance.now(), T = still ? +still : 0, slow = 0;
function frame(now) { requestAnimationFrame(frame); if (paused) { last = now; return; } const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw); T += dt;
  if (fly) { fly.t += dt * 1000 / fly.ms; const k = Math.min(1, fly.t), e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; camera.position.lerpVectors(fly.a, fly.b, e); if (rising) camera.position.y = fly.a.y + (fly.b.y - fly.a.y) * (1 - (1 - e) ** 2.4); ctl.target.lerpVectors(fly.c, fly.d, e); if (k === 1) { fly = null; rising = false; } } else if (follow && me.visible) { const h = -me.rotation.y, k = 1 - Math.exp(-dt * 2.5), to = V(me.position.x + Math.sin(h) * 6, 0, me.position.z - Math.cos(h) * 6); ctl.target.lerp(to, k); camera.position.lerp(V(me.position.x - Math.sin(h) * 24, 66, me.position.z + Math.cos(h) * 24), k); }
  ctl.update(); me.scale.setScalar(Math.min(1.7, Math.max(.4, camera.position.distanceTo(me.position) / 130))); if (camera.position.y < 1.5) camera.position.y = 1.5; scene.userData.sky.position.copy(camera.position); for (const f of ctx.tick) f(dt, T, camera); renderer.render(scene, camera); labels();
  if (++n > 60 && raw < .2 && !shot) { slow += (raw - slow) * .03; if (slow > .036 && pr > .9) { pr = Math.max(.9, pr - .25); renderer.setPixelRatio(pr); size(); slow = 0; n = 0; } }
  if (n === 2 && !shot && again === PLACE.overview && !matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.set(101, 1.9, 92.5); ctl.target.set(52, 9, 76); rising = true; look(PLACE.overview, 3600); } // open at the gate, then rise over the campus
  if (n === 3) { const i = renderer.info; document.title = 'READY ' + JSON.stringify({ calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, ...times }); window.stats = document.title; if (shot) { const d = document.createElement('pre'); d.id = 'stats'; d.hidden = true; d.textContent = document.title; document.body.append(d); } if (shot) console.log(document.title); post({ type: 'ready' }); } }
requestAnimationFrame(frame);
