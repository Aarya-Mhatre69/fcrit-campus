import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as Location from 'expo-location';
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular';
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium';
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold';
import Campus3D from './src/Campus3D';
import Navigate from './src/Navigate.js';
import Preview from './src/Preview.js';
import { PlacesSheet, Search } from './src/Places.js';
import { settings, About, ArrivedSheet, Credit, MapButtons, Notice, PlaceSheet, RouteBar, RouteSheet, TopBar } from './src/Panels.js';
import { allowMotion } from './src/sense';
import { Locator, Trip, distances, offCampus, places, toLocal } from './src/nav.js';
import { Button, C, T, WIDE, fill, metres, useWide } from './src/ui.js';
const by = id => places.find(p => p.id === id), clock = () => Date.now() / 1000;

export default function App() {
  const [fonts, fontErr] = useFonts({ Roboto_400Regular, Roboto_500Medium, Roboto_700Bold });
  if (!fonts && !fontErr) return <View style={{ flex: 1, backgroundColor: C.haze }} />;
  return <SafeAreaProvider><Campus /></SafeAreaProvider>;
}

// at.s: home, place, route, preview, walk, demo, arrived. The map stays mounted under all of them.
function Campus() {
  const edge = useSafeAreaInsets(), wide = useWide(), [at, setAt] = useState({ s: 'home' }), [from, setFrom] = useState(null), [search, setSearch] = useState(null), [about, setAbout] = useState(false), [open, setOpen] = useState(false), [notice, setNotice] = useState(null);
  const place = at.id && by(at.id), covered = !!search || at.s === 'walk' || at.s === 'demo';
  const show = (s, more) => { setNotice(null); setOpen(false); setAt(a => ({ id: a.id, ...more, s })); };

  // ---- where you are ----
  const loc = useRef(new Locator()).current, demoLoc = useRef(new Locator()).current, measured = useRef(null), heading = useRef(null);
  const [gps, setGps] = useState('off'), [spot, setSpot] = useState(null), [dist, setDist] = useState(null), [again, setAgain] = useState(0); // gps: off, finding, on, denied, failed
  const watching = gps === 'finding' || gps === 'on', walking = at.s === 'walk', away = spot ? offCampus(...spot) : 0, here = gps === 'on' && spot && away < 40;
  useEffect(() => { Location.getForegroundPermissionsAsync().then(p => { if (p.granted) setGps(g => g === 'off' ? 'finding' : g); }).catch(() => { }); }, []);
  useEffect(() => { const a = AppState.addEventListener('change', s => { if (s === 'active' && (gps === 'denied' || gps === 'failed')) Location.getForegroundPermissionsAsync().then(p => { if (p.granted) { setGps('finding'); setAgain(n => n + 1); } }).catch(() => { }); }); return () => a.remove(); }, [gps]); // back from settings
  useEffect(() => {
    if (!watching) return; let sub, live = true; (async () => {
      try { const p = await Location.requestForegroundPermissionsAsync(); if (!live) return; if (!p.granted) { setGps('denied'); return; }
        const s = await Location.watchPositionAsync({ accuracy: walking ? Location.Accuracy.BestForNavigation : Location.Accuracy.High, timeInterval: walking ? 1000 : 2000, distanceInterval: 0 }, ({ coords: c }) => {
          if (!live) return; const [x, z] = toLocal(c.latitude, c.longitude); loc.fix(x, z, c.accuracy || 20, clock()); setGps('on'); const m = measured.current;
          if (!m || Math.hypot(m[0] - loc.x, m[1] - loc.z) > 12) { measured.current = [loc.x, loc.z]; setSpot([loc.x, loc.z]); setDist(offCampus(loc.x, loc.z) < 40 ? distances(loc.x, loc.z) : null); } dot.current(); });
        if (live) sub = s; else s.remove(); } catch { if (live) setGps('failed'); }
    })(); return () => { live = false; sub?.remove(); }; }, [watching, walking, again]);
  const pointing = here && !covered && at.s !== 'preview';
  useEffect(() => { // compass for the dot on the map
    if (!pointing || Platform.OS === 'web') return; let sub, live = true, last = 0; Location.watchHeadingAsync(h => { const d = h.trueHeading >= 0 ? h.trueHeading : h.magHeading, now = Date.now(); if (now - last < 100 || !(d >= 0)) return; last = now; heading.current = d * Math.PI / 180; dot.current(); }).then(s => { if (live) sub = s; else s.remove(); }).catch(() => { }); return () => { live = false; heading.current = null; sub?.remove(); }; }, [pointing]);
  const [late, setLate] = useState(false); // a first fix can take a while; do not hold the route back for it
  useEffect(() => { if (gps !== 'finding' || at.s === 'home' || at.s === 'place') { setLate(false); return; } if (late || at.s !== 'route') return; const t = setTimeout(() => setLate(true), 9000); return () => clearTimeout(t); }, [gps, at.s, late]);
  const ask = () => { if (gps === 'on') return; if (gps === 'denied' || gps === 'failed') setAgain(n => n + 1); setGps('finding'); };

  // ---- the route: from where you are, or from a place you chose ----
  const spare = place?.id === 'gate' ? 'main' : 'gate', finding = !from && gps === 'finding' && !late, live = !from && !!here, start = from || (live || finding ? null : spare);
  const fresh = useMemo(() => { if (!place || finding) return null; const p = start && by(start); return new Trip(place, p ? p.x : spot[0], p ? p.z : spot[1]); }, [place, start, finding, live && spot]), kept = useRef(null); if (at.s !== 'preview' && at.s !== 'demo') kept.current = fresh;
  const trip = kept.current; // a first GPS fix must not swap the route in the middle of a preview
  const why = from ? '' : gps === 'denied' ? 'Location is off' : gps === 'on' && !here ? `You are ${metres(away)} from campus` : live || finding ? '' : 'Your location was not found', note = why && `${why}, so this starts at ${by(spare).n}.`;
  const directions = () => { if (gps !== 'on') ask(); setFrom(null); show('route'); };

  // ---- the 3D map ----
  const map = useRef(null), [ready, setReady] = useState(0), [low, setLow] = useState(0), [high, setHigh] = useState(0), fitted = useRef(''), send = m => map.current?.send(m), dot = useRef(() => { });
  dot.current = () => { if (ready && !covered && at.s !== 'preview') send(here ? { type: 'me', x: +loc.x.toFixed(2), z: +loc.z.toFixed(2), heading: heading.current } : { type: 'me', x: null }); };
  useEffect(() => { if (ready) send({ type: 'pause', on: covered }); }, [ready, covered]);
  useEffect(() => { if (ready) send(wide ? { type: 'inset', left: WIDE + 16 } : { type: 'inset', bottom: low, top: at.s === 'route' ? high : edge.top + (at.s === 'preview' ? 104 : at.s === 'arrived' ? 0 : 68) }); }, [ready, low, high, at.s, edge.top, wide]);
  useEffect(() => { if (!ready) return; if (at.s === 'home') send({ type: 'select', id: null }); else if (['place', 'route', 'arrived'].includes(at.s)) send({ type: 'select', id: at.id }); }, [ready, at.s, at.id]);
  useEffect(() => { if (!ready) return; const on = ['route', 'preview', 'walk', 'demo'].includes(at.s) && trip && trip.p.length > 1; if (at.s === 'walk' || at.s === 'demo') { fitted.current = ''; return; } const key = `${at.id} ${start} ${at.s} ${ready}`; if (at.s === 'preview' && fitted.current === key) return; // move the view only for a new route, not for each step you take
    send({ type: 'route', points: on ? trip.p : null, fit: at.s === 'route' && fitted.current !== key }); fitted.current = on ? key : ''; }, [ready, at.s, trip]);
  useEffect(() => { dot.current(); }, [ready, here, spot, at.s, covered]);
  const [life, setLife] = useState({ n: 0, dead: false }), [failed, setFailed] = useState(false); // n: which web view this is
  useEffect(() => { if (life.dead && !covered && !failed) { if (life.n >= 3) setFailed(true); else setLife({ n: life.n + 1, dead: false }); } }, [life, covered, failed]); // wait until the map is on screen, so the camera keeps the memory
  useEffect(() => { if (ready || life.dead || failed) return; const t = setTimeout(() => setFailed(true), 20000); return () => clearTimeout(t); }, [ready, life, failed]);
  const retry = () => { setFailed(false); setLife(l => ({ n: l.n >= 3 ? 0 : l.n + 1, dead: false })); };
  const heard = useCallback(m => { if (m.type === 'ready') { setFailed(false); setReady(n => n + 1); } else if (m.type === 'lost') { fitted.current = ''; setReady(0); setLife(l => ({ ...l, dead: true })); } else act.current(m); }, []), act = useRef(() => { });
  act.current = m => { if (m.type === 'pick' && by(m.id) && ['home', 'place', 'arrived'].includes(at.s)) show('place', { id: m.id }); else if (m.type === 'tap' && at.s === 'place') show('home', { id: null }); else if (m.type === 'tap' && at.s === 'home') setOpen(false); };

  const home = () => show('home', { id: null }), whole = () => send({ type: 'view', id: 'overview' });
  const [wantMe, setWant] = useState(false), locate = () => { if (here) { dot.current(); send({ type: 'follow', on: true }); return; } setWant(true); ask(); };
  useEffect(() => { // answer to the locate button
    if (!wantMe || gps === 'finding' || gps === 'off') return; setWant(false);
    if (here) { dot.current(); send({ type: 'follow', on: true }); } else setNotice(gps === 'denied' ? settings ? { text: 'Location is off. Turn it on to see where you are.', action: 'Settings', onAction: settings } : { text: 'Location is off. Allow it for this site in your browser.' } : { text: gps === 'on' ? `You are ${metres(away)} from campus.` : 'Could not find your location. Try again in the open.' });
  }, [wantMe, gps, here]);
  const back = useRef(() => false); back.current = () => {
    if (about) setAbout(false); else if (search) setSearch(null); else if (open) setOpen(false); else if (at.s === 'home') return false; else if (at.s === 'place' || at.s === 'arrived') home(); else show(at.s === 'route' ? 'place' : 'route'); return true; };
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => back.current()); return () => h.remove(); }, []);
  const picked = id => { const m = search; setSearch(null); if (m === 'from') setFrom(id); else if (m === 'to') { if (from === id) setFrom(null); setAt({ s: 'route', id }); } else show('place', { id }); };
  const me = { sub: here ? 'On campus' : gps === 'on' ? `${metres(away)} from campus` : gps === 'denied' ? 'Location is off' : gps === 'finding' ? 'Finding where you are' : 'Uses your phone location', disabled: gps === 'on' && !here, onPress: () => { setSearch(null); setFrom(null); ask(); } };
  const demo = () => { const [x, z] = trip.p[0]; demoLoc.pin(x, z, clock()); show('demo'); }, onMap = at.s !== 'walk' && at.s !== 'demo';

  return <View style={{ flex: 1, backgroundColor: C.haze, overflow: 'hidden' }}><StatusBar style="dark" />
    <View style={fill} importantForAccessibility={covered || about ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered || about}>{life.dead ? null : <Campus3D key={life.n} ref={map} onMessage={heard} />}</View>
    {!ready ? <View style={[s.load, wide ? { paddingLeft: WIDE + 48 } : { paddingBottom: low }]}><T v="title">FCRIT Campus</T><T v="note" style={{ marginTop: 4, textAlign: 'center' }}>{failed ? 'The 3D map could not load. You can still pick a place and get directions.' : 'Loading the map'}</T>{failed ? <Button label="Try again" onPress={retry} style={{ marginTop: 16, paddingHorizontal: 32 }} /> : null}</View> : null}
    {onMap && at.s !== 'preview' ? <Credit bottom={wide ? 0 : low} left={wide ? WIDE + 28 : 12} /> : null}
    {at.s === 'home' || at.s === 'place' ? <MapButtons bottom={wide ? 8 : low} onCampus={whole} onLocate={locate} active={here} /> : null}
    {onMap ? <View pointerEvents="box-none" style={wide ? { position: 'absolute', left: 16, top: 0, bottom: 0, width: WIDE } : fill}>
      {at.s === 'home' || at.s === 'place' ? <TopBar onSearch={() => setSearch('place')} onAbout={() => setAbout(true)} /> : null}
      {at.s === 'home' ? <PlacesSheet dist={dist} note={dist ? 'Nearest first' : away ? `${metres(away)} from campus` : ''} open={open} setOpen={setOpen} onPick={id => show('place', { id })} onHeight={setLow} />
        : at.s === 'place' ? <PlaceSheet key={at.id} place={place} far={dist?.[at.id]} onGo={directions} onClose={home} onHeight={setLow} />
        : at.s === 'route' ? <><RouteBar from={start ? by(start).n : 'My location'} to={place.n} onBack={() => show('place')} onFrom={() => setSearch('from')} onTo={() => setSearch('to')} onHeight={setHigh} /><RouteSheet length={trip?.p.length > 1 ? trip.L : 0} finding={finding} live={live} note={note} denied={gps === 'denied' && !from} far={gps === 'on' && !here} onCamera={() => { allowMotion(); show('walk'); }} onPreview={() => show('preview')} onDemo={demo} onHeight={setLow} /></>
        : at.s === 'preview' ? <Preview key={life.n} trip={trip} map={map} onClose={() => show('route')} onHeight={setLow} />
        : <ArrivedSheet place={place} demo={at.demo} onNext={() => { home(); setSearch('place'); }} onDone={home} onHeight={setLow} />}
      {notice && at.s !== 'preview' ? <Notice {...notice} onDone={() => setNotice(null)} /> : null}</View>
      : <View style={fill}><Navigate key={at.id + at.s} place={place} demo={at.s === 'demo'} loc={at.s === 'demo' ? demoLoc : loc} problem={at.s === 'demo' ? '' : gps === 'denied' ? settings ? 'Location is off. Tap here to allow it.' : 'Location is off. Allow it for this site in your browser.' : gps === 'failed' ? 'Could not start GPS. Turn on location and try again.' : ''} onArrive={() => show('arrived', { demo: at.s === 'demo' })} onStop={() => show('route')} /></View>}
    {search ? <Search mode={search} dist={dist} me={me} not={search === 'from' ? at.id : search === 'to' ? from : null} onPick={picked} onClose={() => setSearch(null)} /> : null}
    {about ? <About onClose={() => setAbout(false)} /> : null}
  </View>;
}
const s = StyleSheet.create({ load: { ...fill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, backgroundColor: C.haze } });
