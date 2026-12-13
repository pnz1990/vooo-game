// What each simulation event sounds like, when that is all it does: a plain table kept apart
// from the game's flow (game.ts keeps the events that also change the save, show a toast or
// switch the music).
import type { PlayOpts, Sfx } from '../audio/sfx/sfx';
import type { SimEvent } from '../sim/types';

/**
 * Play the sound effects for one event (if it is a sound-only event) and say whether it was one.
 * `pan` places a world x in the stereo field.
 */
export function eventSound(e: SimEvent, play: (s: Sfx, opts?: PlayOpts) => void, pan: (x: number) => number): boolean {
  switch (e.t) {
    case 'jump':
      play('jump');
      break;
    case 'doubleJump':
      play('doubleJump');
      break;
    case 'land':
      if (e.impact > 250) play('land', { volume: Math.min(1, e.impact / 1200) });
      break;
    case 'step':
      play('step', { volume: 0.5 });
      break;
    case 'stomp':
      play('stomp', { combo: e.combo, pan: pan(e.x) });
      if (e.combo >= 2) play('combo', { combo: e.combo });
      break;
    case 'coin':
      play('coin', { pan: pan(e.x) });
      break;
    case 'heart':
      play('heart');
      break;
    case 'fall':
      play('fall', { pan: pan(e.x) });
      break;
    case 'bubblePop':
      play('bubblePop', { pan: pan(e.x) });
      break;
    case 'bubbleOn':
      play('bubbleOn');
      break;
    case 'tripleJump':
      play('tripleJump');
      break;
    case 'switch':
      play('checkpoint', { pan: pan(e.x), pitch: 1.3 });
      break;
    case 'bounce':
      play('boing', { pan: pan(e.x), pitch: e.big ? 1.15 : 1 });
      break;
    case 'spring':
      play('spring', { pan: pan(e.x) });
      break;
    case 'splash':
      play('splash', { pan: pan(e.x), pitch: e.into ? 1 : 1.2 });
      break;
    case 'swim':
      play('swim', { pan: pan(e.x) });
      break;
    case 'containerAppear':
      play('respawn', { pan: pan(e.x) });
      break;
    case 'chestOpen':
      play('chestOpen', { pan: pan(e.x) });
      if (!e.item && e.coins) play('coin', { pan: pan(e.x), combo: 6 });
      break;
    case 'fire':
      play('sling', { pan: pan(e.x) });
      break;
    case 'pebbleHit':
      play(e.what === 'boss' || e.what === 'wall' ? 'pebbleTink' : 'pebbleHit', { pan: pan(e.x) });
      break;
    case 'bellRing':
      play('bellRing', { pan: pan(e.x) });
      break;
    case 'bossExposed':
      play(e.on ? 'bellRing' : 'guard', { pan: pan(e.x) });
      break;
    case 'bossLand':
      if (e.heavy) play('bossLand', { pan: pan(e.x) });
      break;
    case 'bossAttack':
      play('bossAttack');
      break;
    case 'shockwave':
      play('shockwave', { pan: pan(e.x) });
      break;
    case 'explode':
      play('explode', { pan: pan(e.x), volume: Math.min(1, 0.5 + e.r / 100) });
      break;
    case 'missile':
      play('missile', { pan: pan(e.x) });
      break;
    case 'throw':
      play('throw', { pan: pan(e.x) });
      break;
    case 'zoomRev':
      play('zoomRev', { pan: pan(e.x) });
      break;
    case 'zoomGo':
      play('zoomGo', { pan: pan(e.x) });
      break;
    case 'spit':
      play('spit', { pan: pan(e.x) });
      break;
    case 'block':
      play('block', { pan: pan(e.x) });
      break;
    case 'guard':
      play('guard', { pan: pan(e.x) });
      break;
    case 'swing':
      play('swing', { pan: pan(e.x) });
      break;
    case 'emberOut':
      play('fizzle', { pan: pan(e.x) });
      break;
    case 'webBurn':
      play('webBurn', { pan: pan(e.x + e.w / 2) });
      break;
    case 'stonePush':
      play('grind', { pan: pan(e.x) });
      break;
    case 'stoneLand':
      play('thud', { pan: pan(e.x) });
      break;
    case 'stoneHome':
      play('respawn', { pan: pan(e.x) });
      break;
    case 'valveTurn':
      play('grind', { pan: pan(e.x), pitch: 1.3 });
      play('splash', { pan: pan(e.x) });
      break;
    case 'bossVanish':
      play('webBurn', { pan: pan(e.x), pitch: 1.4 });
      break;
    case 'sightOff':
      play('eyeShut', { pitch: 0.8 });
      break;
    case 'blockStop':
      play('thud', { pan: pan(e.x), pitch: 1.2 });
      break;
    case 'anchorSet':
      play('thud', { pan: pan(e.x), pitch: 0.6 });
      play('bossLand', { pan: pan(e.x) });
      break;
    case 'anchorLost':
      play('splash', { pan: pan(e.x), pitch: 0.7 });
      break;
    case 'torchLit':
      play('ignite', { pan: pan(e.x), pitch: 0.8 });
      play('checkpoint', { pan: pan(e.x), pitch: 1.1 });
      break;
    case 'eyeShut':
      play('eyeShut', { pan: pan(e.x) });
      break;
    case 'gateShut':
      play('grind', { pan: pan(e.x), pitch: 0.8 });
      break;
    case 'slash':
      play(e.what === 'tangle' ? 'briar' : e.what === 'boss' ? 'pebbleTink' : 'slash', { pan: pan(e.x) });
      break;
    case 'gate':
      play('gate');
      break;
    case 'slip':
      play('slip');
      break;
    case 'crumble':
      play('crumble');
      break;
    case 'barrelSpawn':
      if (Math.abs(pan(e.x)) < 0.8) play('barrelSpawn', { pan: pan(e.x), volume: 0.6 });
      break;
    case 'cheat':
      play('cheat');
      break;
    default:
      return false;
  }
  return true;
}
