import { describe, expect, test } from 'vitest';
import { getLevel } from '../../src/sim/levels';
import { World } from '../../src/sim/world';
import { EMBER, NOTE, PEARL, STONE } from '../../src/sim/temple';
import { flatLevel, input, run } from '../helpers/flat';
import { PHYS } from '../../src/sim/constants';

const right = input({ right: true });
const left = input({ left: true });

/** Hold a direction for a while, gathering every event. */
function hold(w: World, frames: number, inp = right) {
  const ev: string[] = [];
  for (let i = 0; i < frames; i++) {
    w.step(inp);
    for (const e of w.events) ev.push(e.t);
  }
  return ev;
}

describe('burn the webs (Berry Island, the Hollow Hill cave)', () => {
  function atCaveMouth(lit: boolean) {
    const level = getLevel(1);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const br = level.braziers![0];
    // stand beside the brazier (on it, if lit), facing the cave
    p.x = lit ? br.x - p.w / 2 : level.webs![0].x - p.w - 30;
    p.y = br.y + 2;
    run(w, 4, input());
    return { level, w, p };
  }

  test('without an ember the webs stop Vooo at the cave mouth', () => {
    const { level, w, p } = atCaveMouth(false);
    expect(w.s.ember).toBe(0);
    const ev = hold(w, 120);
    expect(ev).not.toContain('webBurn');
    expect(p.x + p.w).toBeLessThanOrEqual(level.webs![0].x + 1);
  });

  test('an ember from the brazier burns through both webs into the cave', () => {
    const { level, w, p } = atCaveMouth(true);
    expect(w.s.ember).toBeGreaterThan(EMBER.time - 0.5);
    const ev = hold(w, 60 * 9);
    expect(ev.filter((t) => t === 'webBurn').length).toBe(2);
    expect(w.s.websBurnt.every((t) => t >= 0)).toBe(true);
    expect(p.x).toBeGreaterThan(level.webs![1].x + 100);
  });

  test('an ember burns out after a while, and water puts it out at once', () => {
    const w = new World(flatLevel((b) => b.brazier(400, 0)));
    const p = w.s.player;
    p.x = 400 - p.w / 2;
    w.step(input());
    expect(w.s.ember).toBeGreaterThan(0);
    p.x = 1500;
    const ev = hold(w, Math.ceil(EMBER.time * 60) + 5, input());
    expect(ev).toContain('emberOut');
    expect(w.s.ember).toBe(0);
  });
});

describe('heavy stones on heavy plates (Strawblaze Volcano, the cinder cellar)', () => {
  function inCellar() {
    const level = getLevel(2);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const st = level.stones![0];
    const plate = level.switches.find((s) => s.heavy)!;
    p.x = st.x - p.w - 4;
    p.y = st.y + 2;
    run(w, 4, input());
    return { level, w, p, st, plate, pi: level.switches.indexOf(plate) };
  }

  test('Vooo is too light to press the plate himself', () => {
    const { w, p, plate, pi } = inCellar();
    p.x = plate.x - p.w / 2;
    p.y = plate.y + 40;
    p.vy = -100;
    p.grounded = false;
    const ev = hold(w, 40, input());
    expect(ev).toContain('tooLight');
    expect(w.s.switchesOn[pi]).toBe(false);
  });

  test('pushed along its groove onto the plate, the stone presses it for good and breaks a seal', () => {
    const { w, plate, pi } = inCellar();
    const ev = hold(w, 60 * 6);
    expect(ev).toContain('stonePush');
    expect(w.s.switchesOn[pi]).toBe(true);
    expect(ev).toContain('switch');
    expect(ev).toContain('seal');
    const st = w.s.stones[0];
    expect(Math.abs(st.x + STONE.size / 2 - plate.x)).toBeLessThan(28);
  });

  test('the groove stops it: it goes no further than its ends either way', () => {
    const { w, p, st } = inCellar();
    hold(w, 60 * 8);
    expect(w.s.stones[0].x).toBe(st.x1);
    // round to the far side and push it back west, all the way
    p.x = w.s.stones[0].x + STONE.size + 4;
    p.y = st.y + 2;
    hold(w, 60 * 8, left);
    expect(w.s.stones[0].x).toBe(st.x0);
  });

  test('a stone that falls into a pit comes back home', () => {
    const level = flatLevel((b) => {
      b.stone(500, 0, 0, 2000);
    });
    // knock a hole in the ground under its path
    level.colliders = level.colliders.flatMap((c) =>
      c.kind === 'ground' ? [{ ...c, w: 700 }, { ...c, x: 900, w: c.w - 900 }] : [c],
    );
    const w = new World(level);
    const p = w.s.player;
    p.x = 500 - p.w - 2;
    p.y = 2;
    run(w, 2, input());
    const ev = hold(w, 60 * 6);
    expect(ev).toContain('stoneHome');
    expect(w.s.stones[0].x).toBe(500);
    expect(w.s.stones[0].y).toBe(0);
  });
});

describe('the freight crate (Banana Factory, the Basement fuse)', () => {
  test('Vooo alone cannot press the fuse socket; pushed along its rails, the crate presses it and breaks the Boiler Door seal', () => {
    const level = getLevel(4);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const st = level.stones![0];
    const plate = level.switches.find((s) => s.heavy)!;
    const pi = level.switches.indexOf(plate);
    // jumping on the socket does nothing
    p.x = plate.x - p.w / 2;
    p.y = plate.y + 40;
    p.vy = -100;
    p.grounded = false;
    expect(hold(w, 40, input())).toContain('tooLight');
    expect(w.s.switchesOn[pi]).toBe(false);
    // behind the crate, pushing right: it rides its rails onto the socket
    p.x = st.x - p.w - 4;
    p.y = st.y + 2;
    p.vx = 0;
    const ev = hold(w, 60 * 10);
    expect(ev).toContain('stonePush');
    expect(w.s.switchesOn[pi]).toBe(true);
    expect(ev).toContain('seal');
    expect(Math.abs(w.s.stones[0].x + STONE.size / 2 - plate.x)).toBeLessThan(STONE.size / 2);
  });
});

describe('eye switches: a pebble wakes the eye, and its gate stands open only while it watches', () => {
  const fire = input({ fire: true });
  function eyeRoom(eyes: { x: number; y: number }[], time = 3) {
    const level = flatLevel((b) => {
      const g = b.gate(1400, 0, 60, 400);
      for (const e of eyes) b.eye(e.x, e.y, g, time);
    }, 3000);
    const w = new World(level, { abilities: { slingshot: true } });
    const p = w.s.player;
    p.x = 400;
    p.y = 0;
    p.facing = 1;
    run(w, 4, input());
    return { level, w, p };
  }
  /** tap Action once (a fresh press) and let the pebble fly */
  function shoot(w: World) {
    const ev: string[] = [];
    for (let i = 0; i < 40; i++) {
      w.step(i < 2 ? fire : input());
      for (const e of w.events) ev.push(e.t);
    }
    return ev;
  }

  test('the gate stops Vooo while the eye sleeps', () => {
    const { w, p } = eyeRoom([{ x: 800, y: 160 }]);
    hold(w, 200);
    expect(p.x + p.w).toBeLessThanOrEqual(1401);
  });

  test('a pebble wakes the eye, the gate sinks, and after its time it rises again', () => {
    const { w } = eyeRoom([{ x: 800, y: 160 }], 3);
    const ev = shoot(w);
    expect(ev).toContain('eyeOpen');
    expect(ev).toContain('gateOpen');
    expect(w.s.stoneGatesT[0]).toBeGreaterThanOrEqual(0);
    const later = hold(w, 60 * 3, input());
    expect(later).toContain('eyeShut');
    expect(later).toContain('gateShut');
    expect(w.s.stoneGatesT[0]).toBe(-1);
  });

  test('woken, the eye gives time enough to run through the gate', () => {
    const { w, p } = eyeRoom([{ x: 800, y: 160 }], 4);
    shoot(w);
    hold(w, 60 * 4);
    expect(p.x).toBeGreaterThan(1460);
  });

  test('a gate never rises onto Vooo: standing in the doorway, it waits for him', () => {
    const { level, w, p } = eyeRoom([{ x: 800, y: 160 }], 1);
    shoot(w);
    const g = level.stoneGates[0];
    p.x = g.x + 5;
    p.y = 0;
    p.vx = 0;
    run(w, 90, input());
    expect(w.s.eyes[0]).toBe(0);
    expect(w.s.stoneGatesT[0]).toBeGreaterThanOrEqual(0);
    // he steps out: now it shuts
    hold(w, 40);
    expect(p.x).toBeGreaterThan(g.x + g.w);
    expect(w.s.stoneGatesT[0]).toBe(-1);
  });

  test('two eyes on one gate: it opens only while both are awake', () => {
    const { w } = eyeRoom(
      [
        { x: 700, y: 160 },
        { x: 900, y: 200 },
      ],
      3,
    );
    const first = shoot(w);
    expect(first).toContain('eyeOpen');
    expect(first).not.toContain('gateOpen');
    // auto-aim goes on to the eye still asleep
    const second = shoot(w);
    expect(second).toContain('eyeOpen');
    expect(second).toContain('gateOpen');
    expect(w.s.eyes.every((t) => t > 0)).toBe(true);
  });

  test('every eye in the game can be woken and its gate run through in time, from where it can be shot', () => {
    for (let id = 1; id <= 10; id++) {
      const level = getLevel(id);
      for (const e of level.eyes ?? []) {
        const g = level.stoneGates[e.gate];
        // the run: from a shot a little before the eye to the far side of the gate, at full speed,
        // plus a moment per extra eye to shoot. It must fit with a little to spare, but not with
        // much more (playtest Dec 2026: a gate that stayed open far too long was no challenge)
        const extra = (level.eyes!.filter((x) => x.gate === e.gate).length - 1) * 0.6;
        const dist = g.x + g.w - (e.x - 300);
        const need = dist / PHYS.runMax + extra;
        expect(need, `level ${id} eye at ${Math.round(e.x)}: time to run`).toBeLessThan(e.time * 0.85);
        // (the gate's farthest eye sets how long they all stay open)
        const farthest = Math.min(...level.eyes!.filter((x) => x.gate === e.gate).map((x) => x.x)) === e.x;
        if (farthest) expect(e.time, `level ${id} eye at ${Math.round(e.x)}: too long open`).toBeLessThanOrEqual(need + 1.5);
      }
    }
  });
});

describe('cold torches (Grape Jungle, the Sunken Temple)', () => {
  test('the three torches seal the Sanctum; each lights only with a carried flame, and all three open it', () => {
    const level = getLevel(5);
    expect(level.torches?.length).toBe(3);
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    const gate = level.torches![0].gates[0];
    level.torches!.forEach((t, i) => {
      // touching it without a flame does nothing
      w.s.ember = 0;
      p.x = t.x - p.w / 2;
      p.y = t.y + 2;
      p.vx = 0;
      run(w, 10, input());
      expect(w.s.torchesLit[i], `torch ${i} with no flame`).toBe(false);
      // with an ember it catches
      w.s.ember = EMBER.time;
      const ev = hold(w, 5, input());
      expect(ev).toContain('torchLit');
      expect(w.s.torchesLit[i]).toBe(true);
      expect(w.s.stoneGatesT[gate] >= 0).toBe(i === 2);
    });
  });

  test('every torch has a brazier near enough to carry a flame to it in time', () => {
    for (let id = 1; id <= 10; id++) {
      const level = getLevel(id);
      for (const t of level.torches ?? []) {
        const near = Math.min(...(level.braziers ?? []).map((b) => Math.hypot(b.x - t.x, b.y - t.y)));
        // at a run, with half the ember's time to spare for the climb
        expect(near / 275, `level ${id} torch at ${t.x}`).toBeLessThan(EMBER.time / 2);
      }
    }
  });
});

describe('silver notes (Cotton Candy Caverns, the Hall of Echoes)', () => {
  const take = (w: World, i: number) => {
    const d = w.level.notes![i];
    const p = w.s.player;
    p.x = d.x - p.w / 2;
    p.y = d.y - p.h / 2;
    p.vx = 0;
    p.vy = 0;
    p.invuln = 99;
    return hold(w, 2, input());
  };

  test('five notes are one song: the Throne Door opens with the fifth, not before', () => {
    const level = getLevel(6);
    expect(level.notes?.length).toBe(5);
    const w = new World(level);
    w.s.enemies.length = 0;
    const gate = level.notes![0].gates[0];
    // (the Glass Floor's plate, the door's other seal, already holds its crystal block)
    const plate = level.switches.findIndex((sw) => sw.heavy && sw.gates.includes(gate));
    expect(plate).toBeGreaterThanOrEqual(0);
    w.s.switchesOn[plate] = true;
    for (let i = 0; i < 5; i++) {
      const ev = take(w, i);
      expect(ev).toContain('noteTaken');
      expect(w.s.notesTaken[i]).toBe(true);
      expect(w.s.stoneGatesT[gate] >= 0, `after note ${i + 1}`).toBe(i === 4);
      run(w, 60 * 3, input()); // a few seconds between notes is fine
    }
    // a finished song stays finished
    run(w, 60 * (NOTE.gap + 2), input());
    expect(w.s.notesTaken.every(Boolean)).toBe(true);
    expect(w.s.stoneGatesT[gate] >= 0).toBe(true);
  });

  test('the whole song without the crystal block on its plate leaves the Throne Door shut', () => {
    const level = getLevel(6);
    const w = new World(level);
    w.s.enemies.length = 0;
    const gate = level.notes![0].gates[0];
    const ev: string[] = [];
    for (let i = 0; i < 5; i++) ev.push(...take(w, i));
    expect(w.s.notesTaken.every(Boolean)).toBe(true);
    expect(w.s.stoneGatesT[gate] >= 0).toBe(false);
    expect(ev).toContain('seal');
  });

  test('too slow to the next note: the song fades, every note comes back, and the door stays shut', () => {
    const w = new World(getLevel(6));
    w.s.enemies.length = 0;
    const gate = w.level.notes![0].gates[0];
    take(w, 0);
    take(w, 1);
    expect(w.s.noteTime).toBeGreaterThan(0);
    // dawdling back on the floor, away from every note
    w.s.player.x = w.level.notes![0].x - 400;
    w.s.player.y = 0;
    const ev = hold(w, Math.ceil(60 * NOTE.gap) + 5, input());
    expect(ev).toContain('notesFade');
    expect(w.s.notesTaken.some(Boolean)).toBe(false);
    expect(w.s.stoneGatesT[gate] >= 0).toBe(false);
  });

  test('a running Vooo can go from each note to the next well inside the time', () => {
    const notes = getLevel(6).notes!;
    for (let i = 1; i < notes.length; i++) {
      const d = Math.hypot(notes[i].x - notes[i - 1].x, notes[i].y - notes[i - 1].y);
      // at a run, with half the time to spare for jumps and enemies
      expect(d / 275, `note ${i} to ${i + 1}`).toBeLessThan(NOTE.gap / 2);
    }
  });
});

describe('iron anchors (Bubble Bottom Bay, the Abyss)', () => {
  /** a flooded flat level: a rack at 600, a stiff plate at 1400 sealing a gate at 1800 */
  function bay() {
    let gate = -1;
    const level = flatLevel((b) => {
      b.water(800);
      gate = b.gate(1800, 0, 60, 900);
      b.heavySeal(1400, 0, gate);
      b.anchor(600, 0);
    }, 3000);
    const w = new World(level);
    return { w, gate };
  }
  const swimUp = (w: World, frames: number) => {
    // stroke as fast as strokes come
    for (let f = 0; f < frames; f++) w.step(input({ jump: f % 10 < 5 }));
  };

  test('Vooo alone does not press the stiff plate; carrying the anchor there sets it down and opens the gate', () => {
    const { w, gate } = bay();
    const p = w.s.player;
    p.x = 1400 - p.w / 2;
    p.y = 0;
    run(w, 30, input());
    expect(w.s.stoneGatesT[gate] >= 0).toBe(false);
    // fetch the anchor
    p.x = 600 - p.w / 2;
    const ev = hold(w, 5, input());
    expect(ev).toContain('anchorTake');
    expect(w.s.anchors[0].held).toBe(true);
    // walk it to the plate
    let guard = 0;
    while (!w.s.anchors[0].placed && guard++ < 60 * 10) w.step(right);
    expect(w.s.anchors[0].placed).toBe(true);
    expect(w.s.stoneGatesT[gate] >= 0).toBe(true);
    // set down for good: walking off does not take it along
    run(w, 60, right);
    expect(w.s.anchors[0].held).toBe(false);
    expect(Math.abs(w.s.anchors[0].x - 1400)).toBeLessThan(1);
  });

  test('under water the anchor sinks Vooo: he cannot swim up with it as he can without', () => {
    const rise = (carry: boolean) => {
      const { w } = bay();
      const p = w.s.player;
      p.x = 1000;
      p.y = 0;
      w.s.anchors[0].held = carry;
      run(w, 20, input());
      swimUp(w, 90);
      return p.y;
    };
    const free = rise(false);
    const weighed = rise(true);
    expect(free).toBeGreaterThan(400);
    expect(weighed).toBeLessThan(free / 2);
  });

  test('lost with Vooo, the anchor is back on its rack', () => {
    const { w } = bay();
    const p = w.s.player;
    w.s.anchors[0].held = true;
    p.mode = 'dead';
    const ev = hold(w, 2, input());
    expect(ev).toContain('anchorLost');
    expect(w.s.anchors[0].held).toBe(false);
    expect(w.s.anchors[0].x).toBe(600);
  });

  test('the Deep Seal: with the anchor Vooo cannot climb back onto the lighthouse rock until the vent wakes', () => {
    const level = getLevel(8);
    const plate = level.switches.find((sw) => sw.heavy)!;
    // the dormant vent beside the rock, and the valve seal that wakes it
    const vent = level.updrafts.filter((u) => u.needs !== undefined).sort((a, b) => Math.abs(a.x - plate.x) - Math.abs(b.x - plate.x))[0];
    const valve = level.switches.find((sw) => sw.gates.includes(vent.needs!))!;
    expect(Math.abs(valve.x - vent.x)).toBeLessThan(400);
    const rack = level.anchors![0];
    expect(plate.y).toBeGreaterThan(rack.y + 400); // the plate is high up, the anchor down below
    const tryClimb = (wake: boolean) => {
      const w = new World(level);
      w.s.enemies.length = 0;
      const p = w.s.player;
      if (wake) w.s.stoneGatesT[vent.needs!] = 1;
      p.x = rack.x - p.w / 2;
      p.y = rack.y;
      hold(w, 3, input());
      expect(w.s.anchors[0].held).toBe(true);
      // into the vent's column (or where it would be), striving up and left onto the rock
      p.x = vent.x + vent.w / 2 - p.w / 2;
      let over = false;
      for (let f = 0; f < 60 * 8 && !w.s.anchors[0].placed; f++) {
        p.invuln = 99;
        // up until clear of the rock's top, then over onto it
        if (p.y > plate.y + 80) over = true;
        w.step(input({ jump: !over && f % 10 < 5, left: over }));
      }
      return w;
    };
    const stuck = tryClimb(false);
    expect(stuck.s.player.y).toBeLessThan(plate.y - 300);
    expect(stuck.s.anchors[0].placed).toBe(false);
    // the vent carries him up onto the rock, and walking on, the anchor sets on the plate
    const lifted = tryClimb(true);
    expect(lifted.s.anchors[0].placed).toBe(true);
    expect(lifted.s.stoneGatesT[plate.gates[0]] >= 0).toBe(true);
  });

  test('the Sunken Gate of Bubble Bottom Bay cannot be leapt: out of the water and a jump more falls short', () => {
    const level = getLevel(8);
    const plate = level.switches.find((sw) => sw.heavy)!;
    const gate = level.stoneGates[plate.gates[0]];
    for (const start of [200, 700, 840]) {
      const w = new World(level);
      w.s.enemies.length = 0;
      const p = w.s.player;
      p.x = gate.x - 160;
      p.y = start;
      p.invuln = 99;
      for (let f = 0; f < 60 * 6; f++) {
        p.invuln = 99;
        w.step(input({ right: true, jump: f % 12 < 6 }));
      }
      expect(p.x + p.w, `from y ${start}`).toBeLessThanOrEqual(gate.x + 1);
    }
  });
});


describe('true sight (Challenger Deep, the Lightless Maze)', () => {
  test('the unseen rocks are solid whether seen or not, and the false wall is no wall at all', () => {
    const level = getLevel(9);
    const ghosts = level.colliders.filter((c) => c.ghost);
    expect(ghosts.length).toBe(4);
    expect(level.falseWalls?.length).toBe(1);
    // swimming straight along the floor runs into the first unseen rock
    const w = new World(level);
    w.s.enemies.length = 0;
    const p = w.s.player;
    p.x = ghosts[0].x - 200;
    p.y = ghosts[0].y + 10;
    p.invuln = 99;
    for (let f = 0; f < 120; f++) {
      p.invuln = 99;
      w.step(input({ right: true, down: true }));
    }
    expect(p.x + p.w).toBeLessThanOrEqual(ghosts[0].x + 1);
    // the false wall: straight through it
    const f = level.falseWalls![0];
    p.x = f.x - 150;
    p.y = f.y + 20;
    p.vy = 0;
    for (let k = 0; k < 120; k++) {
      p.invuln = 99;
      w.step(input({ right: true }));
    }
    expect(p.x).toBeGreaterThan(f.x + f.w);
  });

  test('touching the Truth Pearl lends sight for a while, then it fades', () => {
    const level = getLevel(9);
    const w = new World(level);
    w.s.enemies.length = 0;
    const d = level.pearls![0];
    const p = w.s.player;
    p.x = d.x - p.w / 2;
    p.y = d.y;
    const ev = hold(w, 3, input());
    expect(ev).toContain('sightOn');
    expect(w.s.sight).toBeGreaterThan(PEARL.time - 1);
    p.x = d.x + 600;
    const later = hold(w, Math.ceil(60 * PEARL.time) + 5, input());
    expect(later).toContain('sightOff');
    expect(w.s.sight).toBe(0);
  });

  test('the maze is threadable: each gap between the unseen rocks has room for Vooo', () => {
    const level = getLevel(9);
    const ghosts = level.colliders.filter((c) => c.ghost);
    for (const c of ghosts) {
      // the floor at 700 and the roof's underside at 1300 in the cave
      const gap = c.y <= 720 ? 1300 - (c.y + c.h) : c.y - 700;
      expect(gap, `rock at ${c.x}`).toBeGreaterThanOrEqual(160);
    }
  });
});

describe('sliding crystal blocks', () => {
  function hall() {
    let gate = -1;
    const level = flatLevel((b) => {
      gate = b.gate(2400, 0, 60, 300);
      b.heavySeal(1000, 0, gate);
      b.slideBlock(1600, 0, 1000 - 38, 2000);
    }, 3000);
    return { w: new World(level), gate };
  }

  test('one shove and it glides on by itself to the end of its groove', () => {
    const { w } = hall();
    const p = w.s.player;
    const st = w.s.stones[0];
    p.x = 1500;
    p.y = 0;
    hold(w, 40, right);
    expect(st.vx).toBeGreaterThan(0);
    // let go: it keeps going
    const ev = hold(w, 120, input());
    expect(ev).toContain('blockStop');
    expect(st.x).toBeCloseTo(2000, 0);
    expect(st.vx).toBe(0);
  });

  test('shoved back the other way it glides onto the stiff plate, drops in, and opens the gate', () => {
    const { w, gate } = hall();
    const p = w.s.player;
    const st = w.s.stones[0];
    // Vooo on the plate himself: too light
    p.x = 1000 - p.w / 2;
    p.y = 0;
    run(w, 20, input());
    expect(w.s.stoneGatesT[gate] >= 0).toBe(false);
    // from the far side, shove it left
    p.x = 1600 + STONE.size + 2;
    hold(w, 30, left);
    hold(w, 180, input());
    expect(Math.abs(st.x + STONE.size / 2 - 1000)).toBeLessThan(2);
    expect(st.vx).toBe(0);
    expect(w.s.stoneGatesT[gate] >= 0).toBe(true);
  });
});

