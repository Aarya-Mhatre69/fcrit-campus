// The list of places: in the sheet on the map, and in search
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Animated, FlatList, PanResponder, Platform, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { places } from './nav.js';
import { C, F, fill, IconButton, inColumn, lift, T, metres, useWide } from './ui.js';
import { Icon } from './icons.js';

// where it is (checked against the building outlines), icon, and other words people may search for
export const WHERE = {
  main: ['North-west of the Main Gate', 'building', 'college fcrit institute technology engineering'], gate: ['South-east of the Main Building', 'gate', 'entrance'], canteen: ['East of the Main Building', 'food', 'food cafe'],
  'canteen-block': ['North of the Main Building', 'building', 'canteen'], workshop: ['Next to the ITI Building', 'workshop', 'fr agnel woodmaking'], iti: ['North of the Canteen Block', 'building', 'fr agnel iti'],
  church: ['South-west of the Great Lawn', 'church', 'church'], 'bal-bhavan': ['North of the church', 'building', 'school'], lawn: ['West of the Main Building', 'tree', 'garden park'], ground: ['East of the Wood Workshop', 'field', 'field'],
  lake: ['North-west of the Great Lawn', 'water', 'lake water'], alley: ['North side of the Main Building', 'path', 'walkway'] };
const about = p => WHERE[p.id] || ['', 'pin', ''], usual = Object.keys(WHERE), rank = p => (usual.indexOf(p.id) + 99) % 99;
export const sorted = dist => [...places].sort((a, b) => dist ? dist[a.id] - dist[b.id] : rank(a) - rank(b));
export const find = (list, q) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return list.filter(p => { const t = `${p.n} ${about(p)[2]}`.toLowerCase().split(' '); return w.every(x => t.some(y => y.startsWith(x))); }); };

const ROW = 72, TOP = 80;
export function Row({ icon, name, sub, far, onPress, disabled, label }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label || [name, sub, far].filter(Boolean).join(', ')} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: '#F1F2EC' }, disabled && { opacity: 0.55 }]}>
    <Icon name={icon} color={C.slate} /><View style={s.text}><View style={{ flex: 1 }}><T v="item" numberOfLines={1} style={s.name}>{name}</T>{sub ? <T v="note" numberOfLines={1}>{sub}</T> : null}</View>{far ? <T v="note" style={{ color: C.navy }}>{far}</T> : null}</View></Pressable>;
}
const PlaceRow = ({ p, dist, onPick }) => <Row icon={about(p)[1]} name={p.n} sub={about(p)[0]} far={dist ? (dist[p.id] < 10 ? 'Here' : metres(dist[p.id])) : ''} onPress={() => onPick(p.id)} />;

// Two heights: a peek with the map above it, or the whole list. Drag it or tap the top.
export function PlacesSheet({ dist, note, open: up, setOpen, onPick, onHeight }) {
  const wide = useWide(), open = wide || up, { height: h, width: w } = useWindowDimensions(), inset = useSafeAreaInsets(), full = h - inset.top - 76, peek = TOP + ROW * (h < 700 ? 1.4 : 2.4) + inset.bottom * 0.5, drop = full - peek;
  const y = useRef(new Animated.Value(drop)).current, S = useRef({}).current, list = useRef(null); Object.assign(S, { open, drop, setOpen });
  const settle = (to, v = 0) => Animated.spring(y, { toValue: to ? 0 : S.drop, velocity: v, bounciness: 0, speed: 16, useNativeDriver: Platform.OS !== 'web' }).start();
  useEffect(() => { settle(open); if (!open) list.current?.scrollToOffset({ offset: 0, animated: false }); }, [open, drop]);
  useEffect(() => { onHeight(Math.round(peek)); }, [peek]);
  const drag = when => PanResponder.create({ onMoveShouldSetPanResponder: (e, g) => when() && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx), onPanResponderMove: (e, g) => y.setValue(Math.max(0, Math.min(S.drop, (S.open ? 0 : S.drop) + g.dy))),
    onPanResponderRelease: (e, g) => { const to = Math.abs(g.vy) > 0.3 ? g.vy < 0 : (S.open ? 0 : S.drop) + g.dy < S.drop / 2; S.setOpen(to); settle(to, g.vy); }, onPanResponderTerminate: () => settle(S.open) });
  const top = useRef(drag(() => true)).current, body = useRef(drag(() => !S.open)).current; // once open, the list itself scrolls
  return <Animated.View style={[s.sheet, { height: full, transform: [{ translateY: y }] }, wide && [inColumn, { height: 'auto', maxHeight: h - 92, transform: [], borderRadius: 16, ...lift }]]}>
    <View {...(wide ? {} : top.panHandlers)}><Pressable disabled={wide} accessibilityRole="button" accessibilityLabel={open ? 'Show less of the list' : 'Show all places'} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.grab}>{wide ? null : <View style={s.bar} />}<T v="head" numberOfLines={1} style={{ marginTop: wide ? 16 : 8, fontSize: w < 380 ? 15.5 : 17.5 }}>Fr. C. Rodrigues Institute of Technology</T><View style={s.head}><T v="note">Vashi, Navi Mumbai</T><T v="note" numberOfLines={1}>{note}</T></View></Pressable></View>
    <View style={wide ? { flexShrink: 1 } : { flex: 1 }} {...(wide ? {} : body.panHandlers)}><FlatList ref={list} data={sorted(dist)} keyExtractor={p => p.id} scrollEnabled={open} contentContainerStyle={{ paddingBottom: inset.bottom + 16 }} renderItem={({ item }) => <PlaceRow p={item} dist={dist} onPick={onPick} />} /></View>
  </Animated.View>;
}

const HINT = { place: 'Search campus', from: 'Choose a start', to: 'Choose a destination' };
export function Search({ mode, dist, me, not, onPick, onClose }) {
  const inset = useSafeAreaInsets(), wide = useWide(), [q, setQ] = useState(''), [keys, setKeys] = useState(0), list = find(sorted(dist).filter(p => p.id !== not), q);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', e => setKeys(e.endCoordinates.height)), b = Keyboard.addListener('keyboardDidHide', () => setKeys(0)); return () => { a.remove(); b.remove(); }; }, []); // keep the last rows above the keyboard
  return <View style={[s.page, { paddingTop: inset.top }, wide && { left: 16, right: 'auto', top: 12, bottom: 16, width: 392, borderRadius: 16, overflow: 'hidden', ...lift }]}>
    <View style={s.field}><IconButton name="back" label="Back" onPress={onClose} /><TextInput autoFocus value={q} onChangeText={setQ} placeholder={HINT[mode]} placeholderTextColor={C.slate} accessibilityLabel={HINT[mode]} autoCorrect={false} returnKeyType="search" onSubmitEditing={() => list.length && q.trim() && onPick(list[0].id)} maxFontSizeMultiplier={1.4} style={s.input} />{q ? <IconButton name="close" label="Clear search" onPress={() => setQ('')} /> : null}</View>
    <FlatList data={list} keyExtractor={p => p.id} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: 8, paddingBottom: Math.max(inset.bottom, keys) + 24 }}
      ListHeaderComponent={mode === 'from' && !q ? <Row icon="locate" name="My location" sub={me.sub} onPress={me.onPress} disabled={me.disabled} /> : null}
      ListEmptyComponent={<View style={{ padding: 20 }}><T v="head">No match for “{q.trim()}”</T><T v="note" style={{ marginTop: 4 }}>Rooms and departments are not on this map yet.</T></View>}
      renderItem={({ item }) => <PlaceRow p={item} dist={dist} onPick={onPick} />} />
  </View>;
}
const s = StyleSheet.create({
  row: { minHeight: ROW, paddingLeft: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }, text: { flex: 1, alignSelf: 'stretch', paddingVertical: 8, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  sheet: { position: 'absolute', bottom: 0, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden', userSelect: 'none', boxShadow: '0px -2px 14px rgba(31,41,55,0.16)' },
  name: { fontSize: 17, lineHeight: 24 }, grab: { minHeight: TOP, paddingHorizontal: 20 }, bar: { alignSelf: 'center', marginTop: 8, width: 36, height: 4, borderRadius: 2, backgroundColor: '#C9CCC6' }, head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  page: { ...fill, backgroundColor: C.white }, field: { minHeight: 64, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.white }, input: { flex: 1, minHeight: 48, paddingHorizontal: 8, fontFamily: F.regular, fontSize: 18, color: C.navy, ...Platform.select({ web: { outlineStyle: 'none' }, default: {} }) },
});
