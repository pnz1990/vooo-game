// HTML overlay: HUD, menus and touch controls. Plain DOM, no framework, no external assets.
import { paintHead } from '../render/art/hero';
import { paintCoin, paintHeartPickup } from '../render/art/props';
import * as F from '../render/art/fruits';
import { THEMES } from '../render/themes';
import type { LevelDef, WorldState } from '../sim/types';
import type { SaveData } from './save';
import { unlockedCount } from './save';

export type ScreenId = 'title' | 'levels' | 'settings' | 'help' | 'pause' | 'complete' | 'gameover' | 'victory' | 'none';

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

const BOSS_NAMES: Record<string, string> = {
  strawberry: 'King Strawberry',
  cherry: 'Cherry Twins',
  banana: 'Big Banana Boss',
};

export interface UiHandlers {
  play(): void;
  levels(): void;
  startLevel(id: number): void;
  settings(): void;
  help(): void;
  back(): void;
  resume(): void;
  restart(): void;
  quit(): void;
  next(): void;
  retry(): void;
  pause(): void;
  setMusic(v: number): void;
  setSfx(v: number): void;
  setMuted(m: boolean): void;
  setQuality(q: 'high' | 'low'): void;
  resetProgress(): void;
  uiSound(kind: 'move' | 'select' | 'back'): void;
}

export class UI {
  readonly root: HTMLElement;
  private hud: HTMLElement;
  private lives: HTMLElement;
  private coins: HTMLElement;
  private score: HTMLElement;
  private time: HTMLElement;
  private levelName: HTMLElement;
  private bossBar: HTMLElement;
  private bossFill: HTMLElement;
  private bossLabel: HTMLElement;
  private banner: HTMLElement;
  private screens = new Map<ScreenId, HTMLElement>();
  private touch: HTMLElement;
  private fade: HTMLElement;
  private toastEl: HTMLElement;
  current: ScreenId = 'none';
  private last = { lives: -1, coins: -1, score: -1, time: -1, boss: -1 };
  private scoreShown = 0;

  constructor(
    root: HTMLElement,
    private on: UiHandlers,
    private levels: LevelDef[],
  ) {
    this.root = root;
    // ------------------------------------------------------------------ HUD
    this.hud = h('div', 'hud hidden');
    const left = h('div', 'hud-left');
    const livesBox = h('div', 'pill');
    livesBox.append(iconCanvas(paintHead('normal'), 30));
    this.lives = h('span', 'num', '3');
    livesBox.append(h('span', 'x', '×'), this.lives);
    const coinBox = h('div', 'pill');
    coinBox.append(iconCanvas(paintCoin(), 24));
    this.coins = h('span', 'num', '0');
    coinBox.append(this.coins);
    left.append(livesBox, coinBox);
    const mid = h('div', 'hud-mid');
    this.levelName = h('div', 'hud-level');
    this.score = h('div', 'hud-score', '0');
    mid.append(this.levelName, this.score);
    const right = h('div', 'hud-right');
    this.time = h('div', 'pill time', '0:00');
    const pauseBtn = h('button', 'pause-btn', '<span></span><span></span>');
    pauseBtn.setAttribute('aria-label', 'Pause');
    pauseBtn.addEventListener('click', () => this.on.pause());
    right.append(this.time, pauseBtn);
    this.hud.append(left, mid, right);

    this.bossBar = h('div', 'boss hidden');
    this.bossLabel = h('div', 'boss-name');
    const track = h('div', 'boss-track');
    this.bossFill = h('div', 'boss-fill');
    track.append(this.bossFill);
    this.bossBar.append(this.bossLabel, track);

    this.banner = h('div', 'banner hidden');
    this.toastEl = h('div', 'toast hidden');

    // ------------------------------------------------------------------ touch controls
    this.touch = h('div', 'touch hidden');
    this.touch.innerHTML = `
      <div class="pad-left">
        <button data-key="left" aria-label="Left"><i class="arrow l"></i></button>
        <button data-key="right" aria-label="Right"><i class="arrow r"></i></button>
      </div>
      <div class="pad-right">
        <button data-key="down" class="small" aria-label="Down"><i class="arrow d"></i></button>
        <button data-key="jump" class="big" aria-label="Jump"><i class="arrow u"></i></button>
      </div>`;

    const rotate = h('div', 'rotate', `<div class="phone"></div><div>Turn your device sideways to play</div>`);
    rotate.querySelector('.phone')!.append(iconCanvas(paintHead('happy'), 48));
    this.fade = h('div', 'fade');
    root.append(rotate);
    root.append(this.hud, this.bossBar, this.banner, this.toastEl, this.touch);
    this.buildScreens();
    root.append(this.fade);
  }

  get touchRoot(): HTMLElement {
    return this.touch;
  }

  setTouchVisible(v: boolean): void {
    this.touch.classList.toggle('hidden', !v);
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
        <div class="tagline">A fruity superhero adventure</div>
      </div>`;
    const logo = t.querySelector('.logo')!;
    ['V', 'O', 'O', 'O'].forEach((ch, i) => logo.append(paintLogoLetter(ch, i === 0)));
    const tm = h('div', 'menu');
    tm.append(
      this.btn('Play', 'primary', () => this.on.play()),
      this.btn('Levels', '', () => this.on.levels()),
      this.btn('How to play', '', () => this.on.help()),
      this.btn('Settings', '', () => this.on.settings()),
    );
    t.append(tm);
    const hi = h('div', 'hiscore');
    hi.dataset.role = 'hiscore';
    t.append(hi);
    const ver = h('div', 'version', `build ${__BUILD_HASH__}`);
    t.append(ver);

    // level select
    const l = this.screen('levels', 'panel-screen');
    l.innerHTML = `<div class="panel wide"><h2>Choose a level</h2><div class="cards"></div></div>`;
    const lp = l.querySelector('.panel')!;
    lp.append(this.btn('Back', 'ghost', () => this.on.back()));

    // settings
    const s = this.screen('settings', 'panel-screen');
    s.innerHTML = `
      <div class="panel">
        <h2>Settings</h2>
        <label class="row"><span>Music</span><input type="range" min="0" max="100" data-set="music"></label>
        <label class="row"><span>Sound effects</span><input type="range" min="0" max="100" data-set="sfx"></label>
        <label class="row"><span>Mute everything</span><input type="checkbox" data-set="muted"></label>
        <label class="row"><span>Fancy graphics</span><input type="checkbox" data-set="quality"></label>
        <div class="row keys">Keys: arrows or WASD move, Space jumps, P pauses, M mutes</div>
      </div>`;
    const sp = s.querySelector('.panel')!;
    const music = s.querySelector<HTMLInputElement>('[data-set=music]')!;
    const sfx = s.querySelector<HTMLInputElement>('[data-set=sfx]')!;
    const muted = s.querySelector<HTMLInputElement>('[data-set=muted]')!;
    const quality = s.querySelector<HTMLInputElement>('[data-set=quality]')!;
    music.addEventListener('input', () => this.on.setMusic(+music.value / 100));
    sfx.addEventListener('input', () => this.on.setSfx(+sfx.value / 100));
    sfx.addEventListener('change', () => this.on.uiSound('select'));
    muted.addEventListener('change', () => this.on.setMuted(muted.checked));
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
    sp.append(reset, this.btn('Back', 'ghost', () => this.on.back()));

    // help
    const hp = this.screen('help', 'panel-screen');
    hp.innerHTML = `
      <div class="panel">
        <h2>How to play</h2>
        <div class="help">
          <div><b>Move</b><span>Arrow keys or A / D</span></div>
          <div><b>Jump</b><span>Space, W or Up. Press again in the air to double jump!</span></div>
          <div><b>Stomp</b><span>Land on fruit to bop them. Chain stomps for combo points.</span></div>
          <div><b>Drop down</b><span>Hold Down on a thin platform.</span></div>
          <div><b>Bosses</b><span>Stomp the boss, then dodge while it recovers.</span></div>
          <div><b>Coins</b><span>Collect 100 coins for an extra life. Hearts give one too.</span></div>
          <div><b>Touch</b><span>On phones and tablets use the on-screen buttons.</span></div>
          <div><b>Gamepad</b><span>Stick or D-pad to move, A to jump, Start to pause.</span></div>
        </div>
      </div>`;
    hp.querySelector('.panel')!.append(this.btn('Got it', 'primary', () => this.on.back()));

    // pause
    const pa = this.screen('pause', 'panel-screen dim');
    pa.innerHTML = `<div class="panel narrow"><h2>Paused</h2></div>`;
    pa.querySelector('.panel')!.append(
      this.btn('Resume', 'primary', () => this.on.resume()),
      this.btn('Restart level', '', () => this.on.restart()),
      this.btn('Settings', '', () => this.on.settings()),
      this.btn('Quit to title', 'ghost', () => this.on.quit()),
    );

    // complete
    const c = this.screen('complete', 'panel-screen dim');
    c.innerHTML = `<div class="panel"><h2 class="big-title">Level complete!</h2><div class="stats"></div></div>`;
    c.querySelector('.panel')!.append(
      this.btn('Next level', 'primary', () => this.on.next()),
      this.btn('Replay', '', () => this.on.restart()),
      this.btn('Title', 'ghost', () => this.on.quit()),
    );

    // game over
    const g = this.screen('gameover', 'panel-screen dim');
    g.innerHTML = `<div class="panel narrow"><h2 class="big-title sad">Game over</h2><div class="stats"></div></div>`;
    g.querySelector('.panel')!.append(this.btn('Try again', 'primary', () => this.on.retry()), this.btn('Title', 'ghost', () => this.on.quit()));

    // victory
    const v = this.screen('victory', 'panel-screen');
    v.innerHTML = `<div class="panel"><h2 class="big-title">You saved Fruitland!</h2><p class="sub">Every fruity villain has been bopped. VOOO is the hero of the day.</p><div class="stats"></div></div>`;
    v.querySelector('.panel')!.append(this.btn('Play again', 'primary', () => this.on.play()), this.btn('Title', 'ghost', () => this.on.quit()));
  }

  show(id: ScreenId): void {
    for (const [k, el] of this.screens) el.classList.toggle('hidden', k !== id);
    this.current = id;
    const el = this.screens.get(id);
    if (el) {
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
  }

  fillTitle(s: SaveData): void {
    const hi = this.screens.get('title')!.querySelector<HTMLElement>('[data-role=hiscore]')!;
    hi.textContent = s.highScore > 0 ? `Best score ${s.highScore.toLocaleString()}` : '';
  }

  fillLevels(s: SaveData): void {
    const wrap = this.screens.get('levels')!.querySelector('.cards')!;
    wrap.innerHTML = '';
    const open = unlockedCount(s);
    this.levels.forEach((lvl, i) => {
      const rec = s.levels[i];
      const locked = i + 1 > open;
      const card = h('button', 'card' + (locked ? ' locked' : '') + (rec?.done ? ' done' : ''));
      if (locked) card.setAttribute('disabled', '');
      card.append(this.levelThumb(lvl));
      const info = h('div', 'card-info');
      info.append(h('div', 'card-num', `Level ${lvl.id}`), h('div', 'card-name', lvl.name));
      const sub = rec?.done ? `Best ${rec.best.toLocaleString()} · ${rec.coins}/${lvl.coins.length} coins` : locked ? 'Locked' : 'New!';
      info.append(h('div', 'card-sub', sub));
      card.append(info);
      if (rec?.done) card.append(h('div', 'badge', '★'));
      card.addEventListener('click', () => {
        this.on.uiSound('select');
        this.on.startLevel(lvl.id);
      });
      card.addEventListener('focus', () => this.on.uiSound('move'));
      card.addEventListener('mouseenter', () => !locked && card.focus({ preventScroll: true }));
      wrap.append(card);
    });
  }

  private levelThumb(lvl: LevelDef): HTMLCanvasElement {
    const t = THEMES[lvl.theme];
    const W = 240;
    const H = 130;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    c.className = 'thumb';
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, t.sky[0]);
    g.addColorStop(0.6, t.sky[1]);
    g.addColorStop(1, t.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = t.celestial.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(W * t.celestial.x, H * (1 - t.celestial.y) * 0.9, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // distant hills
    ctx.fillStyle = t.fog;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, H - 46 - Math.sin(x * 0.03 + lvl.id) * 12 - Math.sin(x * 0.07) * 6);
    ctx.lineTo(W, H);
    ctx.fill();
    ctx.fillStyle = t.dirt[1];
    ctx.fillRect(0, H - 26, W, 26);
    ctx.fillStyle = t.grass[1];
    ctx.fillRect(0, H - 30, W, 8);
    if (lvl.lava.length) {
      ctx.fillStyle = t.lava[1];
      ctx.fillRect(W * 0.3, H - 26, 40, 26);
      ctx.fillStyle = t.lava[0];
      ctx.fillRect(W * 0.3, H - 26, 40, 4);
    }
    const bossKinds = Array.from(new Set(lvl.bosses.map((b) => b.kind)));
    const painters = { strawberry: F.paintStrawberryBoss, cherry: F.paintCherryBoss, banana: F.paintBananaBoss };
    bossKinds.forEach((k, i) => {
      const art = painters[k]('angry');
      const s = 78 / art.height;
      const x = W - 20 - (bossKinds.length - i) * (art.width * s * 0.85);
      ctx.drawImage(art, x, H - 24 - art.height * s, art.width * s, art.height * s);
    });
    const hero = paintHead('normal');
    ctx.drawImage(hero, 16, H - 70, 44, 44);
    return c;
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
      next.textContent = last ? 'Finish!' : 'Next level';
    }
  }

  // ------------------------------------------------------------------ HUD

  showHud(v: boolean): void {
    this.hud.classList.toggle('hidden', !v);
    if (!v) this.bossBar.classList.add('hidden');
  }

  setLevelName(lvl: LevelDef): void {
    this.levelName.textContent = `${lvl.id}. ${lvl.name}`;
    this.last = { lives: -1, coins: -1, score: -1, time: -1, boss: -1 };
  }

  updateHud(s: WorldState, dt: number): void {
    if (s.lives !== this.last.lives) {
      this.lives.textContent = s.cheat ? '∞' : String(s.lives);
      if (this.last.lives >= 0) this.bump(this.lives.parentElement!, s.lives > this.last.lives ? 'good' : 'bad');
      this.last.lives = s.lives;
    }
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
        const kinds = Array.from(new Set(s.bosses.map((b) => b.kind)));
        this.bossLabel.textContent = kinds.length > 1 ? 'Fruit Royals' : BOSS_NAMES[kinds[0]] ?? 'Boss';
        this.bossFill.style.width = `${(hp / max) * 100}%`;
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
    b.innerHTML = `<div class="b-num">Level ${lvl.id}</div><div class="b-name">${lvl.name}</div><div class="b-sub">${lvl.subtitle}</div>`;
    b.classList.remove('hidden', 'go');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => b.classList.add('hidden'), 3200);
  }

  /** Big name card when a boss wakes up. */
  bossIntro(kinds: string[]): void {
    const b = this.banner;
    const name = kinds.length > 1 ? 'Fruit Royals' : BOSS_NAMES[kinds[0]] ?? 'Boss';
    b.innerHTML = `<div class="b-num">Boss battle</div><div class="b-name boss-name-card">${name}</div>`;
    b.classList.remove('hidden', 'go');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout((b as unknown as { _t?: number })._t);
    (b as unknown as { _t?: number })._t = window.setTimeout(() => b.classList.add('hidden'), 3200);
  }

  hideBanner(): void {
    this.banner.classList.add('hidden');
  }

  toast(text: string): void {
    const t = this.toastEl;
    t.textContent = text;
    t.classList.remove('hidden', 'go');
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

/** Chunky outlined logo letter painted in code (gradient fill, ink outline, gloss, drop shadow). */
function paintLogoLetter(ch: string, red: boolean): HTMLCanvasElement {
  const size = 220;
  const c = document.createElement('canvas');
  const font = `900 ${size}px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif`;
  const m = c.getContext('2d')!;
  m.font = font;
  const w = Math.ceil(m.measureText(ch).width) + 70;
  c.width = w;
  c.height = size + 80;
  const ctx = c.getContext('2d')!;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const x = w / 2;
  const y = size * 0.9 + 20;
  ctx.lineJoin = 'round';
  // soft drop shadow + solid ink offset
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,40,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 18;
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#2a1a2e';
  ctx.strokeText(ch, x, y + 10);
  ctx.restore();
  ctx.lineWidth = 30;
  ctx.strokeStyle = '#2a1a2e';
  ctx.strokeText(ch, x, y);
  const g = ctx.createLinearGradient(0, y - size * 0.75, 0, y);
  if (red) {
    g.addColorStop(0, '#ffb6a6');
    g.addColorStop(0.45, '#ff5a4a');
    g.addColorStop(1, '#b81a1a');
  } else {
    g.addColorStop(0, '#fff7b8');
    g.addColorStop(0.45, '#ffd23f');
    g.addColorStop(1, '#f08a12');
  }
  ctx.fillStyle = g;
  ctx.fillText(ch, x, y);
  // glossy highlight clipped to the glyph
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.12, y - size * 0.6, w * 0.32, size * 0.13, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  c.className = 'logo-letter';
  return c;
}

export const heartIcon = () => iconCanvas(paintHeartPickup(), 24);
