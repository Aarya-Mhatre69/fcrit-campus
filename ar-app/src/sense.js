// Which way the phone points, as { f: forward, u: up }. sense.web.js does the same in a browser.
import { Platform } from 'react-native';
import { DeviceMotion } from 'expo-sensors';
import { basis } from './view.js';
export const allowMotion = () => { };
export async function watchPose(cb) {
  if (Platform.OS !== 'android') await DeviceMotion.requestPermissionsAsync(); DeviceMotion.setUpdateInterval(33);
  const s = DeviceMotion.addListener(e => { if (e.rotation && Number.isFinite(e.rotation.alpha)) cb(basis(e.rotation, Platform.OS === 'ios')); }); return () => s.remove();
}
