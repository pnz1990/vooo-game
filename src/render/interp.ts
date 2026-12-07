import type { World } from '../sim/world';

/**
 * Remembers where every moving thing was before the latest simulation step so the renderer
 * can draw smoothly between fixed 60 Hz steps on high refresh displays.
 */
export class Interp {
  alpha = 1;
  private prev = new Map<string, [number, number]>();

  capture(w: World): void {
    const s = w.s;
    this.put('p', s.player.x, s.player.y);
    for (const e of s.enemies) this.put('e' + e.id, e.x, e.y);
    for (const b of s.bosses) this.put('b' + b.id, b.x, b.y);
    for (const p of s.projectiles) this.put('r' + p.id, p.x, p.y);
    s.movers.forEach((m, i) => this.put('m' + i, m.x, m.y));
  }

  clear(): void {
    this.prev.clear();
  }

  private put(k: string, x: number, y: number): void {
    const v = this.prev.get(k);
    if (v) {
      v[0] = x;
      v[1] = y;
    } else this.prev.set(k, [x, y]);
  }

  /** Interpolated position. Large jumps (respawn, teleports) snap instead of smearing. */
  get(k: string, x: number, y: number): [number, number] {
    const p = this.prev.get(k);
    if (!p) return [x, y];
    const dx = x - p[0];
    const dy = y - p[1];
    if (dx * dx + dy * dy > 150 * 150) return [x, y];
    const a = this.alpha;
    return [p[0] + dx * a, p[1] + dy * a];
  }
}
