import { World } from '../sim/world';
import { DT, PLAYER } from '../sim/constants';
import { LEVEL_COUNT, allLevels, getLevel } from '../sim/levels';
import { slicerPhase } from '../sim/hazards';
import type { InputFrame, SimEvent } from '../sim/types';
import { NO_INPUT } from '../sim/types';
import { GameRenderer } from '../render/renderer';
import { AudioEngine, type MusicId, type Sfx } from '../audio/audio';
import { Input } from './input';
import { UI, type ScreenId } from './ui';
import { loadSave, writeSave, defaultSave, type SaveData } from './save';
import { maskToInput, decodeTape, type Tape } from '../../tests/bot/tape';
import attractTape from '../../tests/bot/tapes/level1.json';

type Mode = 'attract' | 'playing' | 'paused' | 'ending' | 'menu-over-level';

interface RunState {
  lives: number;
  score: number;
  cheat: boolean;
  startScore: number;
}

interface TapeRun {
  masks: number[];
  i: number;
  speed: number;
  resolve: (r: TapeResult) => void;
}

export interface TapeResult {
  level: number;
  complete: boolean;
  deaths: number;
  lives: number;
  score: number;
  frames: number;
  coins: number;
}

const THEME_MUSIC: Record<string, MusicId> = { meadow: 'meadow', ridge: 'ridge', grove: 'grove', peak: 'peak', factory: 'factory' };

/** The whole game: owns the loop, state machine, sim, renderer, audio, UI and save data. */
export class Game {
  readonly renderer: GameRenderer;
  readonly input: Input;
  readonly audio = new AudioEngine();
  readonly ui: UI;
  save: SaveData;
  world: World;
  levelId = 1;
  mode: Mode = 'attract';
  private run: RunState = { lives: PLAYER.startLives, score: 0, cheat: false, startScore: 0 };
  private acc = 0;
  private last = 0;
  private attractFrame = 0;
  private attractMasks: number[];
  private screenStack: ScreenId[] = [];
  private endTimer = -1;
  private gameOverTimer = -1;
  private tapeRun: TapeRun | null = null;
  private slicerOn: boolean[] = [];
  private errors: string[] = [];
  private stepCount = 0;
  private fpsAvg = 60;
  private touchSeen = false;
  /** freezes the simulation (used for screenshots); rendering continues */
  frozen = false;
  private lastDt = 1 / 60;
  private bossIntroShown = false;

  constructor(readonly canvas: HTMLCanvasElement, root: HTMLElement) {
    this.save = loadSave(LEVEL_COUNT);
    this.renderer = new GameRenderer(canvas);
    this.renderer.lowQuality = this.save.quality === 'low';
    this.input = new Input();
    this.attractMasks = decodeTape(attractTape as Tape);
    this.ui = new UI(
      root,
      {
        play: () => this.newRun(1),
        levels: () => this.openScreen('levels'),
        startLevel: (id) => this.newRun(id),
        settings: () => this.openScreen('settings'),
        help: () => this.openScreen('help'),
        back: () => this.back(),
        resume: () => this.resume(),
        restart: () => this.restartLevel(),
        quit: () => this.toTitle(),
        next: () => this.nextLevel(),
        retry: () => this.retry(),
        pause: () => this.pause(),
        setMusic: (v) => {
          this.save.music = v;
          this.audio.setMusicVolume(v);
          writeSave(this.save);
        },
        setSfx: (v) => {
          this.save.sfx = v;
          this.audio.setSfxVolume(v);
          writeSave(this.save);
        },
        setMuted: (m) => {
          this.save.muted = m;
          this.audio.setMuted(m);
          writeSave(this.save);
        },
        setQuality: (q) => {
          this.save.quality = q;
          this.renderer.lowQuality = q === 'low';
          this.onResize();
          writeSave(this.save);
        },
        resetProgress: () => {
          const keep = { music: this.save.music, sfx: this.save.sfx, muted: this.save.muted, quality: this.save.quality };
          this.save = { ...defaultSave(LEVEL_COUNT), ...keep };
          writeSave(this.save);
        },
        uiSound: (k) => this.sfx(k === 'move' ? 'uiMove' : k === 'select' ? 'uiSelect' : 'uiBack', { volume: k === 'move' ? 0.5 : 1 }),
      },
      allLevels(),
    );
    this.audio.setMusicVolume(this.save.music);
    this.audio.setSfxVolume(this.save.sfx);
    this.audio.setMuted(this.save.muted);
    this.input.bindTouch(this.ui.touchRoot);
    this.input.onAnyInput = () => this.audio.unlock();
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !this.touchSeen) {
        this.touchSeen = true;
        this.updateTouchVisibility();
      }
    });

    this.world = new World(getLevel(1));
    this.renderer.loadLevel(this.world);
    this.onResize();
    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.mode === 'playing') this.pause();
        this.audio.suspend();
      } else this.audio.resume();
    });
    window.addEventListener('error', (e) => this.errors.push(String(e.message)));

    this.toTitle(true);
    requestAnimationFrame((t) => this.frame(t));
  }

  // ------------------------------------------------------------------ flow

  private onResize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    // phones held upright get a "turn sideways" card; never keep playing underneath it
    const portraitPhone = window.innerHeight > window.innerWidth * 1.1 && matchMedia('(pointer: coarse)').matches;
    if (portraitPhone && this.mode === 'playing') this.pause();
  }

  private updateTouchVisibility(): void {
    const coarse = this.touchSeen || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
    this.ui.setTouchVisible(coarse && this.mode === 'playing' && this.ui.current === 'none');
  }

  private setMode(m: Mode): void {
    this.mode = m;
    const wide = window.innerWidth / Math.max(1, window.innerHeight) > 1.3;
    this.renderer.biasX = m === 'attract' && wide ? 0.2 : 0;
    this.updateTouchVisibility();
  }

  private openScreen(id: ScreenId): void {
    if (this.ui.current !== 'none') this.screenStack.push(this.ui.current);
    if (id === 'levels') this.ui.fillLevels(this.save);
    if (id === 'settings') this.ui.fillSettings(this.save);
    this.ui.show(id);
    this.updateTouchVisibility();
  }

  private back(): void {
    const prev = this.screenStack.pop();
    if (prev) {
      if (prev === 'title') this.ui.fillTitle(this.save);
      this.ui.show(prev);
    } else if (this.mode === 'paused') this.ui.show('pause');
    else this.toTitle();
  }

  toTitle(instant = false): void {
    const go = () => {
      this.screenStack = [];
      this.tapeRun = null;
      this.input.override = null;
      this.levelId = 1;
      this.world = new World(getLevel(1));
      this.renderer.loadLevel(this.world);
      this.attractFrame = 0;
      this.setMode('attract');
      this.ui.showHud(false);
      this.ui.fillTitle(this.save);
      this.ui.show('title');
      this.updateTouchVisibility();
      this.music('title');
      this.ui.fadeIn();
    };
    if (instant) go();
    else void this.ui.fadeOut().then(go);
  }

  private newRun(id: number): void {
    this.run = { lives: PLAYER.startLives, score: 0, cheat: false, startScore: 0 };
    this.startLevel(id);
  }

  startLevel(id: number, opts: { instant?: boolean } = {}): void {
    const go = () => {
      this.levelId = id;
      this.run.startScore = this.run.score;
      this.world = new World(getLevel(id), { lives: this.run.lives, score: this.run.score, cheat: this.run.cheat });
      this.renderer.loadLevel(this.world);
      this.acc = 0;
      this.endTimer = -1;
      this.gameOverTimer = -1;
      this.slicerOn = this.world.level.slicers.map(() => false);
      this.bossIntroShown = false;
      this.screenStack = [];
      this.ui.show('none');
      this.ui.setLevelName(this.world.level);
      this.ui.showHud(true);
      this.ui.showBanner(this.world.level);
      this.input.clearHeld();
      this.setMode('playing');
      this.music(THEME_MUSIC[this.world.level.theme]);
      this.ui.fadeIn();
    };
    if (opts.instant) go();
    else void this.ui.fadeOut().then(go);
  }

  private restartLevel(): void {
    this.run.score = this.run.startScore;
    this.run.lives = Math.max(this.run.lives, PLAYER.startLives);
    this.startLevel(this.levelId);
  }

  private retry(): void {
    this.run.lives = PLAYER.startLives;
    this.run.score = this.run.startScore;
    this.startLevel(this.levelId);
  }

  private nextLevel(): void {
    if (this.levelId >= LEVEL_COUNT) {
      this.showVictory();
      return;
    }
    this.startLevel(this.levelId + 1);
  }

  pause(): void {
    if (this.mode !== 'playing') return;
    this.setMode('paused');
    this.ui.show('pause');
    this.sfx('pause');
    this.audio.duckMusic(0.35, 0.2);
    this.updateTouchVisibility();
  }

  private resume(): void {
    if (this.mode !== 'paused') return;
    this.screenStack = [];
    this.ui.show('none');
    this.input.clearHeld();
    this.acc = 0;
    this.setMode('playing');
    this.audio.duckMusic(1, 0.2);
  }

  private music(id: MusicId | null): void {
    this.audio.music(id, 0.8);
  }

  private sfx(s: Sfx, opts?: Parameters<AudioEngine['play']>[1]): void {
    this.audio.play(s, opts);
  }

  // ------------------------------------------------------------------ end of level

  private finishLevel(): void {
    const s = this.world.s;
    const lvl = this.world.level;
    const rec = this.save.levels[lvl.id - 1];
    rec.done = true;
    rec.best = Math.max(rec.best, s.score - this.run.startScore);
    rec.coins = Math.max(rec.coins, s.coins);
    const secs = Math.floor(s.levelTime);
    rec.time = rec.time ? Math.min(rec.time, secs) : secs;
    this.run.score = s.score;
    this.run.lives = s.lives;
    this.run.cheat = s.cheat;
    this.save.highScore = Math.max(this.save.highScore, s.score);
    writeSave(this.save);
    const last = lvl.id >= LEVEL_COUNT;
    const coinsTaken = s.coinsTaken.filter(Boolean).length;
    this.ui.fillStats(
      'complete',
      [
        ['Score', (s.score - this.run.startScore).toLocaleString()],
        ['Coins', `${coinsTaken} / ${lvl.coins.length}`],
        ['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
        ['Time bonus', `+${s.timeBonus.toLocaleString()}`],
        ['Fruit bopped', String(s.stomps)],
        ['Total', s.score.toLocaleString()],
      ],
      last,
    );
    this.setMode('menu-over-level');
    this.ui.show('complete');
  }

  private showVictory(): void {
    this.ui.fillStats('victory', [
      ['Final score', this.run.score.toLocaleString()],
      ['Best ever', this.save.highScore.toLocaleString()],
    ]);
    this.setMode('menu-over-level');
    this.ui.showHud(false);
    this.ui.show('victory');
    this.music('victory');
  }

  private showGameOver(): void {
    const s = this.world.s;
    this.ui.fillStats('gameover', [
      ['Score', s.score.toLocaleString()],
      ['Level', `${this.world.level.id}. ${this.world.level.name}`],
    ]);
    this.save.highScore = Math.max(this.save.highScore, s.score);
    writeSave(this.save);
    this.setMode('menu-over-level');
    this.ui.show('gameover');
    this.music(null);
  }

  // ------------------------------------------------------------------ events -> audio

  private handleEvents(events: SimEvent[]): void {
    if (!events.length) return;
    this.renderer.onEvents(events, this.world);
    if (this.mode === 'attract') return;
    const camX = this.renderer.cam.x;
    const half = this.renderer.viewW / 2;
    const pan = (x: number) => Math.max(-0.8, Math.min(0.8, (x - camX) / half));
    for (const e of events) {
      switch (e.t) {
        case 'jump':
          this.sfx('jump');
          break;
        case 'doubleJump':
          this.sfx('doubleJump');
          break;
        case 'land':
          if (e.impact > 250) this.sfx('land', { volume: Math.min(1, e.impact / 1200) });
          break;
        case 'step':
          this.sfx('step', { volume: 0.5 });
          break;
        case 'stomp':
          this.sfx('stomp', { combo: e.combo, pan: pan(e.x) });
          if (e.combo >= 2) this.sfx('combo', { combo: e.combo });
          break;
        case 'coin':
          this.sfx('coin', { pan: pan(e.x) });
          break;
        case 'oneUp':
          this.sfx('oneUp');
          break;
        case 'heart':
          this.sfx('heart');
          break;
        case 'death':
          this.sfx('death');
          this.audio.duckMusic(0.3, 0.1);
          break;
        case 'respawn':
          this.sfx('respawn');
          this.audio.duckMusic(1, 0.6);
          break;
        case 'gameOver':
          this.sfx('gameOver');
          this.gameOverTimer = 1.4;
          break;
        case 'bossWake':
          this.sfx('bossWake');
          if (!this.bossIntroShown) {
            this.bossIntroShown = true;
            this.ui.bossIntro(Array.from(new Set(this.world.s.bosses.map((b) => b.kind))));
            this.renderer.punch(1.07, 1.1);
          }
          break;
        case 'arenaEnter':
          this.music('boss');
          break;
        case 'bossHit':
          this.sfx('bossHit', { pan: pan(e.x) });
          break;
        case 'bossDefeat':
          this.sfx('bossDefeat', { pan: pan(e.x) });
          break;
        case 'bossLand':
          if (e.heavy) this.sfx('bossLand', { pan: pan(e.x) });
          break;
        case 'bossAttack':
          this.sfx('bossAttack');
          break;
        case 'shockwave':
          this.sfx('shockwave', { pan: pan(e.x) });
          break;
        case 'explode':
          this.sfx('explode', { pan: pan(e.x), volume: Math.min(1, 0.5 + e.r / 100) });
          break;
        case 'missile':
          this.sfx('missile', { pan: pan(e.x) });
          break;
        case 'throw':
          this.sfx('throw', { pan: pan(e.x) });
          break;
        case 'gate':
          this.sfx('gate');
          break;
        case 'arenaClear':
          this.music(THEME_MUSIC[this.world.level.theme]);
          break;
        case 'slip':
          this.sfx('slip');
          break;
        case 'crumble':
          this.sfx('crumble');
          break;
        case 'barrelSpawn':
          if (Math.abs(pan(e.x)) < 0.8) this.sfx('barrelSpawn', { pan: pan(e.x), volume: 0.6 });
          break;
        case 'levelComplete':
          this.sfx('levelComplete');
          this.music(null);
          this.endTimer = 3.2;
          break;
        case 'cheat':
          this.sfx('cheat');
          break;
      }
    }
  }

  /** Saw blades whirring up near the camera. */
  private sawSounds(): void {
    const s = this.world.s;
    const camX = this.renderer.cam.x;
    this.world.level.slicers.forEach((sl, i) => {
      const on = slicerPhase(sl, s.time).phase === 'on';
      if (on && !this.slicerOn[i] && Math.abs(sl.x - camX) < this.renderer.viewW * 0.6) {
        this.sfx('saw', { pan: Math.max(-0.8, Math.min(0.8, (sl.x - camX) / (this.renderer.viewW / 2))), volume: 0.7 });
      }
      this.slicerOn[i] = on;
    });
  }

  // ------------------------------------------------------------------ main loop

  private stepWorld(input: InputFrame): void {
    this.renderer.interp.capture(this.world);
    this.world.step(input);
    this.stepCount++;
    this.handleEvents(this.world.events);
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.lastDt = dt;
    if (dt > 0) this.fpsAvg += (1 / dt - this.fpsAvg) * 0.05;

    if (this.mode !== 'playing') this.input.pollPad();
    this.handleActions();

    if (this.tapeRun) {
      this.runTapeFrame();
    } else if (this.frozen) {
      this.renderer.interp.alpha = 1;
    } else if (this.mode === 'playing' || this.mode === 'attract' || this.mode === 'menu-over-level') {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= DT && steps < 6) {
        let input: InputFrame = NO_INPUT;
        if (this.mode === 'playing') input = this.input.frame();
        else if (this.mode === 'attract') input = this.attractInput();
        else if (this.mode === 'menu-over-level') input = NO_INPUT;
        this.stepWorld(input);
        this.acc -= DT;
        steps++;
      }
      if (steps === 6) this.acc = 0;
      this.renderer.interp.alpha = Math.max(0, Math.min(1, this.acc / DT));
      if (this.mode === 'playing') {
        if (this.input.typedSequence('999')) this.world.activateCheat();
        this.sawSounds();
      }
    }

    // end of level / game over timers
    if (this.mode === 'playing' && this.endTimer > 0) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finishLevel();
    }
    if (this.mode === 'playing' && this.gameOverTimer > 0) {
      this.gameOverTimer -= dt;
      if (this.gameOverTimer <= 0) this.showGameOver();
    }
    if (this.ui.current === 'victory' && Math.random() < dt * 2.2) {
      const c = this.renderer.cam;
      const colors = ['#ff5a7a', '#ffd23f', '#58c23a', '#4aa3ff', '#b28dff'];
      this.renderer.fx?.firework(c.x + (Math.random() - 0.5) * this.renderer.viewW * 0.8, c.y + Math.random() * 200, colors[Math.floor(Math.random() * colors.length)]);
    }

    this.renderer.render(this.world, dt, this.mode === 'paused');
    if (this.mode !== 'attract') this.ui.updateHud(this.world.s, dt);
  }

  private attractInput(): InputFrame {
    const m = this.attractMasks;
    if (this.attractFrame >= m.length || this.world.s.complete && this.world.s.completeTimer > 2.5) {
      // loop the demo
      this.world = new World(getLevel(1));
      this.renderer.loadLevel(this.world);
      this.attractFrame = 0;
    }
    return maskToInput(m[this.attractFrame++] ?? 0);
  }

  private handleActions(): void {
    for (const a of this.input.takeActions()) {
      if (a === 'mute') {
        this.save.muted = !this.save.muted;
        this.audio.setMuted(this.save.muted);
        writeSave(this.save);
        this.ui.toast(this.save.muted ? 'Sound off' : 'Sound on');
        continue;
      }
      if (this.mode === 'playing' && this.ui.current === 'none') {
        if (a === 'pause') this.pause();
        continue;
      }
      if (this.ui.current === 'none') continue;
      switch (a) {
        case 'up':
        case 'down':
        case 'left':
        case 'right':
          this.ui.navigate(a);
          break;
        case 'confirm':
          this.ui.activate();
          break;
        case 'pause':
          if (this.mode === 'paused' && this.ui.current === 'pause') this.resume();
          else if (this.ui.current !== 'title') this.back();
          break;
        case 'back':
          if (this.ui.current !== 'title') this.back();
          break;
      }
    }
  }

  // ------------------------------------------------------------------ test hook: deterministic tape replay

  runTape(tape: Tape, speed = 8, from = 0): Promise<TapeResult> {
    return new Promise((resolve) => {
      this.run = { lives: PLAYER.startLives, score: 0, cheat: false, startScore: 0 };
      this.startLevel(tape.level, { instant: true });
      this.frozen = false;
      const masks = decodeTape(tape);
      // fast-forward silently to the starting frame (used to film a specific moment)
      for (let i = 0; i < from && i < masks.length; i++) this.stepWorld(maskToInput(masks[i]));
      if (from > 0) {
        this.renderer.snapCamera();
        this.renderer.fx?.clear();
        this.ui.hideBanner();
      }
      this.tapeRun = { masks, i: Math.min(from, masks.length), speed, resolve };
    });
  }

  private runTapeFrame(): void {
    const t = this.tapeRun!;
    if (t.speed <= 1) {
      // real time: same fixed-step accumulator as normal play, so motion is exactly what a player sees
      this.acc += Math.min(0.1, this.lastDt);
      let steps = 0;
      while (this.acc >= DT && steps < 6 && t.i < t.masks.length) {
        this.stepWorld(maskToInput(t.masks[t.i++]));
        this.acc -= DT;
        steps++;
      }
      this.renderer.interp.alpha = Math.max(0, Math.min(1, this.acc / DT));
    } else {
      for (let k = 0; k < t.speed && t.i < t.masks.length; k++) {
        this.stepWorld(maskToInput(t.masks[t.i++]));
      }
      this.renderer.interp.alpha = 1;
    }
    if (t.i >= t.masks.length) {
      const s = this.world.s;
      this.tapeRun = null;
      t.resolve({ level: this.levelId, complete: s.complete, deaths: s.deaths, lives: s.lives, score: s.score, frames: t.i, coins: s.coins });
    }
  }

  /** Jump to a given frame of a tape instantly, then freeze there (visual checks). */
  seek(tape: Tape, frame: number): void {
    this.run = { lives: PLAYER.startLives, score: 0, cheat: false, startScore: 0 };
    this.startLevel(tape.level, { instant: true });
    const masks = decodeTape(tape);
    for (let i = 0; i < frame && i < masks.length; i++) this.stepWorld(maskToInput(masks[i]));
    this.renderer.snapCamera();
    this.renderer.fx?.clear();
    this.renderer.level?.settle(this.world);
    this.ui.hideBanner();
    this.frozen = true;
  }

  debugState(): Record<string, unknown> {
    const s = this.world.s;
    return {
      mode: this.mode,
      screen: this.ui.current,
      level: this.levelId,
      frame: s.frame,
      player: { x: s.player.x, y: s.player.y, mode: s.player.mode, grounded: s.player.grounded },
      lives: s.lives,
      score: s.score,
      coins: s.coins,
      complete: s.complete,
      gameOver: s.gameOver,
      deaths: s.deaths,
      errors: this.errors.slice(),
      steps: this.stepCount,
      fps: Math.round(this.fpsAvg),
      render: this.renderer.stats(),
      audio: { muted: this.audio.muted, ...this.audio.debugInfo(), level: this.audio.outputLevel() },
    };
  }
}
