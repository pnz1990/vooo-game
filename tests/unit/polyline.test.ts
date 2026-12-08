import { expect, test } from 'vitest';
import { splitRuns } from '../../src/render/polyline';

test('splitRuns cuts a polyline at span edges and marks the runs inside', () => {
  const pts: [number, number][] = [
    [0, 0],
    [100, 50],
    [200, 50],
  ];
  const runs = splitRuns(pts, [[50, 150]]);
  expect(runs.map(([, inside]) => inside)).toEqual([false, true, false]);
  expect(runs[0][0]).toEqual([
    [0, 0],
    [50, 25],
  ]);
  expect(runs[1][0]).toEqual([
    [50, 25],
    [100, 50],
    [150, 50],
  ]);
  expect(runs[2][0]).toEqual([
    [150, 50],
    [200, 50],
  ]);
});

test('a span ending at a vertical step keeps each side on its own height', () => {
  const pts: [number, number][] = [
    [0, -40],
    [100, -40],
    [100, 330],
    [200, 300],
  ];
  const [a, b] = splitRuns(pts, [[0, 100]]);
  expect(a[1]).toBe(true);
  expect(a[0][a[0].length - 1]).toEqual([100, -40]);
  expect(b[1]).toBe(false);
  expect(b[0][0]).toEqual([100, 330]);
});

test('no spans leaves the polyline whole', () => {
  const pts: [number, number][] = [
    [0, 0],
    [10, 5],
    [20, 0],
  ];
  expect(splitRuns(pts, [])).toEqual([[pts, false]]);
});
