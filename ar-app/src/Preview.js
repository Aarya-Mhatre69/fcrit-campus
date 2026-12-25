// Walks the route on the 3D map, one step at a time
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { along, bearing, instruction, wrap } from './nav.js';
import { C, IconButton, inColumn, Sheet, T, TurnCard, metres, minutes, useWide } from './ui.js';
const PACE = 7, TURN = 3.5; // metres a second on the map, slower round corners

export default function Preview({ trip: given, map, onClose, onHeight }) {
  const trip = useRef(given).current, inset = useSafeAreaInsets(), wide = useWide(), starts = useRef([0, ...trip.turns.map(t => Math.max(0, t.m - 9)), trip.L]).current; // each step begins just before its turn
  const S = useRef({ m: 0, face: bearing(trip.p[0], along(trip.p, 5)), at: 0, on: true }).current, [on, setOn] = useState(true), [m, setM] = useState(0); S.on = on;
  const ahead = q => bearing(along(trip.p, Math.min(q, trip.L - 0.5)), along(trip.p, Math.min(trip.L, q + 4)));
  const put = () => { const [x, z] = along(trip.p, S.m); map.current?.send({ type: 'me', x: +x.toFixed(2), z: +z.toFixed(2), heading: +S.face.toFixed(3) }); };
  useEffect(() => {
    put(); map.current?.send({ type: 'follow', on: true }); let raf, last = Date.now(), wait = 0.9;
    const frame = () => { raf = requestAnimationFrame(frame); const now = Date.now(), dt = Math.min(0.1, (now - last) / 1000); if (dt < 0.03) return; last = now;
      const want = wrap(ahead(S.m) - S.face), turning = Math.abs(want) > 0.02; if (!S.on && !turning) return; if (S.on && (wait -= dt) > 0) return;
      if (S.on) S.m = Math.min(trip.L, S.m + dt * (trip.turns.some(t => Math.abs(t.m - S.m) < 6) ? TURN : PACE)); S.face += want * (1 - Math.exp(-dt * 5)); put();
      if (now - S.at > 200 || S.m >= trip.L) { S.at = now; setM(S.m); } if (S.m >= trip.L && S.on) setOn(S.on = false); };
    raf = requestAnimationFrame(frame); return () => { cancelAnimationFrame(raf); map.current?.send({ type: 'follow', on: false }); };
  }, []);
  const end = m >= trip.L, step = end ? starts.length - 1 : starts.filter(q => q <= m + 0.1).length - 1, left = trip.L - m;
  const jump = q => { S.m = q; setM(q); put(); map.current?.send({ type: 'follow', on: true }); }, play = () => { if (end) jump(0); else map.current?.send({ type: 'follow', on: true }); setOn(!on); };
  const skip = () => { const q = starts[step + 1]; if (q >= trip.L) setOn(false); jump(q); };
  const say = end ? { icon: 'end', text: trip.place.n, m: null } : instruction(trip.p, trip.turns, m, ahead(m));
  return <><View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: inset.top + 16 }, wide && inColumn]}><TurnCard {...say} style={wide && { alignSelf: 'stretch', maxWidth: '100%' }} /></View>
    <Sheet onHeight={onHeight}>
      <View style={s.row}><View style={{ flex: 1 }}><T v="head" numberOfLines={1}>{end ? 'End of the route' : `To ${trip.place.n}`}</T><T v="note">{end ? `${minutes(trip.L)}, ${metres(trip.L)} on foot` : `${metres(left)} left`}</T></View>
        <IconButton name={end ? 'again' : on ? 'pause' : 'play'} label={end ? 'Play again' : on ? 'Pause' : 'Play'} onPress={play} color={C.white} style={s.play} />{end ? null : <IconButton name="last" label="Skip to the next step" onPress={skip} />}<IconButton name="close" label="Close preview" onPress={onClose} style={{ marginRight: -12 }} /></View>
      <View style={s.track}><View style={[s.done, { width: `${m / trip.L * 100}%` }]} /></View>
    </Sheet></>;
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 4 }, track: { height: 4, marginTop: 16, borderRadius: 2, backgroundColor: C.pale, overflow: 'hidden' }, done: { height: 4, backgroundColor: C.route }, play: { backgroundColor: C.brick } });
