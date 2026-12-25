import { useEffect, useRef, useState } from 'react';
import { AppState, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { watchPose } from './sense';
import { StatusBar } from 'expo-status-bar';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Stop } from 'react-native-svg';
import { Trip, along, bearing, offCampus, wrap } from './nav.js';
import { ease, facing, look, ribbon, turned } from './view.js';
import { FullMap, RoundMap } from './Maps.js';
import { C, F, IconButton, T as Say, TurnCard, lift, metres, minutes, near } from './ui.js';
import { Icon, TURN } from './icons.js';
import { settings } from './Panels.js';
const clock = () => Date.now() / 1000;

// Redrawn every frame, apart from the rest of the screen
function Floor({ bus, w, h }) {
  const [r, set] = useState(null); useEffect(() => { bus.floor = set; return () => { bus.floor = null; }; }, []); if (!r) return null;
  return <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none"><Defs><LinearGradient id="path" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={r.y0} y2={r.y1}><Stop offset="0" stopColor="#0085e7" stopOpacity="0.96" /><Stop offset="0.35" stopColor="#0f90b4" stopOpacity="0.94" /><Stop offset="0.62" stopColor="#409c88" stopOpacity="0.92" /><Stop offset="0.82" stopColor="#5fae58" stopOpacity="0.9" /><Stop offset="1" stopColor="#6cc24a" stopOpacity="0.88" /></LinearGradient></Defs>
      {r.runs.map((p, i) => <Polygon key={i} points={p} fill="url(#path)" stroke="#fff" strokeOpacity={0.8} strokeWidth={1.6} strokeLinejoin="round" />)}{r.chev.map((p, i) => <Polygon key={i} points={p} fill="#fff0dc" fillOpacity={0.95} />)}
      {r.pin ? <G transform={`translate(${r.pin[0]} ${r.pin[1]}) scale(${Math.max(0.9, Math.min(3, 14 / r.pin[2]))}) translate(-16 -29)`}><Path d={TURN.end} fill={C.navy} stroke="#fff" strokeWidth={2} /><Circle cx={16} cy={12.5} r={3.4} fill="#fff" /></G> : null}</Svg>;
}

export default function Navigate({ place, loc, demo, problem, onArrive, onStop }) {
  const { width: w, height: h } = useWindowDimensions(), inset = useSafeAreaInsets(), [perm, ask, look2] = useCameraPermissions(), [camFail, setFail] = useState(false), [map, setMap] = useState(false), [voice, setVoice] = useState(true), [v, setV] = useState(null);
  const S = useRef({ trip: null, sense: null, b: look(0, -0.15), man: 0, x: loc.x, z: loc.z, last: '', lastAt: 0, walk: null, done: false, slow: 0, t0: clock() }).current, cb = useRef({}); cb.current = { onArrive, voice, problem };
  const bus = useRef({ at: { x: loc.x, z: loc.z, face: 0, rest: [] }, floor: null, map: null, hud: 0, mini: 0, key: '' }).current; bus.open = map;
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  useEffect(() => { const a = AppState.addEventListener('change', s => { if (s === 'active') look2(); }); return () => a.remove(); }, []);
  const asked = useRef(false), [refused, setRefused] = useState(false); // ask once a visit; after that the person decides
  useEffect(() => { if (!perm || perm.granted || asked.current) return; asked.current = true; if (perm.canAskAgain) ask().then(p => setRefused(!p?.granted)).catch(() => setRefused(true)); else setRefused(true); }, [perm]);
  useEffect(() => { if (demo) return; let stop, live = true; watchPose(b => { S.sense = b; }).then(f => { if (live) stop = f; else f(); }).catch(() => { }); return () => { live = false; stop?.(); }; }, [demo]);
  useEffect(() => {
    let raf, last = clock(); const frame = () => {
      raf = requestAnimationFrame(frame); const now = clock(), dt = Math.min(0.2, now - last); if (dt < 0.03) return; last = now; if (S.done) return;
      if (!demo) loc.tick(now); const ready = demo || loc.ready, on = ready && offCampus(loc.x, loc.z) < 40; if (ready && on && !S.trip) { S.trip = new Trip(place, loc.x, loc.z); [S.x, S.z] = S.trip.p.length > 1 ? S.trip.pos : [loc.x, loc.z]; }
      const T = S.trip, done = (byHand) => { S.done = true; if (cb.current.voice) { Speech.stop(); Speech.speak(`You have arrived at ${place.n}`, { language: 'en-IN' }); } cb.current.onArrive(place, byHand); };
      if (T && !demo && on && T.arrived(loc.x, loc.z, loc.hand ? null : loc.acc, dt)) return done(!!loc.hand);
      if (!T || T.p.length < 2 || !on) { if (S.sense) S.b = ease(S.b, S.sense, 1 - Math.exp(-dt * 12)); bus.floor?.(null); const wait = ready && !on ? 'Not on Campus' : T && T.p.length < 2 ? 'You Are Here' : 'Finding You'; if (bus.key !== wait) setV({ wait: bus.key = wait }); return; }
      if (demo) { if (now - S.t0 > 1.2) T.m = Math.min(T.L, T.m + 1.6 * dt); const go = bearing(T.pos, along(T.p, Math.min(T.L, T.m + 5))); if (T.left > 3) S.walk = S.walk === null ? go : S.walk + wrap(go - S.walk) * (1 - Math.exp(-dt * 2)); S.b = look(S.walk, -0.13 + Math.sin(now * 5) * 0.004); }
      else { if (S.sense) S.b = ease(S.b, S.sense, 1 - Math.exp(-dt * 12)); if ((S.slow += dt) > 0.15) { T.follow(loc.x, loc.z, loc.acc, S.slow); S.slow = 0; } }
      const [px, pz] = T.pos, k = 1 - Math.exp(-dt * 4); if (demo) { S.x = px; S.z = pz; } else { S.x += (px - S.x) * k; S.z += (pz - S.z) * k; }
      if (demo && T.left < 1.5) return done(false);
      const b = turned(S.b, S.man), face = facing(b), step = T.say(face), key = step.text + (step.m === null ? '' : step.m < 9 ? ' now' : step.m <= 40 ? ' soon' : '');
      if (key !== S.last && now - S.lastAt > (step.m === null ? 6 : 2.5)) { S.last = key; S.lastAt = now; if (cb.current.voice) { Speech.stop(); Speech.speak(step.m === null || step.m < 9 ? step.text : `${step.text} in ${near(step.m)} metres`, { language: 'en-IN' }); } }
      const rest = [[S.x, S.z]]; let a = 0; for (let i = 1; i < T.p.length; i++) { a += Math.hypot(T.p[i][0] - T.p[i - 1][0], T.p[i][1] - T.p[i - 1][1]); if (a > T.m + 0.3) rest.push(T.p[i]); }
      bus.at = { x: S.x, z: S.z, face, rest }; if (!bus.open) bus.floor?.(ribbon(T.p, T.m, T.L, b, w, h)); if (now - bus.mini > 0.1) { bus.mini = now; if (!bus.open) bus.map?.(bus.at); }
      if (now - bus.hud > 0.25 || bus.key !== step.text) { bus.hud = now; bus.key = step.text; setV({ step, face, rest, left: T.left, old: now - S.t0, blind: !demo && !S.sense && now - S.t0 > 4 }); }
    }; raf = requestAnimationFrame(frame); return () => { cancelAnimationFrame(raf); if (!S.done) Speech.stop(); };
  }, [w, h, demo, place]);
  const pan = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (e, g) => Math.abs(g.dx) > 8, onPanResponderGrant: () => { S.grab = S.man; }, onPanResponderMove: (e, g) => { S.man = wrap(S.grab - g.dx / S.w * 0.6); } })).current; S.w = w;
  const M = Math.min(156, w * 0.385), bar = 90 + inset.bottom * 0.5, cam = perm?.granted && !camFail, wait = !v || v.wait, side = !wait && v.step.side, noCam = perm && !perm.granted && refused;
  const mute = () => { setVoice(!voice); Speech.stop(); };
  const hint = problem || (noCam ? settings || perm.canAskAgain ? 'Camera is off. Tap here to allow it.' : 'Camera is off. Allow it for this site in your browser.' : '') || (v?.blind ? 'No compass found. Drag sideways to line up the path.' : '') || (wait ? (v?.wait === 'Not on Campus' ? 'Open the map and tap where you are, or get closer.' : 'Stand in the open for a moment.') : demo ? (v.old < 6 ? 'Demo: the path moves on its own. Stay where you are.' : '') : loc.acc > 18 ? `Weak GPS, about ${Math.round(loc.acc)} m off` : v.old < 7 ? 'Path not lined up? Drag it sideways.' : '');
  return <View style={s.root} {...pan.panHandlers}><StatusBar style={cam && !map ? 'light' : 'dark'} />
    {cam ? <CameraView style={StyleSheet.absoluteFill} facing="back" onMountError={() => setFail(true)} /> : <View style={StyleSheet.absoluteFill}><View style={{ height: '40%', backgroundColor: C.haze }} /><View style={{ flex: 1, backgroundColor: '#98A0A3' }} /></View>}
    <Floor bus={bus} w={w} h={h} />
    {side ? <View pointerEvents="none" style={[s.edge, side > 0 ? { right: 14 } : { left: 14 }]}><Svg width={40} height={40} viewBox="0 0 32 32"><Path d={side > 0 ? 'M12 5l11 11-11 11' : 'M20 5L9 16l11 11'} stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View> : null}
    <View pointerEvents="box-none" style={[s.top, { top: inset.top + h * 0.06 }]}><TurnCard icon={wait ? 'wait' : v.step.icon} text={wait ? v?.wait || 'Finding You' : v.step.text} m={wait ? null : v.step.m} side={side} />{hint ? <Pressable disabled={!noCam && !problem} onPress={() => !problem && perm?.canAskAgain ? ask() : settings?.()} style={s.pill}><Say style={s.hint}>{hint}</Say></Pressable> : null}</View>
    <IconButton name={voice ? 'sound' : 'mute'} label={voice ? 'Turn voice off' : 'Turn voice on'} onPress={mute} style={[s.voice, { bottom: bar + 16 }]} />
    <View style={[s.bar, { height: bar, paddingLeft: M + 20, paddingBottom: inset.bottom * 0.5 }]}><Icon name="pin" size={24} width={2} /><View style={{ flex: 1 }}><Say v="item" style={s.place} numberOfLines={2}>{place.n}</Say>{!wait ? <Say v="note" numberOfLines={1}>{metres(v.left)}, {minutes(v.left)}</Say> : null}</View>
      <IconButton name="stop" size={34} color={C.brick} label="Stop this route" onPress={onStop} /></View>
    <View style={{ position: 'absolute', left: 12, bottom: 28 + inset.bottom * 0.5 }}><RoundMap size={M} bus={bus} onPress={() => setMap(true)} /></View>
    {map ? <FullMap demo={demo} x={S.x} z={S.z} face={v?.face || 0} rest={v?.rest || []} goal={place} onClose={() => setMap(false)} onPin={p => { if (!demo) { loc.pin(p.x, p.z, clock()); S.trip = null; S.x = p.x; S.z = p.z; } setMap(false); }} /> : null}
  </View>;
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: '#000', overflow: 'hidden' }, top: { position: 'absolute', left: 0, right: 0, alignItems: 'center' }, edge: { position: 'absolute', top: '46%', width: 84, height: 84, borderRadius: 42, backgroundColor: C.route, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }, voice: { position: 'absolute', right: 16, backgroundColor: C.white, ...lift }, pill: { marginTop: 12, marginHorizontal: 20, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(31,41,55,.9)' }, hint: { fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: '#fff', textAlign: 'center' }, bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 }, place: { fontSize: 18, lineHeight: 22 } });
