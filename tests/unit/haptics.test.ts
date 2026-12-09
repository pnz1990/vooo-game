import { afterEach, describe, expect, it, vi } from 'vitest';
import { Haptics, pulseFor } from '../../src/game/haptics';
import { defaultSave, loadSave } from '../../src/game/save';
import type { SimEvent } from '../../src/sim/types';

const hurt = { t: 'hurt', x: 0, y: 0, cause: 'enemy' } as unknown as SimEvent;
const stomp = (combo: number) => ({ t: 'stomp', x: 0, y: 0, kind: 'strawberry', combo, score: 100 }) as unknown as SimEvent;
const step = { t: 'step', x: 0, y: 0 } as unknown as SimEvent;

describe('haptics', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('maps felt moments to pulses and ignores the rest', () => {
    expect(pulseFor(hurt)?.ms).toBeGreaterThan(0);
    expect(pulseFor(step)).toBeNull();
    expect(pulseFor({ t: 'land', x: 0, y: 0, impact: 300 } as SimEvent)).toBeNull();
    expect(pulseFor({ t: 'land', x: 0, y: 0, impact: 1200 } as SimEvent)).not.toBeNull();
    // bigger combos are felt longer, but never as long as getting hurt
    expect(pulseFor(stomp(4))!.ms).toBeGreaterThan(pulseFor(stomp(1))!.ms);
    expect(pulseFor(stomp(9))!.ms).toBeLessThan(pulseFor(hurt)!.ms);
  });

  it('buzzes a touch phone once for the strongest event in a frame, and is rate limited', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate, getGamepads: () => [] });
    const h = new Haptics();
    h.touch = true;
    h.play([stomp(1), hurt, step], 1000);
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(pulseFor(hurt)!.ms);
    h.play([hurt], 1030);
    expect(vibrate).toHaveBeenCalledTimes(1);
    h.play([hurt], 1100);
    expect(vibrate).toHaveBeenCalledTimes(2);
  });

  it('stays silent when turned off, or on a keyboard', () => {
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { vibrate, getGamepads: () => [] });
    const h = new Haptics();
    h.touch = false;
    h.play([hurt], 1000);
    h.touch = true;
    h.enabled = false;
    h.play([hurt], 2000);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('rumbles a gamepad instead of the phone when one has an actuator', () => {
    const vibrate = vi.fn();
    const playEffect = vi.fn(() => Promise.resolve('complete'));
    vi.stubGlobal('navigator', { vibrate, getGamepads: () => [null, { vibrationActuator: { playEffect } }] });
    const h = new Haptics();
    h.touch = true;
    h.play([{ t: 'bossDefeat', x: 0, y: 0 } as unknown as SimEvent], 1000);
    expect(playEffect).toHaveBeenCalledWith('dual-rumble', expect.objectContaining({ duration: 400, strongMagnitude: 1 }));
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('the setting defaults on, persists off, and survives old saves without it', () => {
    expect(defaultSave(10).haptics).toBe(true);
    const off = { ...defaultSave(10), haptics: false };
    expect(loadSave(10, { getItem: () => JSON.stringify(off) }).haptics).toBe(false);
    const old: Record<string, unknown> = { ...defaultSave(10) };
    delete old.haptics;
    expect(loadSave(10, { getItem: () => JSON.stringify(old) }).haptics).toBe(true);
  });
});
