import type { ThemeId } from '../sim/types';

export interface Theme {
  id: ThemeId;
  sky: [string, string, string]; // top, middle, horizon
  celestial: { kind: 'sun' | 'moon'; x: number; y: number; r: number; color: string; glow: string };
  stars: number; // 0..1 star density
  fog: string; // atmospheric tint for far layers
  grass: [string, string, string]; // light, base, dark
  dirt: [string, string, string];
  stone: [string, string, string];
  platform: 'wood' | 'stone' | 'blossom' | 'basalt' | 'steel';
  lava: [string, string, string]; // core, mid, crust
  ambient: 'pollen' | 'embers' | 'petals' | 'ash' | 'dust' | 'bubbles' | 'snow';
  bloom: number;
  exposure: number;
  vignette: number;
  accent: string;
  uiTint: string;
  /** How dark the world is outside the light of Vooo and the glowing creatures (0 = not at all). */
  darkness?: number;
}

export const THEMES: Record<ThemeId, Theme> = {
  meadow: {
    id: 'meadow',
    sky: ['#e4cdb8', '#f4dcba', '#fcefcc'],
    celestial: { kind: 'sun', x: 0.84, y: 0.9, r: 13, color: '#fff2d4', glow: '#a08058' },
    stars: 0,
    fog: '#f0dcbc',
    grass: ['#c8d860', '#6e9a34', '#3a5a22'],
    dirt: ['#ac8458', '#6a4630', '#3a2418'],
    stone: ['#c9c4bf', '#948c86', '#5f5853'],
    platform: 'wood',
    lava: ['#fff3a0', '#ff8a1a', '#c2300f'],
    ambient: 'pollen',
    bloom: 0.3,
    exposure: 1.0,
    vignette: 0.5,
    accent: '#58c23a',
    uiTint: '#2f8a2a',
  },
  ridge: {
    id: 'ridge',
    // a smoky amber sky over a dark basalt mine, as in the concept painting
    sky: ['#3e3430', '#7e6858', '#d49c68'],
    celestial: { kind: 'sun', x: 0.22, y: 0.86, r: 10, color: '#ffe0a8', glow: '#9a5a2a' },
    stars: 0,
    fog: '#8a6450',
    grass: ['#d9b04a', '#a8822e', '#6b4f1c'],
    dirt: ['#7a4a3a', '#55302a', '#2e1a1a'],
    stone: ['#8a6a6a', '#5e4646', '#3a2a2e'],
    platform: 'stone',
    lava: ['#fff6b0', '#ff7a1a', '#b0200c'],
    ambient: 'embers',
    bloom: 0.42,
    exposure: 1.0,
    vignette: 0.34,
    accent: '#ff7a1a',
    uiTint: '#a8322e',
  },
  grove: {
    id: 'grove',
    // a bright pastel day over the blossom islands, as in the concept painting: blue overhead into
    // a warm cream and pink horizon
    sky: ['#7e9ed6', '#d8c4dc', '#fbe6d6'],
    celestial: { kind: 'sun', x: 0.8, y: 0.9, r: 12, color: '#fffaf0', glow: '#ffe0d0' },
    stars: 0,
    fog: '#f0d4dc',
    grass: ['#7fd67a', '#3f9a5a', '#1f5a3a'],
    dirt: ['#6a4a5a', '#4a3040', '#2a1a28'],
    stone: ['#a898b0', '#706080', '#40364e'],
    platform: 'blossom',
    lava: ['#fff1c0', '#ff7a3a', '#b0281c'],
    ambient: 'petals',
    bloom: 0.45,
    exposure: 1.0,
    vignette: 0.36,
    accent: '#ff8fb8',
    uiTint: '#8a3f7a',
  },
  peak: {
    id: 'peak',
    sky: ['#070a1f', '#1a1f4a', '#4a2a5a'],
    celestial: { kind: 'moon', x: 0.2, y: 0.82, r: 36, color: '#f2f4ff', glow: '#a0b8ff' },
    stars: 1,
    fog: '#3a2a5a',
    grass: ['#5a7a8a', '#3a5060', '#1e2a36'],
    dirt: ['#3a3048', '#262036', '#141020'],
    stone: ['#6a6488', '#44405e', '#24223a'],
    platform: 'basalt',
    lava: ['#fffbe0', '#ff6a10', '#a01808'],
    ambient: 'ash',
    bloom: 1.0,
    exposure: 1.05,
    vignette: 0.42,
    accent: '#ff6a10',
    uiTint: '#4a3a8a',
  },
  jungle: {
    id: 'jungle',
    // a violet dusk with a warm sunset glowing low between the trees
    sky: ['#3a2a6a', '#9a6aa8', '#f4b890'],
    celestial: { kind: 'sun', x: 0.2, y: 0.78, r: 14, color: '#fff0c8', glow: '#ffb070' },
    stars: 0,
    fog: '#8a6aa0',
    // moss, not lawn: olive-yellow on the lit lip, as in the temple and Grapezilla mockups
    grass: ['#bcd462', '#6e9a3a', '#3a5c2a'],
    // warm brown earth with a violet cast in the shadow, as in the temple mockup's cutaway
    dirt: ['#8a6a5a', '#5a4240', '#33242c'],
    stone: ['#8a8aa8', '#5a5a7a', '#36364e'],
    platform: 'wood',
    lava: ['#f0d8ff', '#a45ae0', '#4a1a7a'],
    ambient: 'pollen',
    bloom: 0.55,
    exposure: 1.0,
    vignette: 0.5,
    accent: '#a45ae0',
    uiTint: '#5a2a8a',
  },
  factory: {
    id: 'factory',
    sky: ['#3a2e24', '#9a7a58', '#f4e0bc'],
    celestial: { kind: 'sun', x: 0.5, y: 0.5, r: 0, color: '#ffd38a', glow: '#ffb35a' },
    stars: 0,
    fog: '#8a7258',
    grass: ['#ffd84a', '#e0a10b', '#8a5a06'],
    dirt: ['#5a5f6e', '#3a3e4a', '#22242c'],
    stone: ['#8a96a8', '#5a6478', '#343a48'],
    platform: 'steel',
    lava: ['#fff6b0', '#ffc21a', '#c27a06'],
    ambient: 'dust',
    bloom: 0.6,
    exposure: 1.0,
    vignette: 0.4,
    accent: '#ffd21f',
    uiTint: '#8a5a06',
  },
  caverns: {
    id: 'caverns',
    // (warm mauve cave haze, not a night sky: whatever shows past the chambers is far rock)
    sky: ['#2e1c28', '#6a4858', '#b88ca0'],
    celestial: { kind: 'moon', x: 0.5, y: 0.5, r: 0, color: '#ffe0f8', glow: '#e0b0ff' },
    stars: 0.25,
    fog: '#d0a8b4',
    grass: ['#ffd0ec', '#f09ad0', '#a05a9a'],
    dirt: ['#a87a88', '#6a4652', '#2a1820'],
    stone: ['#d0a8b0', '#8a6470', '#4a2e3a'],
    platform: 'stone',
    lava: ['#f0f8ff', '#a8d8ff', '#4a6ab0'],
    ambient: 'dust',
    bloom: 0.6,
    exposure: 1.0,
    vignette: 0.55,
    accent: '#ff9ad8',
    uiTint: '#6a3a9a',
  },
  marshmallow: {
    id: 'marshmallow',
    sky: ['#7aa8e0', '#c8dcf4', '#ffe4f0'],
    // (a soft winter sun low over the peaks, as in the concept painting: not a blown-out disc)
    celestial: { kind: 'sun', x: 0.22, y: 0.86, r: 20, color: '#fff6e0', glow: '#f0d8c8' },
    stars: 0,
    fog: '#c8dcf4',
    grass: ['#ffffff', '#f4dcec', '#b8b0dc'],
    dirt: ['#b08a72', '#7a5040', '#3a2218'],
    stone: ['#c8a088', '#8a6050', '#4a2e22'],
    platform: 'stone',
    lava: ['#ffffff', '#c8dcf4', '#7a90c8'],
    ambient: 'snow',
    bloom: 0.3,
    exposure: 1.0,
    vignette: 0.35,
    accent: '#ff9ac8',
    uiTint: '#6a7ac8',
  },
  bay: {
    id: 'bay',
    sky: ['#8af0ee', '#1a8ab8', '#04203e'],
    celestial: { kind: 'sun', x: 0.42, y: 1.02, r: 0, color: '#f0ffff', glow: '#b8fff8' },
    stars: 0,
    fog: '#1a8ab0',
    grass: ['#ffe6b0', '#e8c890', '#a88a60'],
    dirt: ['#3a8aa0', '#1e5a78', '#0a2a48'],
    stone: ['#6ab8c8', '#2a7a98', '#0e3a5a'],
    platform: 'stone',
    lava: ['#f0f8ff', '#a8d8ff', '#4a6ab0'],
    ambient: 'bubbles',
    bloom: 0.65,
    exposure: 1.0,
    vignette: 0.55,
    accent: '#4af0e0',
    uiTint: '#1a6a9a',
  },
  deep: {
    id: 'deep',
    sky: ['#1e4a5a', '#123040', '#0a1a24'],
    celestial: { kind: 'sun', x: 0.5, y: 1.1, r: 0, color: '#a8e8ff', glow: '#3a8ad0' },
    stars: 0,
    fog: '#14303c',
    grass: ['#5af0e8', '#1a8a9a', '#0a2a48'],
    dirt: ['#2a3a40', '#121e24', '#04080a'],
    stone: ['#3a5058', '#18262c', '#04080a'],
    platform: 'stone',
    lava: ['#c8faff', '#4ac8f0', '#0a3a6a'],
    ambient: 'bubbles',
    bloom: 0.7,
    exposure: 1.0,
    vignette: 0.6,
    accent: '#5af8ff',
    uiTint: '#0e2a5a',
    // (a deep teal murk, as in the concept painting: dark, but the rock and the gardens still read)
    darkness: 0.45,
  },
  rift: {
    id: 'rift',
    sky: ['#f4c88a', '#ffe4c4', '#fff8ec'],
    // (a warm sun glowing through the cloud, as in the concept painting: never a white-out)
    celestial: { kind: 'sun', x: 0.55, y: 0.92, r: 14, color: '#fff4d8', glow: '#f8c888' },
    stars: 0,
    fog: '#ffe8cc',
    grass: ['#e4f4a8', '#9cc068', '#55753e'],
    dirt: ['#d8c8b0', '#9a8c7c', '#463c38'],
    stone: ['#e4d8c4', '#9a8c7c', '#463c38'],
    platform: 'stone',
    lava: ['#ffffff', '#ffe8c0', '#e0b080'],
    ambient: 'petals',
    bloom: 0.25,
    exposure: 0.94,
    vignette: 0.35,
    accent: '#ffc070',
    uiTint: '#a8784a',
  },
};
