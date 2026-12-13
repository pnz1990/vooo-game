import { describe, expect, test } from 'vitest';
import { eventSound } from '../../src/game/event-sounds';
import type { SimEvent } from '../../src/sim/types';

describe('event sounds', () => {
  const run = (e: SimEvent) => {
    const played: [string, unknown][] = [];
    const handled = eventSound(e, (s, o) => played.push([s, o]), (x) => x / 1000);
    return { handled, played };
  };
  test('a sound-only event plays its effect, placed in stereo where it happened', () => {
    expect(run({ t: 'jump' } as SimEvent)).toEqual({ handled: true, played: [['jump', undefined]] });
    const stomp = run({ t: 'stomp', x: 500, y: 0, combo: 3, score: 100, kind: 'strawberry' } as unknown as SimEvent);
    expect(stomp.played.map((p) => p[0])).toEqual(['stomp', 'combo']);
    expect((stomp.played[0][1] as { pan: number }).pan).toBe(0.5);
    // a soft landing makes no sound, a hard one does
    expect(run({ t: 'land', impact: 100 } as unknown as SimEvent).played).toEqual([]);
    expect(run({ t: 'land', impact: 900 } as unknown as SimEvent).played.length).toBe(1);
  });
  test('events that also change the game (music, the save, toasts) are left to the game', () => {
    for (const t of ['bossHit', 'arenaEnter', 'itemGet', 'heartContainer', 'checkpoint', 'levelComplete']) {
      expect(run({ t } as SimEvent).handled, t).toBe(false);
    }
  });
});
