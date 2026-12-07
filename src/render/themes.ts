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
    sky: ['#4aa3ff', '#8fd0ff', '#e6f7ff'],
    celestial: { kind: 'sun', x: 0.78, y: 0.8, r: 46, color: '#fff7c2', glow: '#ffe9a0' },
    stars: 0,
    fog: '#bfe6ff',
    grass: ['#9be15d', '#58c23a', '#2f8a2a'],
    dirt: ['#b97a46', '#8a5530', '#5a341c'],
    stone: ['#c9c4bf', '#948c86', '#5f5853'],
    platform: 'wood',
    lava: ['#fff3a0', '#ff8a1a', '#c2300f'],
    ambient: 'pollen',
    bloom: 0.35,
    exposure: 1.0,
    vignette: 0.28,
    accent: '#58c23a',
    uiTint: '#2f8a2a',
  },
  ridge: {
    id: 'ridge',
    sky: ['#3b2a6b', '#e2557a', '#ffb36b'],
    celestial: { kind: 'sun', x: 0.25, y: 0.38, r: 60, color: '#ffd38a', glow: '#ff8a5a' },
    stars: 0.15,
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
    sky: ['#1b1f4d', '#5a3f8a', '#f29bb5'],
    celestial: { kind: 'moon', x: 0.7, y: 0.78, r: 40, color: '#fff4e0', glow: '#ffd6f0' },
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
    sky: ['#1d3a5a', '#3a7a7a', '#d8b86a'],
    celestial: { kind: 'sun', x: 0.72, y: 0.62, r: 52, color: '#fff2c0', glow: '#ffd890' },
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
    vignette: 0.36,
    accent: '#a45ae0',
    uiTint: '#5a2a8a',
  },
  factory: {
    id: 'factory',
    sky: ['#2a1c14', '#5a3a22', '#a8703a'],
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
};
