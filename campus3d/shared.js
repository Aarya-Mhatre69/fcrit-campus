// Shared by every campus module. Metres: x east, z south, y up. Origin 19.07655 N, 72.99130 E.
import * as THREE from 'three';
import data from '../data/campus.json';
import extra from '../data/extra.json';
import places from '../data/places.json';
import { flow, route } from '../ar-app/src/nav.js';
export { Batch, frame, area, inside, segDist } from './geo.js';
import { inside, segDist } from './geo.js';
export { places, flow, route };
export const ways = (data.ways || data).concat(extra); // OpenStreetMap ways: {id, t: tags, p: [[x, z], ...]}
export const way = id => ways.find(w => w.id === id);
export const rng = (s = 1) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// The campus grid is turned about 5.3 degrees from north. mp(u, v): main-building metres to world; v = MAIN.D is the south front
export const A = -.0933, E = [Math.cos(A), -Math.sin(A)], S = [Math.sin(A), Math.cos(A)];
export const MAIN = { id: 1069815987, x: 16.34, z: 36.55, W: 67.8, D: 32.4, FLOORS: 8, FH: 3.55 };
export const mp = (u, v) => [MAIN.x + E[0] * u + S[0] * v, MAIN.z + E[1] * u + S[1] * v];
const mainP = [mp(0, 0), mp(MAIN.W, 0), mp(MAIN.W, MAIN.D), mp(0, MAIN.D)], canteenP = [mp(72, 11), mp(88, 11), mp(88, 39), mp(72, 39)];
export const CANTEEN = { x: 96, z: 64, w: 15, d: 26 }; // centre; faces south
export const LAKE = [[-160, 143], [-88, 150], [-80, 60], [-69, -88], [-83, -115], [-90, -119], [-99, -119], [-108, -113], [-160, -48]];
export const GATE = { x: 106, z: 91.7 }; // position is an estimate
// building footprints: {id, p}. Main building uses the measured rectangle
export const footprints = ways.filter(w => w.t.building && w.id !== 144021909).map(w => w.id === MAIN.id ? { id: w.id, p: mainP } : { id: w.id, p: w.p, t: w.t }).concat([{ id: 'canteen', p: canteenP }]);
export const WIDTH = { secondary: 6, tertiary: 5, residential: 4.4, service: 3.7 }; // half widths; everything else 1.8
export const roads = ways.filter(w => w.t.highway).map(w => ({ id: w.id, kind: w.t.highway, name: w.t.name, w: WIDTH[w.t.highway] || 1.8, p: w.p }));
export const roadDist = (x, z) => { let m = 1e9; for (const r of roads) for (let i = 0; i < r.p.length - 1; i++) m = Math.min(m, segDist(x, z, r.p[i], r.p[i + 1])[0] - r.w); return m; }; // below 0 is on a road
export const clear = (x, z, r = 0) => { if (inside(x, z, LAKE)) return false; for (const b of footprints) { if (inside(x, z, b.p)) return false; for (let i = 0; r && i < b.p.length; i++) if (segDist(x, z, b.p[i], b.p[(i + 1) % b.p.length])[0] < r) return false; } return true; };
export const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const texture = (c, { repeat = [1, 1], srgb = true, wrap = true } = {}) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t; };
