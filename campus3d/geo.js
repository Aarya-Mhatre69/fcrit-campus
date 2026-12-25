// Geometry batching: everything static is merged by material so the whole campus is a few dozen draw calls.
import * as THREE from 'three';
const V = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
export const frame = (x, z, ang = 0, y = 0) => new THREE.Matrix4().makeRotationY(ang).setPosition(x, y, z);
export class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(M, a, b, c, d, n, uv, color) { // a,b,c,d counter-clockwise
    col.set(color); nm.setFromMatrix4(M); N.set(...n).applyMatrix3(nm); const P = [a, b, c, a, c, d], U = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) { V.set(...P[i]).applyMatrix4(M); this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.u.push(...uv[U[i]]); this.c.push(col.r, col.g, col.b); }
  }
  // box with base centre (x,y,z); skip = string of faces to omit: f b l r t d
  box(M, x, y, z, w, h, d, color, skip = 'd') {
    const X0 = x - w / 2, X1 = x + w / 2, Y0 = y, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, s = f => !skip.includes(f), o = (X0 + Z0) * .37;
    const uv = (a, b, c2, d2) => [[a, b], [c2, b], [c2, d2], [a, d2]];
    if (s('f')) this.quad(M, [X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], [0, 0, 1], uv(X0 + o, Y0, X1 + o, Y1), color);
    if (s('b')) this.quad(M, [X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], [0, 0, -1], uv(-X1, Y0, -X0, Y1), color);
    if (s('l')) this.quad(M, [X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], [-1, 0, 0], uv(Z0, Y0, Z1, Y1), color);
    if (s('r')) this.quad(M, [X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [1, 0, 0], uv(-Z1, Y0, -Z0, Y1), color);
    if (s('t')) this.quad(M, [X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], [0, 1, 0], uv(X0, Z0, X1, Z1), color);
    if (s('d')) this.quad(M, [X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1], [0, -1, 0], uv(X0, Z0, X1, Z1), color);
  }
  face(M, x, y, z, w, h, uv, color = '#fff') { this.quad(M, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], [0, 0, 1], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], color); }
  add(geo, M, color) { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(M); col.set(color); const a = g.attributes; for (const v of a.position.array) this.p.push(v); for (const v of a.normal.array) this.n.push(v); for (const v of a.uv.array) this.u.push(v); for (let i = 0; i < a.position.count; i++) this.c.push(col.r, col.g, col.b); }
  mesh(mat, cast = true) { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
export const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), X = a[0] + dx * t, Z = a[1] + dz * t; return [Math.hypot(x - X, z - Z), X, Z]; };
