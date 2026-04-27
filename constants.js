// ─── Global constants shared by all modules ──────────────────────────────────
export const CANVAS_W = 800;
export const CANVAS_H = 450;
export const GROUND_Y = 400; // Y coordinate where player feet rest

export const STANDING_H = 70;
export const SLIDING_H  = 30;
export const PLAYER_W   = 36;

export const ZONES = [
  {
    id: 0,
    name: 'NEON CITY',
    dist: 0,
    themeColor:  '#00ffff',
    accentColor: '#ff00ff',
    trailColor:  '#00ddff',
    bgTop:    '#030315',
    bgBottom: '#080830',
  },
  {
    id: 1,
    name: 'CYBER TUNNEL',
    dist: 500,
    themeColor:  '#ff00aa',
    accentColor: '#00ffaa',
    trailColor:  '#ff44cc',
    bgTop:    '#030510',
    bgBottom: '#080520',
  },
  {
    id: 2,
    name: 'SKY BRIDGE',
    dist: 1000,
    themeColor:  '#ffaa00',
    accentColor: '#00aaff',
    trailColor:  '#ffcc44',
    bgTop:    '#000318',
    bgBottom: '#050828',
  },
  {
    id: 3,
    name: 'VOID REALM',
    dist: 1500,
    themeColor:  '#ff0055',
    accentColor: '#bb00ff',
    trailColor:  '#ff2266',
    bgTop:    '#0a0003',
    bgBottom: '#04000a',
  },
  {
    id: 4,
    name: 'DATA STREAM',
    dist: 2000,
    themeColor:  '#00ff88',
    accentColor: '#00ccff',
    trailColor:  '#00ee77',
    bgTop:    '#000806',
    bgBottom: '#001a0a',
  },
];
