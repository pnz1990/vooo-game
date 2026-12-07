import { LevelBuilder } from '../../src/sim/levels/builder';
import { World } from '../../src/sim/world';
import type { InputFrame, LevelDef } from '../../src/sim/types';

export function flatLevel(extra?: (b: LevelBuilder) => void, length = 4000): LevelDef {
  const b = new LevelBuilder({ id: 0, name: 'Test', subtitle: '', theme: 'meadow', length, enemySpeed: 70, seed: 1 });
  b.ground(0, length);
  b.spawn(100);
  extra?.(b);
  return b.build();
}

export function input(p: Partial<InputFrame> = {}): InputFrame {
  return { left: false, right: false, jump: false, down: false, ...p };
}

export function run(w: World, frames: number, inp: InputFrame | ((f: number) => InputFrame)) {
  for (let i = 0; i < frames; i++) w.step(typeof inp === 'function' ? inp(i) : inp);
}
