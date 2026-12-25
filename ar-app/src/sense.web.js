// The phone's compass and tilt in a browser. Android reports a true-north angle; iPhones report a free angle plus a compass heading.
import { basis, northed } from './view.js';
let asked = null;
export const allowMotion = () => { const D = globalThis.DeviceOrientationEvent; if (D?.requestPermission && !asked) asked = D.requestPermission().catch(() => { asked = null; }); }; // iPhones only allow this from a tap
export async function watchPose(cb) {
  await asked; const north = northed(), name = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  const f = e => { const r = north(e); if (r) cb(basis(r, false)); }; addEventListener(name, f); return () => removeEventListener(name, f);
}
