// One stroke set, drawn on a 24 grid
import Svg, { Path } from 'react-native-svg';
const P = {
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.300 15.300 20 20',
  back: 'M20 12H4.500M11 5l-7 7 7 7', close: 'M6 6l12 12M18 6 6 18', next: 'M9 5l7 7-7 7',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.500M12 7.600v.01',
  locate: 'M12 18.500a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22M12 12v.01',
  campus: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  pin: 'M12 21.500S5 14.800 5 9.600a7 7 0 0 1 14 0c0 5.200-7 11.900-7 11.900ZM12 12a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800Z',
  start: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z',
  route: 'M6 21v-7a3 3 0 0 1 3-3h10M15 6.500l4.500 4.500-4.500 4.500', camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4ZM12 16.200a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z',
  stop: 'M12 21.500a9.500 9.500 0 1 0 0-19 9.500 9.500 0 0 0 0 19ZM8.900 8.900l6.200 6.200M15.100 8.900l-6.200 6.200',
  play: 'M8 5v14l11-7Z', pause: 'M8.500 5v14M15.500 5v14', last: 'M6 5v14l9.500-7ZM18 5v14', again: 'M5 12a7 7 0 1 0 2.200-5.100M7.500 2.800v4.400h4.400',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5',
  building: 'M5 21V4h14v17M3 21h18M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4.500h4V21', food: 'M7 3v18M4.500 3v5a2.500 2.500 0 0 0 5 0V3M17 21v-7M17 14c-2.500-1-3-9 0-11Z',
  church: 'M12 2v6M9.800 4.300h4.400M5 21v-7l7-6 7 6v7ZM10 21v-4a2 2 0 0 1 4 0v4', gate: 'M4 21V6M20 21V6M4 8h16M8 8v13M12 8v13M16 8v13M3 21h18',
  tree: 'M12 21v-9M12 15.500l3-2.500M12 16.500a6 6 0 0 1-4.500-10 5 5 0 0 1 9 0 6 6 0 0 1-4.500 10ZM8 21h8', water: 'M3 8c3-2.500 6 2.500 9 0s6 2.500 9 0M3 13c3-2.500 6 2.500 9 0s6 2.500 9 0M3 18c3-2.500 6 2.500 9 0s6 2.500 9 0',
  path: 'M8 21c0-6 8-6 8-10S9 7 9 3M8 21h.01M16 21h.01', field: 'M3 6h18v12H3ZM12 6v12M12 14.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z', workshop: 'M4.500 19.500l8.500-8.500M9.500 6.500 12 4c3-1.500 5.500-.5 7 1.500l-1.500 1.500L20.500 10 17 13.500 14 10.500l-1 .5-3-3Z',
};
export const Icon = ({ name, size = 24, color = '#1F2937', width = name === 'stop' ? 1.3 : 1.8 }) => <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={P[name]} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;

export const TURN = { right: 'M7 27V14a5 5 0 0 1 5-5h16M21 2l7 7-7 7', left: 'M25 27V14a5 5 0 0 0-5-5H4M11 2L4 9l7 7', on: 'M16 28V4M8 12l8-8 8 8', back: 'M23 28V12a7.500 7.500 0 0 0-15 0v13M2 19l6 6 6-6', end: 'M16 29S6 19.500 6 12.500a10 10 0 0 1 20 0C26 19.500 16 29 16 29ZM16 15.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', wait: 'M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM16 10v7l5 3' };
// flip: turning round to the right, so the arrow curls right
export const TurnIcon = ({ name, flip, size = 36, color = '#1F2937' }) => <Svg width={size} height={size} viewBox="0 0 32 32"><Path transform={flip ? 'translate(32 0) scale(-1 1)' : undefined} d={TURN[name]} stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
