// Polyline helpers for terrain rendering.

/** Cut a polyline into runs inside and outside the given x spans: [run, inside][]. */
export function splitRuns(pts: [number, number][], spans: [number, number][]): [[number, number][], boolean][] {
  // at a vertical step the height depends on the side: a run ending there takes the near (left)
  // value, one starting there the far (right) value
  const yAt = (x: number, right: boolean): number => {
    let y = pts[pts.length - 1][1];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1 && x1 > x0) {
        y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
        if (!right) return y;
      }
    }
    return y;
  };
  const a = pts[0][0];
  const b = pts[pts.length - 1][0];
  const cuts = [a, b];
  for (const [s0, s1] of spans) for (const x of [s0, s1]) if (x > a && x < b) cuts.push(x);
  cuts.sort((p, q) => p - q);
  const out: [[number, number][], boolean][] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const [c0, c1] = [cuts[k], cuts[k + 1]];
    if (c1 - c0 < 1) continue;
    const run: [number, number][] = [[c0, yAt(c0, true)], ...pts.filter(([x]) => x > c0 && x < c1), [c1, yAt(c1, false)]];
    const mid = (c0 + c1) / 2;
    out.push([run, spans.some(([s0, s1]) => mid > s0 && mid < s1)]);
  }
  return out;
}
