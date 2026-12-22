// HTML overlay: HUD, menus and touch controls. Plain DOM, no framework, no external assets.
import { paintHead } from '../render/art/hero';
import { paintGem, paintHeartPickup } from '../render/art/props';
import { HeartsHud } from './hearts-hud';
import { levelThumb, paintVictoryArt } from '../render/art/thumbs';
import { TitleStage } from './title-stage';
import type { LevelDef, WorldState } from '../sim/types';
import type { SaveData } from './save';
import { maxHearts, gameComplete, SEEN_3D } from './save';
import { WORLDS } from '../overworld/layout';
import type { NodeInfo } from '../overworld/overworld';
import { paintHourglass, paintHudHeart } from '../render/art/props';
import { paintMelodica } from '../render/art/music-art';
import { paintLogo } from '../render/art/logo';

export type ScreenId = 'title' | 'map' | 'settings' | 'help' | 'pause' | 'complete' | 'gameover' | 'victory' | 'ending' | 'none';

const ACTS = ['', 'Act I: Discovery', 'Act II: Transformation', 'Act III: The Unknown', 'Act IV: Remembrance'];

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

function iconCanvas(src: HTMLCanvasElement, size: number, cls = 'icon'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const r = Math.min(2, window.devicePixelRatio || 1);
  c.width = size * r;
  c.height = size * r;
  c.style.width = c.style.height = size + 'px';
  c.className = cls;
  const ctx = c.getContext('2d')!;
  const k = Math.min(c.width / src.width, c.height / src.height);
  ctx.drawImage(src, (c.width - src.width * k) / 2, (c.height - src.height * k) / 2, src.width * k, src.height * k);
  return c;
}

export const BOSS_NAMES: Record<string, string> = { strawberry: 'Jan the Giant Strawberry', cherry: 'Cherry King Pitt', banana: 'Bannamageddon' };

export interface UiHandlers {
  play(): void;
  startLevel(id: number): void;
  mapEnter(): void;
  mapStep(dir: 'up' | 'down' | 'left' | 'right'): void;
  mapBack(): void;
  settings(): void;
  help(): void;
  back(): void;
  resume(): void;
  restart(): void;
  quit(): void;
  next(): void;
  retry(): void;
  pause(): void;
  songBook(): void;
  /** the 3D version: opens Berry Island in 3D once the 2D adventure is finished, else says how to unlock it */
  play3d(): void;
  setMusic(v: number): void;
  setSfx(v: number): void;
  setMuted(m: boolean): void;
  setHaptics(on: boolean): void;
  setQuality(q: 'high' | 'low'): void;
  resetProgress(): void;
  uiSound(kind: 'move' | 'select' | 'back'): void;
}

export class UI {
  readonly root: HTMLElement;
  private hud: HTMLElement;
  readonly hearts = new HeartsHud();
  private coins: HTMLElement;
  private score: HTMLElement;
  private time: HTMLElement;
  private levelName: HTMLElement;
  private bossBar: HTMLElement;
  private bossFill: HTMLElement;
  private bossGhost: HTMLElement;
  private bossLabel: HTMLElement;
  private banner: HTMLElement;
  private memoryEl: HTMLElement;
  private screens = new Map<ScreenId, HTMLElement>();
  private touch: HTMLElement;
  private fade: HTMLElement;
  private toastEl: HTMLElement;
  current: ScreenId = 'none';
  private last = { coins: -1, score: -1, time: -1, boss: -1 };
  private scoreShown = 0;
  private bossTitle = 'Boss';

  constructor(
    root: HTMLElement,
    private on: UiHandlers,
    private levels: LevelDef[],
  ) {
    this.root = root;
    // ------------------------------------------------------------------ HUD
    this.hud = h('div', 'hud hidden');
    const left = h('div', 'hud-left');
    const coinBox = h('div', 'pill coins');
    coinBox.append(iconCanvas(paintGem(), 24));
    this.coins = h('span', 'num', '0');
    coinBox.append(this.coins);
    const leftCol = h('div', 'hud-col');
    leftCol.append(this.hearts.el, coinBox);
    left.append(leftCol);
    const mid = h('div', 'hud-mid');
    this.levelName = h('div', 'hud-level');
    this.score = h('div', 'hud-score', '0');
    const scoreRow = h('div', 'hud-score-row', '<span class="flourish l"></span>');
    scoreRow.append(this.score, h('span', 'flourish r'));
    mid.append(this.levelName, scoreRow);
    const right = h('div', 'hud-right');
    // (the clock reads with an hourglass beside it, as the gem count reads with its gem)
    const timeBox = h('div', 'pill time');
    timeBox.append(iconCanvas(paintHourglass(), 22, 'icon hourglass'));
    this.time = h('span', 'num', '0:00');
    timeBox.append(this.time);
    const pauseBtn = h('button', 'pause-btn', '<span></span><span></span>');
    pauseBtn.setAttribute('aria-label', 'Pause');
    pauseBtn.addEventListener('click', () => this.on.pause());
    right.append(timeBox, pauseBtn);
    this.hud.append(left, mid, right);

    this.bossBar = h('div', 'boss hidden');
    this.bossLabel = h('div', 'boss-name');
    const track = h('div', 'boss-track');
    this.bossFill = h('div', 'boss-fill');
    // (the damage trail: a pale segment left where the health was, draining after the hit)
    this.bossGhost = h('div', 'boss-ghost');
    track.append(this.bossGhost, this.bossFill);
    this.bossBar.append(this.bossLabel, track);

    this.banner = h('div', 'banner hidden');
    this.toastEl = h('div', 'toast hidden');
    this.memoryEl = h('div', 'memory-card hidden');

    // ------------------------------------------------------------------ touch controls
    this.touch = h('div', 'touch hidden');
    this.touch.innerHTML = `
      <div class="pad-left">
        <button data-key="left" aria-label="Left"><i class="arrow l"></i></button>
        <button data-key="right" aria-label="Right"><i class="arrow r"></i></button>
      </div>
      <div class="pad-right">
        <button data-key="down" class="small" aria-label="Down"><i class="arrow d"></i></button>
        <button data-key="fire" class="fire hidden" aria-label="Slingshot"><svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><path d="M16 30V17M16 17L8 5M16 17l8-12" fill="none" stroke="#7a4a22" stroke-width="4.5" stroke-linecap="round"/><path d="M8 6q8 9 16 0" fill="none" stroke="#2a1a2e" stroke-width="2"/><circle cx="16" cy="11" r="3.6" fill="#9aa0b4" stroke="#2a1a2e" stroke-width="1.5"/></svg></button>
        <button data-key="jump" class="big" aria-label="Jump"><i class="arrow u"></i></button>
      </div>`;

    const rotate = h('div', 'rotate', `<div class="phone"></div><div>Turn your device sideways to play</div>`);
    rotate.querySelector('.phone')!.append(iconCanvas(paintHead('happy'), 48));
    this.fade = h('div', 'fade');
    root.append(rotate);
    root.append(this.hud, this.bossBar, this.banner, this.toastEl, this.memoryEl, this.touch);
    this.buildScreens();
    root.append(this.fade);
  }

  get touchRoot(): HTMLElement {
    return this.touch;
  }

  setTouchVisible(v: boolean): void {
    this.touch.classList.toggle('hidden', !v);
  }

  /** The touch Action button only exists once Vooo owns the slingshot. */
  private fireShown: boolean | null = null;
  setFireButton(v: boolean): void {
    if (v === this.fireShown) return;
    this.fireShown = v;
    this.touch.querySelector('[data-key=fire]')!.classList.toggle('hidden', !v);
  }

  // ------------------------------------------------------------------ screens

  private btn(label: string, cls: string, fn: () => void): HTMLButtonElement {
    const b = h('button', 'btn ' + cls, label);
    b.addEventListener('click', () => {
      this.on.uiSound(cls.includes('ghost') ? 'back' : 'select');
      fn();
    });
    b.addEventListener('mouseenter', () => b.focus({ preventScroll: true }));
    b.addEventListener('focus', () => this.on.uiSound('move'));
    return b;
  }

  private screen(id: ScreenId, cls = ''): HTMLElement {
    const s = h('div', 'screen hidden ' + cls);
    s.dataset.screen = id;
    this.screens.set(id, s);
    this.root.append(s);
    return s;
  }

  private buildScreens(): void {
    // title
    const t = this.screen('title', 'title');
    t.innerHTML = `
      <div class="logo-wrap">
        <div class="logo" aria-label="VOOO"></div>
        <div class="tagline">The World That Forgot Its Song</div><div class="tagline-orn"></div>
      </div>`;
    const logo = t.querySelector('.logo')!;
    logo.append(logoCanvas(900));
    // behind the title: the overlook from the 3D Berry Island (graphics/, ?view=lake), Vooo on the
    // bluff seen from behind, the waterfall running and the lake moving, looping while it shows.
    // The old 2D painting only comes back where the 3D scene cannot run (no WebGL 2).
    this.vista = h('canvas', 'vista') as HTMLCanvasElement;
    this.vista.setAttribute('aria-hidden', 'true');
    this.vista.hidden = true;
    this.scene = document.createElement('iframe');
    this.scene.className = 'scene';
    this.scene.title = 'Vooo at the overlook on Berry Island';
    this.scene.setAttribute('aria-hidden', 'true');
    this.scene.tabIndex = -1;
    window.addEventListener('message', (e) => {
      if (e.source !== this.scene.contentWindow) return;
      const said = (e.data as { vooo?: string } | null)?.vooo;
      if (said === 'scene-ready') {
        this.scene.classList.add('live');
        this.holdScene(this.current !== 'title');
        this.revealTitle();
      } else if (said === 'scene-failed') this.fallBackToPainting();
    });
    this.scene.addEventListener('error', () => this.fallBackToPainting());
    // its page and code have arrived: only building and the first frame are left
    this.scene.addEventListener('load', () => window.__vooLoader?.stage(2));
    this.scene.src = new URL('graphics/?view=lake&embed', document.baseURI).href;
    // while the 3D scene starts up the page's loader (index.html: the melodica filling with colour)
    // covers everything; under it the title waits on a sunset gradient (no logo, no menu, never the
    // map behind), and the scene and the title fade in together once it has drawn. If it never
    // arrives, the title comes anyway, over the 2D painting.
    this.poster = h('div', 'poster');
    t.classList.add('overlook', 'waiting');
    window.setTimeout(() => {
      if (!this.scene.classList.contains('live')) this.fallBackToPainting();
    }, 25000);
    t.prepend(this.vista, this.poster, this.scene);
    window.addEventListener('resize', () => {
      clearTimeout(this.vistaTimer);
      this.vistaTimer = window.setTimeout(() => {
        if (this.current === 'title') this.titleStage?.resize();
        if (this.current === 'ending') this.endingStage?.resize();
      }, 200);
    });
    const tm = h('div', 'menu');
    const playBtn = this.btn('Start adventure', 'primary', () => this.on.play());
    playBtn.dataset.role = 'play';
    // the 3D version waits behind a padlock until the whole 2D adventure is finished
    const play3d = this.btn('', 'three-d', () => this.on.play3d());
    play3d.dataset.role = 'play3d';
    tm.append(
      playBtn,
      play3d,
      this.btn('How to play', '', () => this.on.help()),
      this.btn('Settings', '', () => this.on.settings()),
    );
    t.append(tm);
    const hi = h('div', 'hiscore');
    hi.dataset.role = 'hiscore';
    t.append(hi);
    const ver = h('div', 'version', `build ${__BUILD_HASH__}`);
    t.append(ver);

    // world map overlay: a status bar, the selected world's card and (on touch) walking arrows
    const m = this.screen('map', 'map-screen');
    m.innerHTML = `
      <div class="map-top">
        <div class="map-logo" aria-label="VOOO"></div>
        <div class="map-status"><div class="map-hearts"></div><div class="map-items"></div></div>
        <div class="map-tools"></div>
      </div>
      <div class="map-card">
        <div class="mc-thumb"></div>
        <div class="mc-body">
          <div class="mc-act"></div>
          <div class="mc-name"></div>
          <div class="mc-blurb"></div>
          <div class="mc-chips"></div>
        </div>
        <div class="mc-go"></div>
      </div>
      <div class="map-hint">◀ previous world · next world ▶ · Enter or Jump to play</div>`;
    const ml = m.querySelector('.map-logo')!;
    ml.append(logoCanvas(320));
    const tools = m.querySelector('.map-tools')!;
    const tool = (label: string, icon: string, fn: () => void) => {
      const b = this.btn(icon, 'tool', fn);
      b.setAttribute('aria-label', label);
      b.title = label;
      return b;
    };
    tools.append(
      tool('How to play', '?', () => this.on.help()),
      tool('Settings', '⚙', () => this.on.settings()),
      tool('Title screen', '⌂', () => this.on.mapBack()),
    );
    const go = m.querySelector('.mc-go')!;
    const prev = this.btn('◀', 'nav', () => this.on.mapStep('left'));
    prev.setAttribute('aria-label', 'Previous world');
    const enter = this.btn('Play', 'primary', () => this.on.mapEnter());
    enter.dataset.role = 'enter';
    const next = this.btn('▶', 'nav', () => this.on.mapStep('right'));
    next.setAttribute('aria-label', 'Next world');
    go.append(prev, enter, next);

    // settings
    // (a modal like the pause menu: the scene behind it dims and softens, so the panel reads clearly)
    const s = this.screen('settings', 'panel-screen dim');
    s.innerHTML = `
      <div class="panel">
        <h2>Settings</h2>
        <label class="row"><span>Music</span><input type="range" min="0" max="100" data-set="music"></label>
        <label class="row"><span>Sound effects</span><input type="range" min="0" max="100" data-set="sfx"></label>
        <div class="toggles">
          <label class="row"><span>Mute everything</span><input type="checkbox" data-set="muted"></label>
          <label class="row"><span>Vibration</span><input type="checkbox" data-set="haptics"></label>
          <label class="row"><span>Fancy graphics</span><input type="checkbox" data-set="quality"></label>
        </div>
        <div class="row keys">Keys: arrows or WASD move, Space jumps, P pauses, M mutes</div>
      </div>`;
    const sp = s.querySelector('.panel')!;
    const music = s.querySelector<HTMLInputElement>('[data-set=music]')!;
    const sfx = s.querySelector<HTMLInputElement>('[data-set=sfx]')!;
    const muted = s.querySelector<HTMLInputElement>('[data-set=muted]')!;
    const quality = s.querySelector<HTMLInputElement>('[data-set=quality]')!;
    const haptics = s.querySelector<HTMLInputElement>('[data-set=haptics]')!;
    music.addEventListener('input', () => this.on.setMusic(+music.value / 100));
    sfx.addEventListener('input', () => this.on.setSfx(+sfx.value / 100));
    sfx.addEventListener('change', () => this.on.uiSound('select'));
    muted.addEventListener('change', () => this.on.setMuted(muted.checked));
    haptics.addEventListener('change', () => this.on.setHaptics(haptics.checked));
    quality.addEventListener('change', () => this.on.setQuality(quality.checked ? 'high' : 'low'));
    const reset = this.btn('Reset progress', 'ghost danger', () => {
      if (reset.dataset.armed) {
        delete reset.dataset.armed;
        reset.textContent = 'Reset progress';
        this.on.resetProgress();
        this.toast('Progress reset');
      } else {
        reset.dataset.armed = '1';
        reset.textContent = 'Tap again to confirm';
      }
    });
    sp.append(
      reset,
      this.btn('Back', 'ghost', () => this.on.back()),
    );

    // help
    const hp = this.screen('help', 'panel-screen dim');
    hp.innerHTML = `
      <div class="panel">
        <h2>How to play</h2>
        <div class="help">
          <div><b>Move</b><span class="k">Arrow keys or A / D</span><span class="t">The left and right arrows, bottom left</span></div>
          <div><b>Run</b><span class="k">Tap a direction twice and hold it.</span><span class="t">Tap an arrow twice and hold it.</span></div>
          <div><b>Jump</b><span class="k">Space, W or Up. Press again in the air to double jump!</span><span class="t">The big button, bottom right. Tap again in the air to double jump!</span></div>
          <div><b>Stomp</b><span>Land on fruit to bop them. Chain stomps for combo points.</span></div>
          <div><b>Drop down</b><span class="k">Hold Down on a thin platform.</span><span class="t">Hold the small down arrow on a thin platform.</span></div>
          <div><b>Bosses</b><span>Stomp the boss, then dodge while it recovers.</span></div>
          <div><b>Hearts</b><span>Every hit costs a heart. Small hearts refill them, and each boss leaves a Heart Container that adds one more for good.</span></div>
          <div><b>Treasure</b><span>Walk into a chest to open it. Some hold new gear for Vooo!</span></div>
          <div><b>Slingshot</b><span class="k">Once you find it: X, J or Shift fires. It aims by itself.</span><span class="t">Once you find it, its button appears by Jump. It aims by itself.</span></div>
          <div><b>Checkpoints</b><span>Touch a lantern. If you run out of hearts you start again from there.</span></div>
          <div><b>Melodica</b><span class="k">Once you find it: E plays it. Keys A S D F G H J K L ; are the notes (or arrows and Space).</span><span class="t">Once you find it, tap the 🎵 button and play the keys.</span></div>
          <div><b>Songs</b><span>Each island has an Echo Tablet that teaches its song. Before a guardian, a memory seal opens only to that song. You can also play a real 32-key melodica into the microphone!</span></div>
          <div class="k"><b>Touch</b><span>On phones and tablets use the on-screen buttons.</span></div>
          <div><b>Gamepad</b><span>Stick or D-pad to move, A to jump, Y for the melodica, Start to pause.</span></div>
        </div>
      </div>`;
    hp.querySelector('.panel')!.append(this.btn('Got it', 'primary', () => this.on.back()));

    // pause
    const pa = this.screen('pause', 'panel-screen dim');
    pa.innerHTML = `<div class="panel narrow"><h2>Paused</h2></div>`;
    pa.querySelector('.panel')!.append(
      this.btn('Resume', 'primary', () => this.on.resume()),
      this.btn('Restart level', '', () => this.on.restart()),
      this.btn('Musical Journal', '', () => this.on.songBook()),
      this.btn('Settings', '', () => this.on.settings()),
      this.btn('Leave level', 'ghost', () => this.on.quit()),
    );

    // complete
    const c = this.screen('complete', 'panel-screen dim');
    c.innerHTML = `<div class="panel"><h2 class="big-title">Level complete!</h2><div class="stats"></div></div>`;
    c.querySelector('.panel')!.append(
      this.btn('Continue', 'primary', () => this.on.next()),
      this.btn('Replay', '', () => this.on.restart()),
    );

    // knocked out (no hearts left)
    const g = this.screen('gameover', 'panel-screen dim');
    g.innerHTML = `<div class="panel narrow"><h2 class="big-title sad">Knocked out!</h2><p class="sub">Vooo needs a moment. Try again from the last lantern with full hearts.</p><div class="stats"></div></div>`;
    g.querySelector('.panel')!.append(
      this.btn('Try again', 'primary', () => this.on.retry()),
      this.btn('Leave level', 'ghost', () => this.on.quit()),
    );

    // victory
    const v = this.screen('victory', 'panel-screen');
    v.innerHTML = `<div class="panel"><div class="victory-art"></div><h2 class="big-title">The islands remember!</h2><p class="sub">Every Keeper has their song again. Vooo listened, and the world listened back.</p><div class="stats"></div></div>`;
    v.querySelector('.panel')!.append(this.btn('World map', 'primary', () => this.on.play()));
    const art = paintVictoryArt();
    art.className = 'victory-canvas';
    v.querySelector('.victory-art')!.append(art);

    // the ending (after the Memory Rift): no score, just the closing lines, one by one
    const en = this.screen('ending', 'ending-screen');
    en.innerHTML = `<div class="ending-art"></div><div class="ending-lines"></div><div class="ending-foot"></div>`;
  }

  /** The closing lines after the Memory Rift, fading in one after another; then a way back. */
  showEnding(lines: string[], foot: string): void {
    const en = this.screens.get('ending')!;
    // the closing painting: Vooo on the hill at sunset, looking out at every world he crossed
    const artBox = en.querySelector('.ending-art')!;
    artBox.innerHTML = '';
    const art = document.createElement('canvas');
    art.className = 'ending-canvas';
    art.setAttribute('aria-hidden', 'true');
    artBox.append(art);
    this.endingStage?.stop();
    try {
      this.endingStage = new TitleStage(art, 'ending');
    } catch (e) {
      console.warn('ending art', e);
      this.endingStage = null;
    }
    const box = en.querySelector('.ending-lines')!;
    box.innerHTML = '';
    lines.forEach((t, i) => {
      const p = document.createElement('p');
      p.textContent = t;
      p.style.animationDelay = `${0.8 + i * 2.6}s`;
      if (i === lines.length - 1) p.className = 'last';
      box.append(p);
    });
    const foot_ = en.querySelector('.ending-foot')!;
    foot_.innerHTML = '';
    const note = document.createElement('div');
    note.className = 'ending-note';
    note.textContent = foot;
    // finishing the Memory Rift finishes the 2D adventure, and that unlocks the 3D version
    const unlock = h(
      'div',
      'unlock3d',
      `<div class="u3-kicker">Unlocked</div><div class="u3-title">VOOO in 3D</div>` +
        `<div class="u3-text">You finished the 2D adventure! Berry Island now waits for you in 3D. Find it on the title screen any time.</div>`,
    );
    unlock.setAttribute('role', 'status');
    const go3d = this.btn('Play in 3D', 'u3-go', () => this.on.play3d());
    go3d.dataset.role = 'play3d';
    unlock.append(go3d);
    const btn = this.btn('Back to the map', 'primary', () => this.on.play());
    foot_.append(unlock, note, btn);
    (foot_ as HTMLElement).style.animationDelay = `${0.8 + lines.length * 2.6}s`;
    this.show('ending');
    try {
      this.endingStage?.start();
    } catch (e) {
      console.warn('ending art', e);
    }
  }

  /** A found memory's line, held at the bottom of the screen long enough to read. */
  memoryCard(text: string, found: number, total: number): void {
    const m = this.memoryEl;
    m.innerHTML = `<div class="m-count">Memory ${found} of ${total}</div><div class="m-text"></div>`;
    m.querySelector('.m-text')!.textContent = text;
    m.classList.remove('hidden', 'go');
    void m.offsetWidth;
    m.classList.add('go');
    clearTimeout((m as unknown as { _t?: number })._t);
    (m as unknown as { _t?: number })._t = window.setTimeout(() => m.classList.add('hidden'), 6000);
  }

  private vista!: HTMLCanvasElement;
  private vistaTimer = 0;

  private titleStage: TitleStage | null = null;
  private scene!: HTMLIFrameElement;
  private poster!: HTMLElement;
  private painted = false;

  /** Pause the 3D overlook while the title is out of sight, and run it again when it returns. */
  private holdScene(hold: boolean): void {
    this.scene?.contentWindow?.postMessage({ vooo: hold ? 'hold' : 'run' }, '*');
  }

  private fallBackToPainting(): void {
    if (this.painted) return;
    this.painted = true;
    this.scene.remove();
    this.poster.remove();
    this.screens.get('title')?.classList.remove('overlook');
    this.vista.hidden = false;
    this.paintVista();
    this.revealTitle();
  }

  /** Bring in the logo and the menu once there is something behind them. */
  private revealTitle(): void {
    window.__vooLoader?.done();
    const t = this.screens.get('title');
    if (!t?.classList.contains('waiting')) return;
    t.classList.remove('waiting');
    if (this.current === 'title') {
      const first = t.querySelector<HTMLButtonElement>('.btn.primary:not([disabled])');
      setTimeout(() => first?.focus({ preventScroll: true }), 30);
    }
  }
  private endingStage: TitleStage | null = null;

  /** Run the living title painting while the title shows (its layers repaint when the size changes). */
  private paintVista(): void {
    if (this.current !== 'title' || !this.painted) return;
    // (decoration: a failure here must never stop the game from starting)
    try {
      this.titleStage ??= new TitleStage(this.vista, 'title');
      this.titleStage.start();
    } catch (e) {
      console.warn('title vista', e);
    }
  }

  show(id: ScreenId): void {
    // anywhere but the title (a test or tape going straight into a level), the loader just goes
    if (id !== 'title') window.__vooLoader?.done(true);
    for (const [k, el] of this.screens) el.classList.toggle('hidden', k !== id);
    this.current = id;
    if (id === 'title') this.paintVista();
    else this.titleStage?.stop();
    this.holdScene(id !== 'title');
    if (id !== 'ending') this.endingStage?.stop();
    const el = this.screens.get(id);
    if (el && id === 'map') {
      // the map is driven by arrows/Enter; only its Play button takes focus, never a toolbar icon
      const enter = el.querySelector<HTMLButtonElement>('[data-role=enter]:not([disabled])');
      (document.activeElement as HTMLElement | null)?.blur?.();
      if (enter) setTimeout(() => enter.focus({ preventScroll: true }), 30);
    } else if (el) {
      const first = el.querySelector<HTMLButtonElement>('.btn.primary:not([disabled]), .card:not([disabled]), .btn:not([disabled])');
      setTimeout(() => first?.focus({ preventScroll: true }), 30);
    }
  }

  /** Arrow key / gamepad navigation between buttons on the visible screen. */
  navigate(dir: 'up' | 'down' | 'left' | 'right'): void {
    const el = this.screens.get(this.current);
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('button:not([disabled]), input'));
    if (!items.length) return;
    const active = document.activeElement as HTMLElement | null;
    const i = active ? items.indexOf(active) : -1;
    if (active instanceof HTMLInputElement && active.type === 'range' && (dir === 'left' || dir === 'right')) {
      active.value = String(+active.value + (dir === 'left' ? -10 : 10));
      active.dispatchEvent(new Event('input'));
      return;
    }
    const step = dir === 'up' || dir === 'left' ? -1 : 1;
    const next = items[(i + step + items.length) % items.length];
    next.focus({ preventScroll: true });
  }

  activate(): void {
    const a = document.activeElement as HTMLElement | null;
    if (a instanceof HTMLInputElement && a.type === 'checkbox') {
      a.checked = !a.checked;
      a.dispatchEvent(new Event('change'));
      return;
    }
    if (a && a.tagName === 'BUTTON' && this.screens.get(this.current)?.contains(a)) a.click();
  }

  fillSettings(s: SaveData): void {
    const el = this.screens.get('settings')!;
    el.querySelector<HTMLInputElement>('[data-set=music]')!.value = String(Math.round(s.music * 100));
    el.querySelector<HTMLInputElement>('[data-set=sfx]')!.value = String(Math.round(s.sfx * 100));
    el.querySelector<HTMLInputElement>('[data-set=muted]')!.checked = s.muted;
    el.querySelector<HTMLInputElement>('[data-set=quality]')!.checked = s.quality === 'high';
    el.querySelector<HTMLInputElement>('[data-set=haptics]')!.checked = s.haptics;
  }

  fillTitle(s: SaveData): void {
    const t = this.screens.get('title')!;
    const hi = t.querySelector<HTMLElement>('[data-role=hiscore]')!;
    hi.textContent = s.highScore > 0 ? `★ Best Score: ${s.highScore.toLocaleString()}` : '';
    const started = s.levels.some((l) => l.done);
    t.querySelector<HTMLElement>('[data-role=play]')!.textContent = started ? 'Continue' : 'Start adventure';
    const open = gameComplete(s);
    const b3 = t.querySelector<HTMLElement>('[data-role=play3d]')!;
    b3.classList.toggle('locked', !open);
    b3.setAttribute('aria-disabled', String(!open));
    b3.title = open ? 'Play Berry Island in 3D' : 'Finish the adventure to unlock the 3D version';
    b3.innerHTML = open
      ? `Play in 3D${s.seen.includes(SEEN_3D) ? '' : '<span class="new">New!</span>'}`
      : `<svg class="u3-lock" viewBox="0 0 20 24" width="16" height="19" aria-hidden="true"><path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="2" y="10" width="16" height="12" rx="3" fill="currentColor"/><circle cx="10" cy="15.4" r="1.9" fill="#f3e3bd"/></svg>Play in 3D`;
  }

  /** Fill the world map overlay for the world Vooo is standing on. */
  fillMap(s: SaveData, id: number, states: NodeInfo[]): void {
    const m = this.screens.get('map')!;
    const w = WORLDS[id - 1];
    const st = states[id - 1];
    const rec = s.levels[id - 1];
    // permanent hearts and equipment
    const hearts = m.querySelector('.map-hearts')!;
    const max = maxHearts(s);
    if (hearts.childElementCount !== max) {
      hearts.innerHTML = '';
      for (let i = 0; i < max; i++) hearts.append(iconCanvas(paintHudHeart(true), 22, 'mh'));
    }
    const items = m.querySelector('.map-items')!;
    items.innerHTML = '';
    for (const [key, label] of [
      ['slingshot', 'Slingshot'],
      ['windBoots', 'Wind Boots'],
      ['bubble', 'Protection Bubble'],
    ] as const) {
      const it = h('div', 'map-item' + (s.items[key] ? ' have' : ''), s.items[key] ? label : '?');
      it.title = s.items[key] ? label : 'Not found yet';
      items.append(it);
    }
    // Grandmother Bramble's blue melodica, drawn as it is
    const mel = h('div', 'map-item melodica' + (s.items.melodica ? ' have' : ''), s.items.melodica ? '' : '?');
    mel.title = s.items.melodica ? 'Blue Melodica (32 keys)' : 'Not found yet';
    if (s.items.melodica) mel.append(iconCanvas(paintMelodica(), 26, 'mi-icon'), document.createTextNode('Melodica'));
    items.append(mel);
    // the world card
    m.querySelector('.mc-act')!.textContent = `World ${w.id} · ${ACTS[w.act]}`;
    m.querySelector('.mc-name')!.textContent = w.name;
    m.querySelector('.mc-blurb')!.textContent = w.blurb;
    const chips = m.querySelector('.mc-chips')!;
    chips.innerHTML = '';
    const chip = (text: string, cls: string) => chips.append(h('span', 'chip chip-' + cls, text));
    if (st.state === 'done') chip('Cleared', 'good');
    else if (st.state === 'open') chip('New!', 'new');
    else if (st.state === 'soon') chip('Coming soon', 'dim');
    else chip('Locked', 'dim');
    if (w.boss) chip(rec?.container ? 'Heart Container ♥' : 'Heart Container ?', rec?.container ? 'heart' : 'dim');
    else if (w.id === 7) chip('No boss: reach the summit', 'dim');
    if (w.item) {
      const id = ({ Slingshot: 'slingshot', 'Wind Boots': 'windBoots', 'Protection Bubble': 'bubble' } as const)[w.item as 'Slingshot'];
      chip(id && s.items[id] ? `${w.item} ✓` : `Treasure: ${w.item}`, 'item');
    }
    const seedCount = this.levels.find((l: LevelDef) => l.id === w.id)?.starSeeds.length ?? 0;
    if (seedCount && st.state !== 'locked' && st.state !== 'soon') {
      const found = [0, 1, 2].filter((i) => (rec?.seeds ?? 0) & (1 << i)).length;
      chip(`Star Seeds ${'✦'.repeat(found)}${'✧'.repeat(seedCount - found)} ${found}/${seedCount}`, found === seedCount ? 'item' : 'dim');
    }
    if (rec?.done && rec.best > 0) chip(`Best ${rec.best.toLocaleString()}`, 'dim');
    const thumb = m.querySelector('.mc-thumb')!;
    thumb.innerHTML = '';
    const lvl = this.levels.find((l) => l.id === id);
    if (lvl) {
      const c = levelThumb(lvl);
      c.className = 'thumb';
      thumb.append(c);
    } else thumb.append(lockIcon());
    const enter = m.querySelector<HTMLButtonElement>('[data-role=enter]')!;
    const playable = st.state === 'open' || st.state === 'done';
    const hadFocus = document.activeElement === enter;
    enter.disabled = !playable;
    if (playable && this.current === 'map' && (hadFocus || !this.mapToolFocused())) enter.focus({ preventScroll: true });
    enter.textContent = st.state === 'done' ? 'Play again' : playable ? 'Play' : st.state === 'soon' ? 'Coming soon' : 'Locked';
    m.dataset.node = String(id);
    m.dataset.state = st.state;
  }

  /** A map toolbar button (help, settings, title) has keyboard focus. */
  mapToolFocused(): boolean {
    const a = document.activeElement as HTMLElement | null;
    return !!a && a.classList.contains('tool') && !!this.screens.get('map')?.contains(a);
  }

  fillStats(id: 'complete' | 'gameover' | 'victory', rows: [string, string][], last = false): void {
    const el = this.screens.get(id)!;
    const st = el.querySelector('.stats')!;
    st.innerHTML = '';
    rows.forEach(([k, v], i) => {
      const r = h('div', 'stat');
      r.style.animationDelay = `${0.15 + i * 0.12}s`;
      r.append(h('span', '', k), h('b', '', v));
      st.append(r);
    });
    if (id === 'complete') {
      const next = el.querySelector<HTMLButtonElement>('.btn.primary')!;
      next.textContent = last ? 'Finish!' : 'Continue';
    }
  }

  // ------------------------------------------------------------------ HUD

  showHud(v: boolean): void {
    this.hud.classList.toggle('hidden', !v);
    if (!v) this.bossBar.classList.add('hidden');
  }

  setLevelName(lvl: LevelDef): void {
    this.levelName.textContent = `${lvl.id}. ${lvl.name}`;
    this.bossTitle = bossTitle(lvl);
    this.last = { coins: -1, score: -1, time: -1, boss: -1 };
    this.hearts.reset();
  }

  updateHud(s: WorldState, dt: number): void {
    this.hearts.update(s.hearts, s.maxHearts, s.bubble, s.cheat);
    if (s.coins !== this.last.coins) {
      this.coins.textContent = String(s.coins);
      if (this.last.coins >= 0) this.bump(this.coins.parentElement!, 'good');
      this.last.coins = s.coins;
    }
    // score counts up smoothly
    if (this.scoreShown > s.score || this.last.score < 0) this.scoreShown = s.score;
    this.scoreShown = Math.min(s.score, this.scoreShown + Math.max(10, (s.score - this.scoreShown) * 10 * dt + 40 * dt * 60 * dt));
    const shown = Math.round(this.scoreShown);
    if (shown !== this.last.score) {
      this.score.textContent = shown.toLocaleString();
      this.last.score = shown;
    }
    const secs = Math.floor(s.levelTime);
    if (secs !== this.last.time) {
      this.time.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      this.last.time = secs;
    }
    // boss bar
    const fighting = s.arenaActive && s.bosses.length > 0;
    this.bossBar.classList.toggle('hidden', !fighting);
    if (fighting) {
      const hp = s.bosses.reduce((a, b) => a + (b.mode === 'dead' ? 0 : b.hp), 0);
      const max = s.bosses.reduce((a, b) => a + b.maxHp, 0);
      if (hp !== this.last.boss) {
        this.bossLabel.textContent = this.bossTitle;
        this.bossFill.style.width = `${(hp / max) * 100}%`;
        this.bossGhost.style.width = `${(hp / max) * 100}%`;
        if (this.last.boss >= 0 && hp < this.last.boss) this.bump(this.bossBar, 'bad');
        this.last.boss = hp;
      }
    }
  }

  private bump(el: HTMLElement, kind: 'good' | 'bad'): void {
    el.classList.remove('bump-good', 'bump-bad');
    void el.offsetWidth;
    el.classList.add('bump-' + kind);
  }

  showBanner(lvl: LevelDef): void {
    const b = this.banner;
    b.innerHTML = `<div class="b-num">Level ${lvl.id}</div><div class="b-name">${lvl.name}</div><div class="b-sub">${lvl.subtitle}</div><div class="b-orn"></div>`;
    b.classList.remove('hidden', 'go', 'region');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => b.classList.add('hidden'), 3200);
  }

  /** A region's name as Vooo walks into it: smaller than the level's own card. */
  regionBanner(name: string, sub?: string): void {
    const b = this.banner;
    // (the name between two gold scrolls, like the score, and engraved in ivory: a smaller sibling of
    // the level's gold card)
    b.innerHTML = `<div class="b-num"><span class="flourish l"></span><span class="r-name">${name}</span><span class="flourish r"></span></div>${sub ? `<div class="b-sub">${sub}</div>` : ''}<div class="b-orn"></div>`;
    b.classList.remove('hidden', 'go', 'region');
    b.classList.add('region');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => {
      b.classList.add('hidden');
      b.classList.remove('region');
    }, 3000);
  }

  /** Big name card when a boss wakes up. */
  bossIntro(lvl: LevelDef): void {
    const b = this.banner;
    const name = bossTitle(lvl);
    b.innerHTML = `<div class="b-num"><span class="b-rule"></span>Guardian<span class="b-rule"></span></div><div class="b-name boss-name-card">${name}</div>`;
    b.classList.remove('hidden', 'go', 'region');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => b.classList.add('hidden'), 3200);
  }

  /** Treasure card: an item or Heart Container was just obtained. */
  itemBanner(name: string, text: string): void {
    const b = this.banner;
    b.innerHTML = `<div class="b-num">You got</div><div class="b-name item-name">${name}</div><div class="b-sub">${text}</div>`;
    b.classList.remove('hidden', 'go', 'region');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => b.classList.add('hidden'), 3600);
  }

  hideBanner(): void {
    this.banner.classList.add('hidden');
  }

  toast(text: string, high = false): void {
    const t = this.toastEl;
    t.textContent = text;
    t.classList.remove('hidden', 'go');
    t.classList.toggle('high', high);
    void t.offsetWidth;
    t.classList.add('go');
    clearTimeout((t as unknown as { _t?: number })._t);
    (t as unknown as { _t?: number })._t = window.setTimeout(() => t.classList.add('hidden'), 1800);
  }

  /** Full screen fade used between scenes. Resolves at full black. */
  fadeOut(ms = 260): Promise<void> {
    this.fade.style.transitionDuration = ms + 'ms';
    this.fade.classList.add('on');
    return new Promise((r) => setTimeout(r, ms));
  }

  fadeIn(ms = 360): void {
    this.fade.style.transitionDuration = ms + 'ms';
    this.fade.classList.remove('on');
  }
}

/** The engraved gold logo, painted at `width` device pixels and shown at CSS size by the stylesheet. */
function logoCanvas(width: number): HTMLCanvasElement {
  const c = paintLogo(width);
  c.className = 'logo-art';
  c.setAttribute('aria-hidden', 'true');
  return c;
}

/** The name shown on the boss card and health bar: the level's own name for its boss. */
export function bossTitle(lvl: LevelDef): string {
  const first = lvl.bosses[0];
  if (!first) return 'Boss';
  return first.name ?? BOSS_NAMES[first.kind] ?? 'Boss';
}

export const heartIcon = () => iconCanvas(paintHeartPickup(), 24);

function lockIcon(): HTMLElement {
  const d = h('div', 'lock');
  d.innerHTML =
    '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/><circle cx="12" cy="15.5" r="1.8" fill="#fff"/></svg>';
  return d;
}
