import { compile, type Compiled, type SongDef } from '../song';
import { boss, bossPinch } from './boss';
import { caverns } from './caverns';
import { factory } from './factory';
import { grove } from './grove';
import { jungle } from './jungle';
import { bay } from './bay';
import { deep } from './deep';
import { rift } from './rift';
import { marshmallow } from './marshmallow';
import { meadow } from './meadow';
import { peak } from './peak';
import { ridge } from './ridge';
import { title } from './title';
import { victory } from './victory';

export type MusicId = 'title' | 'meadow' | 'ridge' | 'grove' | 'peak' | 'factory' | 'jungle' | 'caverns' | 'marshmallow' | 'bay' | 'deep' | 'rift' | 'boss' | 'bossPinch' | 'victory' | 'restored' | 'finale';

export const SONGS: Record<MusicId, SongDef> = { title, meadow, ridge, grove, peak, factory, jungle, caverns, marshmallow, bay, deep, rift, boss, bossPinch, victory, restored: victory, finale: title };

export const MUSIC_IDS = Object.keys(SONGS) as MusicId[];

const cache = new Map<MusicId, Compiled>();

export function getSong(id: MusicId): Compiled {
  let c = cache.get(id);
  if (!c) {
    c = compile(SONGS[id], id);
    cache.set(id, c);
  }
  return c;
}
