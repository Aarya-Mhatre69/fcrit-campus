// Colours, type and the few controls every screen shares
import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, TurnIcon } from './icons.js';

export const C = { brick: '#A73121', brickDown: '#8A2719', ivory: '#FDFFF7', white: '#FFFFFF', navy: '#1F2937', slate: '#4B5563', pale: '#DBE8FF', line: '#E4E5E0', route: '#1A6FE0', haze: '#DFEAF1' };
const font = n => Platform.OS === 'web' ? `${n}, Roboto, system-ui, sans-serif` : n;
export const F = { regular: font('Roboto_400Regular'), medium: font('Roboto_500Medium'), bold: font('Roboto_700Bold') };
export const fill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
export const WIDE = 392, useWide = () => useWindowDimensions().width >= 900; // on a laptop the panels stack in a column on the left
export const inColumn = { position: 'relative', left: 0, right: 0, top: 0, bottom: 0, marginTop: 12 };
export const lift = { boxShadow: '0px 2px 10px rgba(31,41,55,0.18)' };
export const near = m => m < 10 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5;
export const metres = m => m >= 1000 ? `${m < 10000 ? (m / 1000).toFixed(1) : Math.round(m / 1000)} km` : `${near(m)} m`;
export const minutes = m => `${Math.max(1, Math.round(m / 75))} min`; // an easy walk, 75 m a minute

const type = StyleSheet.create({
  display: { fontFamily: F.bold, fontSize: 28, lineHeight: 34, color: C.navy },
  title: { fontFamily: F.bold, fontSize: 22, lineHeight: 28, color: C.navy },
  head: { fontFamily: F.bold, fontSize: 18, lineHeight: 24, color: C.navy },
  item: { fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: C.navy },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: C.navy },
  note: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.slate },
});
export const T = ({ v = 'body', style, ...p }) => <Text maxFontSizeMultiplier={1.4} {...p} style={[type[v], style]} />;

export function Button({ label, icon, onPress, kind = 'main', disabled, style }) {
  const main = kind === 'main', ink = main ? C.white : C.navy;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.btn, main ? { backgroundColor: pressed ? C.brickDown : C.brick } : [s.plain, pressed && { backgroundColor: '#F1F2EC' }], disabled && { opacity: 0.45 }, style]}>
    {icon ? <Icon name={icon} size={22} color={ink} /> : null}<T v="item" numberOfLines={1} style={{ color: ink }}>{label}</T></Pressable>;
}
export function IconButton({ name, label, onPress, color = C.navy, size = 24, style, disabled }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.icon, pressed && { backgroundColor: '#F1F2EC' }, disabled && { opacity: 0.35 }, style]}><Icon name={name} size={size} color={color} /></Pressable>;
}
export function Link({ label, onPress, style }) {
  return <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }, style]}><T v="item" style={{ fontSize: 15, textDecorationLine: 'underline' }}>{label}</T></Pressable>;
}

// A panel at the bottom, as tall as what is in it. onHeight lets the map keep its subject above the panel.
export function Sheet({ children, onHeight, style }) {
  const inset = useSafeAreaInsets(), wide = useWide(), y = useRef(new Animated.Value(1)).current;
  useEffect(() => { Animated.timing(y, { toValue: 0, duration: 220, useNativeDriver: Platform.OS !== 'web' }).start(); }, []);
  return <Animated.View onLayout={e => onHeight?.(Math.round(e.nativeEvent.layout.height))} style={[s.sheet, { paddingBottom: Math.max(16, inset.bottom + 8), transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, wide ? 12 : 80] }) }] }, wide && [inColumn, s.wide], style]}>{children}</Animated.View>;
}

// The direction card, the same on the map preview and over the camera
export function TurnCard({ icon, text, m = null, side, style }) {
  return <View accessible accessibilityLiveRegion="polite" accessibilityLabel={m === null ? text : `${text}, ${near(m)} metres`} style={[s.card, style]}>
    <View style={s.turn}><TurnIcon name={icon} flip={icon === 'back' && side > 0} />{m !== null ? <T v="item" style={s.m}>{near(m)} m</T> : null}</View>
    <T v="title" numberOfLines={2} style={s.say}>{text}</T></View>;
}

const s = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: 10, paddingHorizontal: 20, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  plain: { backgroundColor: C.white, borderWidth: 1, borderColor: '#C9CCC6' },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  sheet: { position: 'absolute', bottom: 0, width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: C.white, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 20, paddingHorizontal: 20, boxShadow: '0px -2px 14px rgba(31,41,55,0.16)' },
  card: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', minHeight: 84, minWidth: 250, maxWidth: '90%', paddingHorizontal: 28, paddingVertical: 12, borderRadius: 18, backgroundColor: C.white, gap: 22, ...lift },
  wide: { borderRadius: 16, ...lift },
  turn: { alignItems: 'center', minWidth: 44 }, m: { lineHeight: 20 }, say: { fontSize: 24, lineHeight: 30, flexShrink: 1 },
});
