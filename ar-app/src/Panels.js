// The small screens that sit over the map: top bar, place, route, arrival, about
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, C, fill, IconButton, inColumn, Link, Sheet, T, lift, metres, minutes, useWide } from './ui.js';
import { Icon } from './icons.js';
import { WHERE } from './Places.js';
import { toGeo } from './nav.js';

export const settings = Platform.OS === 'web' ? null : () => Linking.openSettings(); // a web page cannot open them
export function TopBar({ onSearch, onAbout }) {
  const i = useSafeAreaInsets(), wide = useWide();
  return <View style={[s.top, { top: i.top + 12 }, wide && inColumn]}><Pressable accessibilityRole="search" accessibilityLabel="Search campus" onPress={onSearch} style={({ pressed }) => [s.search, pressed && { opacity: 0.7 }]}><Icon name="search" color={C.slate} /><T style={{ color: C.slate }}>Search campus</T></Pressable><IconButton name="info" label="About this app" color={C.slate} onPress={onAbout} /></View>;
}
export function MapButtons({ bottom, onCampus, onLocate, active }) {
  return <View style={[s.side, { bottom: bottom + 16 }]}>{[['campus', 'Show the whole campus', onCampus], ['locate', 'Show where I am', onLocate]].map(([n, l, f]) => <IconButton key={n} name={n} label={l} onPress={f} color={n === 'locate' && active ? C.route : C.navy} style={s.round} />)}</View>;
}
export const Credit = ({ bottom, left = 12 }) => <Pressable accessibilityRole="link" accessibilityLabel="Map data from OpenStreetMap contributors" hitSlop={14} onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} style={[s.credit, { left, bottom: bottom + 8 }]}><T v="note" style={{ fontSize: 12, lineHeight: 16 }}>© OpenStreetMap</T></Pressable>;
export function Notice({ text, action, onAction, onDone }) { // says one thing, then leaves
  const i = useSafeAreaInsets(), wide = useWide(); useEffect(() => { const t = setTimeout(onDone, 6000); return () => clearTimeout(t); }, [text]);
  return <View accessibilityLiveRegion="polite" style={[s.notice, { top: i.top + 76 }, wide && inColumn]}><T style={{ color: C.white, flex: 1, fontSize: 15, lineHeight: 20 }}>{text}</T>{action ? <Pressable accessibilityRole="button" onPress={onAction} style={s.act}><T v="item" style={{ color: C.pale }}>{action}</T></Pressable> : null}</View>;
}

export function PlaceSheet({ place, far, onGo, onClose, onHeight }) {
  return <Sheet onHeight={onHeight}><View style={s.row}><View style={{ flex: 1 }}><T v="display" accessibilityRole="header">{place.n}</T><T style={{ color: C.slate, marginTop: 4 }}>{WHERE[place.id]?.[0]}</T>{far == null ? null : <T v="item" style={{ marginTop: 4 }}>{far < 10 ? 'You are here' : `${minutes(far)} walk, ${metres(far)}`}</T>}</View><IconButton name="close" label="Close" onPress={onClose} style={s.x} /></View>
    <Button label="Directions" icon="route" onPress={onGo} style={{ marginTop: 20 }} /></Sheet>;
}

const End = ({ label, icon, text, onPress, last }) => <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${text}. Change`} onPress={onPress} style={({ pressed }) => [s.end, pressed && { backgroundColor: '#F1F2EC' }]}>
  <Icon name={icon} size={22} color={last ? C.navy : C.route} width={last ? 1.8 : 3} /><View style={[s.endT, last && { borderBottomWidth: 0 }]}><T v="item" numberOfLines={1} style={{ flex: 1 }}>{text}</T><T v="note">Change</T></View></Pressable>;
export function RouteBar({ from, to, onBack, onFrom, onTo, onHeight }) {
  const i = useSafeAreaInsets(), wide = useWide();
  return <View onLayout={e => onHeight(Math.round(e.nativeEvent.layout.height))} style={[s.bar, { paddingTop: i.top + 4 }, wide && [inColumn, { borderRadius: 12 }]]}><IconButton name="back" label="Back" onPress={onBack} style={{ marginTop: 2 }} /><View style={{ flex: 1 }}><End label="Start" icon="start" text={from} onPress={onFrom} /><End label="Destination" icon="pin" text={to} onPress={onTo} last /></View></View>;
}
// live: the walk starts where you stand, so the camera can guide you
export function RouteSheet({ length, finding, live, note, denied, far, onCamera, onPreview, onDemo, onHeight }) {
  if (finding) return <Sheet onHeight={onHeight}><View style={[s.row, { alignItems: 'center', gap: 12 }]}><ActivityIndicator color={C.route} /><T v="head">Finding where you are</T></View><T v="note" style={{ marginTop: 8 }}>You can also choose a start above.</T></Sheet>;
  if (length < 3) return <Sheet onHeight={onHeight}><T v="title">You are already here</T><T v="note" style={{ marginTop: 4 }}>Choose another destination above.</T></Sheet>;
  return <Sheet onHeight={onHeight}><View style={s.sum}><T v="display">{minutes(length)}</T><T style={{ color: C.slate }}>{metres(length)} on foot</T></View>
    {note ? <T v="note" style={{ marginTop: 4 }}>{note}</T> : null}
    {live ? <><Button label="Start" icon="camera" onPress={onCamera} style={{ marginTop: 16 }} /><Button kind="plain" label="Preview walk" icon="play" onPress={onPreview} style={{ marginTop: 12 }} /></>
      : <><Button label="Preview walk" icon="play" onPress={onPreview} style={{ marginTop: 16 }} /><View style={s.links}>{denied && settings ? <Link label="Open settings" onPress={settings} /> : far ? <Link label="Get to campus" onPress={toCampus} /> : null}<Link label="Try the camera view" onPress={onDemo} /></View></>}
  </Sheet>;
}
const toCampus = () => { const [la, lo] = toGeo(102, 91.4); Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${la.toFixed(5)},${lo.toFixed(5)}`); };

export function ArrivedSheet({ place, demo, onNext, onDone, onHeight }) {
  return <Sheet onHeight={onHeight}><T style={{ color: C.slate }}>{demo ? 'End of the camera demo' : "You've arrived"}</T><T v="display" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ marginTop: 2 }}>{place.n}</T>
    <Button label="Find another place" icon="search" onPress={onNext} style={{ marginTop: 20 }} /><Button kind="plain" label="Done" onPress={onDone} style={{ marginTop: 12 }} /></Sheet>;
}

export function About({ onClose }) {
  const [h, setH] = useState(0), wide = useWide();
  return <View accessibilityViewIsModal style={fill}><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[fill, { backgroundColor: 'rgba(31,41,55,0.45)' }]} /><Sheet onHeight={setH} style={[{ maxHeight: '90%' }, wide && { position: 'absolute', top: 88, left: 16, right: 'auto', bottom: 'auto', width: 392, marginTop: 0 }]}><ScrollView alwaysBounceVertical={false} scrollEnabled={h > 0}>
    <View style={s.row}><T v="title" accessibilityRole="header" style={{ flex: 1 }}>FCRIT Campus</T><IconButton name="close" label="Close" onPress={onClose} style={s.x} /></View>
    <T style={{ marginTop: 4 }}>A walking guide to the campus of Fr. C. Rodrigues Institute of Technology, Vashi.</T>
    <T v="item" style={{ marginTop: 16 }}>Student project. Not an official college app.</T>
    <T style={{ marginTop: 16, color: C.slate }}>Some buildings and stopping points are estimates and still need checking on site. Guidance works outdoors only.</T>
    <T style={{ marginTop: 16, color: C.slate }}>Your location and camera are used only to guide you. This app does not save or send them.</T>
    <Link label="Help improve this map on GitHub" onPress={() => Linking.openURL('https://github.com/Aarya-Mhatre69/fcrit-campus')} style={{ marginTop: 8 }} />
    <Link label="Map data © OpenStreetMap contributors" onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')} />
  </ScrollView></Sheet></View>;
}
const s = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, maxWidth: 528, minHeight: 52, borderRadius: 12, backgroundColor: C.white, flexDirection: 'row', alignItems: 'center', paddingRight: 4, ...lift }, search: { flex: 1, minHeight: 52, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  side: { position: 'absolute', right: 16, gap: 12 }, round: { backgroundColor: C.white, ...lift }, credit: { position: 'absolute', left: 12, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.85)' },
  notice: { position: 'absolute', left: 16, right: 16, maxWidth: 528, minHeight: 52, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.navy, flexDirection: 'row', alignItems: 'center', gap: 12 }, act: { minHeight: 48, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start' }, x: { marginTop: -10, marginRight: -12 }, sum: { flexDirection: 'row', alignItems: 'baseline', gap: 12 }, links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, marginTop: 8, marginBottom: -8 },
  bar: { position: 'absolute', top: 0, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.white, paddingLeft: 4, paddingBottom: 4, flexDirection: 'row', ...lift }, end: { minHeight: 52, paddingLeft: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }, endT: { flex: 1, minHeight: 52, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line },
});
