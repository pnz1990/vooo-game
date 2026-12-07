// Self-checks for the procedural art, run by the e2e suite in a real browser.
import { THEMES } from '../themes';
import { buildLayers } from './backgrounds';
import { decorKinds, paintDecor } from './decor';

export interface SeamReport {
  theme: string;
  layer: number;
  /** fraction of pixel rows where the wrap seam is a visible discontinuity */
  badRows: number;
}

/** Every parallax layer repeats horizontally, so its right edge must flow into its left edge. */
export function layerSeams(): SeamReport[] {
  const out: SeamReport[] = [];
  for (const t of Object.values(THEMES)) {
    buildLayers(t).forEach((a, li) => {
      const { width: w, height: h } = a.canvas;
      const d = a.canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
      const px = (x: number, y: number) => (y * w + x) * 4;
      const diff = (i: number, j: number) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) + Math.abs(d[i + 3] - d[j + 3]);
      let bad = 0;
      for (let y = 0; y < h; y++) {
        const seam = diff(px(w - 1, y), px(0, y));
        const near = Math.max(diff(px(0, y), px(1, y)), diff(px(w - 2, y), px(w - 1, y)));
        if (seam > near * 2 + 48) bad++;
      }
      out.push({ theme: t.id, layer: li, badRows: bad / h });
    });
  }
  return out;
}

export interface ClipReport {
  theme: string;
  kind: string;
  seed: number;
  /** strongest alpha (0..1) found on the top, left or right border: art cut off by its canvas */
  edge: number;
}

/** Decor sprites sit on the ground, so only their bottom row may be cut. Anything else is clipping. */
export function decorClipping(): ClipReport[] {
  const out: ClipReport[] = [];
  for (const t of Object.values(THEMES)) {
    for (const kind of new Set(decorKinds(t))) {
      for (const seed of [1, 102, 203, 777, 4242]) {
        const { canvas, ceiling } = paintDecor(t, kind, seed);
        const { width: w, height: h } = canvas;
        const d = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
        let edge = 0;
        if (!ceiling) for (let x = 0; x < w; x++) edge = Math.max(edge, d[x * 4 + 3]);
        for (let y = 0; y < h - 2; y++) edge = Math.max(edge, d[(y * w) * 4 + 3], d[(y * w + w - 1) * 4 + 3]);
        out.push({ theme: t.id, kind, seed, edge: edge / 255 });
      }
    }
  }
  return out;
}
