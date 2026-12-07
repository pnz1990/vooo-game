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
  ambient: 'pollen' | 'embers' | 'petals' | 'ash' | 'dust';
  bloom: number;
  exposure: number;
  vignette: number;
  accent: string;
  uiTint: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  meadow: {
    id: 'meadow',
    sky: ['#3f6e62', '#a6cca8', '#f4f2d0'],
    celestial: { kind: 'sun', x: 0.62, y: 0.74, r: 22, color: '#fffbe6', glow: '#fff0b8' },
    stars: 0,
    fog: '#bfe6ff',
    grass: ['#9be15d', '#58c23a', '#2f8a2a'],
    dirt: ['#b97a46', '#8a5530', '#5a341c'],
    stone: ['#c9c4bf', '#948c86', '#5f5853'],
    platform: 'wood',
    lava: ['#fff3a0', '#ff8a1a', '#c2300f'],
    ambient: 'pollen',
    bloom: 0.5,
    exposure: 1.0,
    vignette: 0.5,
    accent: '#58c23a',
    uiTint: '#2f8a2a',
  },
  ridge: {
    id: 'ridge',
    sky: ['#1c0a16', '#6e2a2a', '#e88a4a'],
    celestial: { kind: 'sun', x: 0.22, y: 0.86, r: 12, color: '#ffe0b0', glow: '#ff7a3a' },
    stars: 0,
    fog: '#e07a7a',
    grass: ['#d9b04a', '#a8822e', '#6b4f1c'],
    dirt: ['#7a4a3a', '#55302a', '#2e1a1a'],
    stone: ['#8a6a6a', '#5e4646', '#3a2a2e'],
    platform: 'stone',
    lava: ['#fff6b0', '#ff7a1a', '#b0200c'],
    ambient: 'embers',
    bloom: 0.75,
    exposure: 1.0,
    vignette: 0.34,
    accent: '#ff7a1a',
    uiTint: '#a8322e',
  },
  grove: {
    id: 'grove',
    sky: ['#1a1440', '#6a4a9a', '#f0c0e0'],
    celestial: { kind: 'moon', x: 0.66, y: 0.74, r: 26, color: '#fff4fa', glow: '#ffd6f0' },
    stars: 0.55,
    fog: '#a87ab8',
    grass: ['#7fd67a', '#3f9a5a', '#1f5a3a'],
    dirt: ['#6a4a5a', '#4a3040', '#2a1a28'],
    stone: ['#a898b0', '#706080', '#40364e'],
    platform: 'blossom',
    lava: ['#fff1c0', '#ff7a3a', '#b0281c'],
    ambient: 'petals',
    bloom: 0.8,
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
    sky: ['#241a48', '#6a5a9a', '#e0c8f0'],
    celestial: { kind: 'moon', x: 0.4, y: 0.72, r: 24, color: '#f4ecff', glow: '#d8c0ff' },
    stars: 0,
    fog: '#5a9a8a',
    grass: ['#7ae07a', '#2fa85a', '#16603a'],
    dirt: ['#6a4a7a', '#4a2f5a', '#2a1a36'],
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
    sky: ['#3a2414', '#a8703a', '#ffe0a0'],
    celestial: { kind: 'sun', x: 0.5, y: 0.5, r: 0, color: '#ffd38a', glow: '#ffb35a' },
    stars: 0,
    fog: '#8a5a32',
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
    sky: ['#140c2a', '#4a3478', '#c8a0e0'],
    celestial: { kind: 'moon', x: 0.5, y: 0.5, r: 0, color: '#ffe0f8', glow: '#e0b0ff' },
    stars: 0.25,
    fog: '#b89ae0',
    grass: ['#ffd0ec', '#f09ad0', '#a05a9a'],
    dirt: ['#8a6ab0', '#5a3e80', '#2a1a44'],
    stone: ['#b0a0d8', '#7a6aa8', '#4a3a70'],
    platform: 'stone',
    lava: ['#f0f8ff', '#a8d8ff', '#4a6ab0'],
    ambient: 'dust',
    bloom: 0.6,
    exposure: 1.0,
    vignette: 0.55,
    accent: '#ff9ad8',
    uiTint: '#6a3a9a',
  },
};
