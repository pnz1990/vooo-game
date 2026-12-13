// The "look" of each world: light, atmosphere and colour grading. Everything here is about mood,
// not content: where the light comes from, how thick the air is between the layers, what colour
// the shadows fall into, and how the final image is graded. Every world uses the same systems with
// its own numbers, so new worlds get the full treatment by filling in one entry.
import type { ThemeId } from '../sim/types';

export interface Look {
  /** Light shafts from the sun or moon: strength (0 = none), colour, and how many beams. */
  rays: number;
  rayColor: string;
  rayCount: number;
  /** Air between the parallax layers: haze colour and how strongly the farthest layer sinks into it. */
  haze: string;
  hazeFar: number;
  /** Mist bands drifting between the layers. */
  mist: number;
  mistColor: string;
  /** Colour the deep ground and the foreground silhouettes fall into. */
  shadow: string;
  /** Warm (or cool) light catching the top edge of the ground. */
  rim: string;
  rimStrength: number;
  /** Final grade: shadows are lifted toward `lift`, highlights pushed toward `gain`. */
  lift: string;
  gain: string;
  contrast: number;
  saturation: number;
  /** Out-of-focus glowing motes drifting close to the camera. */
  bokeh: number;
  bokehColor: string;
  /** Foreground silhouette set drawn in front of the play field. */
  foreground: ThemeId;
  /** Foliage framing the top of the screen (dark leaves and hanging moss). */
  canopy?: { shadow: string; lit: string; rock?: boolean };
  /** Where the light shafts come from, in screen units (default: the sun or moon). */
  raySource?: [number, number];
  /** Rippling light from a water surface overhead, drawn over the scene (0 = none). */
  caustics?: number;
}

export const LOOKS: Record<ThemeId, Look> = {
  meadow: {
    rays: 0.45,
    rayColor: '#fff0c4',
    rayCount: 6,
    raySource: [0.82, 1.3],
    haze: '#f0dcbc',
    hazeFar: 0.12,
    mist: 0.25,
    mistColor: '#fff4e0',
    shadow: '#1c1a10',
    rim: '#fff0c0',
    rimStrength: 0.75,
    lift: '#14100a',
    gain: '#fff2d8',
    contrast: 1.08,
    saturation: 1.08,
    bokeh: 0.9,
    bokehColor: '#fff0c0',
    foreground: 'meadow',
    // (no dark canopy framing the top: the meadow is open to the sky)
  },
  ridge: {
    rays: 0.28,
    rayColor: '#ffc080',
    rayCount: 4,
    raySource: [0.58, 1.3],
    haze: '#8a6e5c',
    hazeFar: 0.06,
    mist: 0.12,
    mistColor: '#b89070',
    shadow: '#1e1410',
    rim: '#ffb878',
    rimStrength: 0.7,
    lift: '#160c08',
    gain: '#fff0dc',
    contrast: 1.14,
    saturation: 1.0,
    bokeh: 0.55,
    bokehColor: '#ffb040',
    foreground: 'ridge',
    // (no rock ceiling: the volcano's flanks are open to the sky)
  },
  grove: {
    rays: 0.3,
    rayColor: '#fff4e6',
    rayCount: 5,
    raySource: [0.8, 1.35],
    haze: '#f0d6e0',
    hazeFar: 0.06,
    mist: 0.22,
    mistColor: '#fff0f2',
    shadow: '#3a2a3a',
    rim: '#fff4e0',
    rimStrength: 0.7,
    lift: '#2a1e28',
    gain: '#fff8f0',
    contrast: 1.04,
    saturation: 1.02,
    bokeh: 1,
    bokehColor: '#ffd0f0',
    foreground: 'grove',
    // (no canopy framing the top: the orchard islands float in open sky)
  },
  peak: {
    rays: 0.35,
    rayColor: '#b8c8ff',
    rayCount: 5,
    haze: '#4a3a7a',
    hazeFar: 0.5,
    mist: 0.3,
    mistColor: '#7a6aa8',
    shadow: '#08061a',
    rim: '#ff9a50',
    rimStrength: 0.6,
    lift: '#0e0a2e',
    gain: '#ffe0c8',
    contrast: 1.1,
    saturation: 1.05,
    bokeh: 0.5,
    bokehColor: '#ff9a50',
    foreground: 'peak',
  },
  factory: {
    rays: 0.5,
    rayColor: '#ffe0a8',
    rayCount: 6,
    raySource: [0.5, 1.4],
    haze: '#b49a7a',
    hazeFar: 0.08,
    mist: 0.2,
    mistColor: '#e8dcc4',
    shadow: '#1a120e',
    rim: '#ffd890',
    rimStrength: 0.7,
    lift: '#06141a',
    gain: '#fff0d0',
    contrast: 1.06,
    saturation: 0.96,
    bokeh: 0.9,
    bokehColor: '#ffe0a0',
    foreground: 'factory',
  },
  jungle: {
    rays: 0.45,
    rayColor: '#ffd8b0',
    rayCount: 5,
    raySource: [0.2, 1.3],
    haze: '#8a7ab8',
    hazeFar: 0.12,
    mist: 0.4,
    mistColor: '#b8a8e0',
    shadow: '#2c2040', // (cool deep violet: shadows in the jungle are coloured, never black)
    rim: '#d8ffc0',
    rimStrength: 0.7,
    lift: '#0c0828',
    gain: '#f4ecff',
    contrast: 1.12,
    saturation: 1.15,
    bokeh: 1,
    bokehColor: '#e0b0ff',
    foreground: 'jungle',
    canopy: { shadow: '#33224a', lit: '#7a4a9a' },
  },
  caverns: {
    rays: 0.35,
    rayColor: '#ffd8f4',
    rayCount: 4,
    raySource: [0.55, 1.35],
    haze: '#b88aa8', // (distance sinks into a deeper rose, not a pale fog)
    hazeFar: 0.06,
    // (a light veil only: the crystal chambers and floss falls behind must stay crisp)
    mist: 0.08,
    mistColor: '#c8a0d8',
    shadow: '#3a2444', // (shadows are plum, never black)
    rim: '#ffd0f4',
    rimStrength: 0.75,
    lift: '#0a0824',
    gain: '#fff0fc',
    contrast: 1.12,
    saturation: 1.12,
    bokeh: 1,
    bokehColor: '#c8e8ff',
    foreground: 'grove',
    canopy: { shadow: '#5a3444', lit: '#c08a98', rock: true },
  },
  marshmallow: {
    rays: 0.2,
    rayColor: '#fff4fa',
    rayCount: 5,
    raySource: [0.7, 1.3],
    haze: '#c8dcf4',
    hazeFar: 0.1,
    mist: 0.4,
    mistColor: '#ffffff',
    shadow: '#3a2630',
    rim: '#ffffff',
    rimStrength: 0.7,
    lift: '#1a2050',
    gain: '#fff8fc',
    contrast: 1.06,
    saturation: 1.08,
    bokeh: 0.7,
    bokehColor: '#ffe0f0',
    foreground: 'marshmallow',
  },
  bay: {
    rays: 0.7,
    rayColor: '#c8fff4',
    rayCount: 6,
    raySource: [0.42, 1.25],
    haze: '#1a8ab0',
    hazeFar: 0.2,
    mist: 0.35,
    mistColor: '#7ae0e8',
    shadow: '#021830',
    rim: '#b8fff4',
    rimStrength: 0.8,
    lift: '#021a30',
    gain: '#f0fffc',
    contrast: 1.1,
    saturation: 1.15,
    bokeh: 0.6,
    bokehColor: '#b8fff0',
    foreground: 'bay',
    caustics: 0.55,
  },
  deep: {
    rays: 0.18,
    rayColor: '#5ab8ff',
    rayCount: 4,
    raySource: [0.5, 1.45],
    haze: '#16323e',
    hazeFar: 0.3,
    mist: 0.2,
    mistColor: '#1a4a5a',
    shadow: '#061620',
    rim: '#7af8ff',
    rimStrength: 1.0,
    lift: '#04141c',
    gain: '#c8f0ff',
    contrast: 1.15,
    saturation: 1.1,
    bokeh: 0.8,
    bokehColor: '#6af8ff',
    foreground: 'deep',
    caustics: 0.1,
  },
  rift: {
    rays: 0.18,
    rayColor: '#fff0c8',
    rayCount: 5,
    raySource: [0.55, 1.3],
    haze: '#ffe8cc',
    hazeFar: 0.12,
    mist: 0.12,
    mistColor: '#fffaf0',
    shadow: '#4a3448',
    rim: '#fff4d0',
    rimStrength: 0.9,
    lift: '#3a2840',
    gain: '#fffaf0',
    contrast: 1.08,
    saturation: 1.14,
    bokeh: 0.8,
    bokehColor: '#ffe8b0',
    foreground: 'rift',
  },
};
