// Landscape: ground, roads, lake, trees, planting and street furniture.
import * as THREE from 'three';
import { makeFields, noiseTexture, buildGround, kerbs, roadPaint } from './nature-ground.js';
import { Geo, plan, buildPlants } from './nature-trees.js';
import { buildStreet } from './nature-street.js';
// painted stone and metal with a little weathering, so large plain faces are not flat
const stone = noise => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.uO = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;uniform sampler2D uO;').replace('#include <map_fragment>', 'vec2 q=vec2(vG.x+vG.z*.7,vG.y*1.3+vG.z*.3);diffuseColor.rgb*=.62+.5*texture2D(uO,q*.19).r+.26*texture2D(uO,q*1.3).b;'); }; return m; };
export function buildNature(ctx) {
  const T = [performance.now()], lap = () => T.push(performance.now()), F = makeFields(); lap(); const noise = noiseTexture(); lap(); const P = plan(F, ctx.low); lap(); buildGround(ctx, F, noise, P.trees.concat(P.far)); lap(); buildPlants(ctx, P); lap();
  const g = new Geo(), paint = new Geo(); kerbs(F, g); buildStreet(ctx, F, P, g); roadPaint(F, paint);
  const solid = new THREE.Mesh(g.build(), stone(noise)); solid.castShadow = solid.receiveShadow = true; solid.matrixAutoUpdate = false; ctx.scene.add(solid);
  const lines = new THREE.Mesh(paint.build(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); lines.receiveShadow = true; lines.matrixAutoUpdate = false; ctx.scene.add(lines); lap();
  if (new URLSearchParams(location.search).has('shot')) console.log('nature', T.slice(1).map((t, i) => Math.round(t - T[i])).join(' '), 'trees', P.trees.length, 'far', P.far.length, 'shrubs', P.shrubs.length, 'tufts', P.tufts.length, 'solid', g.p.length / 9 | 0);
}
