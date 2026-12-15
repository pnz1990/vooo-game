// The story, told in short spoken lines (docs/GAME_PLAN.md, "The story"). The islands are held
// together by memories; a grey forgetting called the Hush blows out of the Memory Rift and makes
// each island's guardian forget who they are. Vooo reaches each one through their fear, and when
// the fight ends they remember, thank him, and point the way on.
//
// Lines are short (one breath each) so a young player reads them; every scene can be skipped.
import type { BossKind, ItemId } from '../sim/types';

export type Speaker = 'vooo' | 'pip' | 'bramble' | BossKind;
export type Mood = 'calm' | 'happy' | 'angry' | 'sad';

export interface Line {
  who: Speaker;
  text: string;
  mood?: Mood;
  /** a name other than the speaker's own (the Triplets share the strawberry's body) */
  name?: string;
}

export interface LevelStory {
  /** played when the level starts (the first time only) */
  intro: Line[];
  /** the guardian, as the fight begins: frightened and forgetful */
  before?: Line[];
  /** the guardian, remembering, as the fight ends */
  after?: Line[];
  /** at the end of a level without a guardian */
  outro?: Line[];
}

export const NAMES: Record<Speaker, string> = {
  vooo: 'Vooo',
  pip: 'Pip',
  bramble: 'Grandmother Bramble',
  strawberry: 'Jan',
  cherry: 'Cherry King Pitt',
  banana: 'Bannamageddon',
  grape: 'Grapezilla',
  floof: 'Sir Floofalot',
  sponge: 'King Neptune Sponge',
  shark: 'The Great White',
};

/** The Triplets share the strawberry body but have their own name. */
export const TRIPLETS = 'The Speedy Triplets';

/** What Pip and Vooo say when a piece of equipment is found (once per adventure). */
export const ITEM_STORY: Record<ItemId, Line[]> = {
  shield: [
    { who: 'pip', text: "Grandmother Bramble's old Acorn Shield! She said it would turn up when you needed it.", mood: 'happy' },
    { who: 'pip', text: 'Face the pea pods and hold Down to raise it: their peas bounce right back at them.' },
  ],
  slingshot: [
    { who: 'vooo', text: 'A slingshot! Now the things up high can be reached from down here.', mood: 'happy' },
    { who: 'pip', text: 'It aims all by itself. Those silver bells look like they want ringing...' },
  ],
  sword: [
    { who: 'pip', text: 'A Thorn Sword, grown from the briars themselves. Briars always let it through!', mood: 'happy' },
    { who: 'vooo', text: 'The thorn tangles! There was treasure caged in them all the way here.' },
    { who: 'pip', text: 'Get up close and press Action to swing. Far away, the slingshot still fires.' },
  ],
  windBoots: [
    { who: 'vooo', text: 'The Wind Boots! They feel like standing on a breeze.', mood: 'happy' },
    { who: 'pip', text: 'Three jumps now. Remember those ledges that were too high? We can go back!' },
  ],
  bubble: [
    { who: 'pip', text: 'A bubble of the deep sea. It will take a hit for you, and the lanterns fill it again.', mood: 'happy' },
  ],
  melodica: [
    { who: 'vooo', text: 'A melodica! Grandmother Bramble used to play one on the porch.', mood: 'happy' },
    { who: 'pip', text: 'Blow into the tube and press the keys. Press E (or Y) to play it any time!' },
    { who: 'pip', text: 'The old song tablets on these islands each teach a song. Let us find one!' },
  ],
};

export const STORY: Record<number, LevelStory> = {
  1: {
    intro: [
      { who: 'bramble', text: 'Vooo. Wake up, little one. A grey wind blew in last night.' },
      { who: 'bramble', text: 'It is called the Hush. Wherever it passes, the islands forget themselves.', mood: 'sad' },
      { who: 'bramble', text: 'It is in my roots already. Find Jan at the far end of the island. He will know where it came from.' },
      { who: 'pip', text: 'And I am Pip! I glow when something is worth a look. Let us go!', mood: 'happy' },
    ],
    before: [{ who: 'strawberry', text: 'Stay back! Everything has gone grey and quiet. I will not be forgotten!', mood: 'angry' }],
    after: [
      { who: 'strawberry', text: 'Vooo? Oh... I remember now. I am Jan. I was so scared of being small.', mood: 'happy' },
      { who: 'strawberry', text: 'The Hush blew up toward the volcano. The Triplets will have seen it pass.' },
    ],
  },
  2: {
    intro: [{ who: 'pip', text: 'Strawblaze Volcano! It has never been this angry. The Hush is stirring up the fire.' }],
    before: [
      { who: 'strawberry', name: TRIPLETS, text: 'Faster! Faster! If we stop running, we will forget!', mood: 'angry' },
      { who: 'pip', text: 'They spit seeds! Jump them, or hold Down to raise the Acorn Shield and send them straight back.' },
    ],
    after: [
      { who: 'strawberry', name: TRIPLETS, text: 'We remember! The fastest berries in the world. Sorry we kicked so much.', mood: 'happy' },
      { who: 'strawberry', name: TRIPLETS, text: 'The grey wind went up into the sky, toward the cherry blossoms.' },
    ],
  },
  3: {
    intro: [
      { who: 'pip', text: 'Cherry Sky! The king lives at the top of the great tree.' },
      { who: 'pip', text: 'I can feel a treasure chest somewhere up here. Something that can reach far away.' },
    ],
    before: [
      { who: 'cherry', text: 'My crown! The wind took my crown, and my name with it. Who are YOU?', mood: 'angry' },
      { who: 'pip', text: 'That crown guards him from bops. A pebble from the slingshot will knock it right off!' },
    ],
    after: [
      { who: 'cherry', text: 'Pitt! I am Cherry King Pitt. Thank you, small hero.', mood: 'happy' },
      { who: 'cherry', text: 'The Hush blew east, over the factory chimneys. Nobody has seen the workers since.' },
    ],
  },
  4: {
    intro: [{ who: 'pip', text: 'The belts are running, but nobody is at the wheel. Seals and fuses everywhere. Look for switches.' }],
    before: [
      { who: 'banana', text: 'PRODUCTION MUST CONTINUE. INTRUDER DETECTED. INTRUDER WILL BE PACKED.', mood: 'angry' },
      { who: 'pip', text: 'His peel is like armour. Get close and split it with the Thorn Sword, then bop him!' },
    ],
    after: [
      { who: 'banana', text: 'Oh. I used to bake banana bread for the whole island. I forgot that.', mood: 'happy' },
      { who: 'banana', text: 'The Hush went down into the jungle. The old temple shut itself tight.' },
    ],
  },
  5: {
    intro: [
      { who: 'pip', text: 'The temple under the vines has sealed itself. Somewhere inside are the Wind Boots.' },
      { who: 'pip', text: 'With those, you could jump three times! Every high place we passed... we could go back.', mood: 'happy' },
    ],
    before: [
      { who: 'grape', text: 'GRAAAPE! Too big... too loud... cannot think!', mood: 'angry' },
      { who: 'pip', text: 'When it climbs the wall, jump three times to reach its head. Or wait: it has to come down sometime!' },
    ],
    after: [
      { who: 'grape', text: 'Thank you, little one. I remember the jungle singing to me.', mood: 'happy' },
      { who: 'grape', text: 'The Hush fell into the caves under the pastel cliffs. The crystals live there.' },
    ],
  },
  6: {
    intro: [{ who: 'pip', text: 'Listen... nothing. The crystals used to sing down here. The Hush is close.', mood: 'sad' }],
    before: [
      { who: 'floof', text: 'Halt! None shall pass! I forget why... but NONE SHALL PASS!', mood: 'angry' },
      { who: 'pip', text: 'That helmet is too hard to bop. When he melts into the fog, watch for sparkles: he lands there, dizzy!' },
    ],
    after: [
      { who: 'floof', text: 'Sir Floofalot, at your service! Forgive me, I was guarding nothing at all.', mood: 'happy' },
      { who: 'floof', text: 'The Hush rose to the mountain peaks. Nobody lives up there. You will be alone.' },
    ],
  },
  7: {
    intro: [{ who: 'pip', text: 'No guardian on this mountain. Just the climb, and you. And me! We can do it.' }],
    outro: [
      { who: 'pip', text: 'Look! From the top you can see the whole world.', mood: 'happy' },
      { who: 'pip', text: 'There, the grey is sinking into the sea. The Hush is going down, to the bottom.' },
    ],
  },
  8: {
    intro: [{ who: 'pip', text: 'Bubble Bottom Bay. The sea king lives in the shell palace. Hold on to that bubble!' }],
    before: [
      { who: 'sponge', text: 'My palace! My sea! It is all draining away from me!', mood: 'angry' },
      { who: 'pip', text: 'He is soaked right through: bops just sink in. Turn a drain valve to wring him out!' },
    ],
    after: [
      { who: 'sponge', text: 'Oh dear. I flooded my own home. How embarrassing.', mood: 'happy' },
      { who: 'sponge', text: 'The Hush sank into the Deep, child. The very bottom of the world.' },
    ],
  },
  9: {
    intro: [{ who: 'pip', text: 'It is so dark. Stay close to my light. Something big is down here.', mood: 'sad' }],
    before: [
      { who: 'shark', text: '...', mood: 'angry' },
      { who: 'pip', text: 'Its skin is like stone. Make it charge into the wall, then bop it while it reels!', mood: 'sad' },
    ],
    after: [
      { who: 'shark', text: 'I was guarding the way down. I forgot what I was guarding it from.', mood: 'sad' },
      { who: 'shark', text: 'The Rift is below us. Go. Remember for all of us.' },
    ],
  },
  10: {
    intro: [
      { who: 'pip', text: 'The Memory Rift. Everything that ever happened is kept here.' },
      { who: 'pip', text: 'The Hush is not a monster, Vooo. It is everything the world forgot. Let us remember it.' },
    ],
    outro: [
      { who: 'bramble', text: 'You did not fight the Hush. You remembered. That was all it ever wanted.', mood: 'happy' },
      { who: 'pip', text: 'Look, Vooo. Every island is blooming again.', mood: 'happy' },
    ],
  },
};
