import './style.css';
import { Game } from './game/game';
import { preventZoom } from './game/no-zoom';
import { decorClipping, layerSeams } from './render/art/probe';
import type { Tape } from '../tests/bot/tape';

declare global {
  interface Window {
    __VOOO__?: {
      game: Game;
      state(): Record<string, unknown>;
      runTape(tape: Tape, speed?: number, from?: number): ReturnType<Game['runTape']>;
      start(level: number): void;
      pause(): void;
      seek(tape: Tape, frame: number): void;
      unfreeze(): void;
      art: { layerSeams: typeof layerSeams; decorClipping: typeof decorClipping };
    };
  }
}

function boot(): void {
  preventZoom();
  const canvas = document.getElementById('gl') as HTMLCanvasElement;
  const root = document.getElementById('app')!;
  const bootEl = document.getElementById('boot');
  try {
    const game = new Game(canvas, root);
    window.__VOOO__ = {
      game,
      state: () => game.debugState(),
      runTape: (tape, speed, from) => game.runTape(tape, speed, from),
      start: (level) => game.startLevel(level, { instant: true }),
      pause: () => game.pause(),
      seek: (tape, frame) => game.seek(tape, frame),
      unfreeze: () => {
        game.frozen = false;
      },
      art: { layerSeams, decorClipping },
    };
    // the loader's melodica keeps filling while the title's 3D scene loads; the title ends it
    window.__vooLoader?.stage(1);
  } catch (err) {
    console.error(err);
    const sorry = 'Sorry, this device could not start the game (WebGL is required).';
    if (window.__vooLoader) window.__vooLoader.fail(sorry);
    else if (bootEl) bootEl.textContent = sorry;
  }
}

boot();

// keep every file of the game so it plays offline once it has been opened (not in the dev server,
// whose modules change under it)
if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline play is a bonus: never let it break the game */
    });
  });
}
