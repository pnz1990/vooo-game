// The story, told in short spoken lines (docs/STORY.md): The World That Forgot Its Song.
//
// The islands are held together by the First Song, the sound of the world beginning. Every island
// grew its own melody from it, and each guardian was the Keeper of their island's song. Everything
// the world forgot (sad things, lonely things, mistakes, promises nobody kept) sank into the
// Memory Rift and became the Hush; one night it rose, and wherever it passed the islands forgot
// their songs and the Keepers forgot themselves. Vooo carries Grandmother Bramble's blue melodica,
// which remembers songs even when the world forgets them; Pip, a tiny Echo of the First Song, hears
// what others cannot. The Hush is not a villain: it is a song nobody finished listening to.
//
// "You don't have to play perfectly. You just have to listen."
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
  /** something the scene does when this line appears (music played in the story) */
  cue?: 'brambleplays' | 'together';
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
    { who: 'pip', text: "Grandmother Bramble's old Acorn Shield! She carried it on her travels, long ago.", mood: 'happy' },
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
    { who: 'vooo', text: "Grandmother's melodica! Blue as the morning, with all thirty-two keys.", mood: 'happy' },
    { who: 'pip', text: 'Pip-pip! It remembers songs, even when the world forgets them.', mood: 'happy' },
    { who: 'vooo', text: "I don't know how to play it." },
    { who: 'pip', text: 'Nobody does, at first. Press E (or Y), and just listen to what it says back.' },
    { who: 'pip', text: 'Every island has an Echo Tablet that keeps its song. There is one near the middle of this one!' },
  ],
};

export const STORY: Record<number, LevelStory> = {
  1: {
    intro: [
      { who: 'bramble', text: 'Vooo. Wake up, little one. A grey wind came last night. It smelt of brambles.' },
      { who: 'bramble', text: 'The Hush. Wherever it passes, the islands forget their songs.', mood: 'sad' },
      { who: 'bramble', text: 'Can you hear it? Berry Island has gone quiet. Even my roots have forgotten the tune.', mood: 'sad' },
      { who: 'bramble', text: 'My old melodica waits in a chest by the lantern, on the way. Take it. I... cannot play it any more.' },
      { who: 'bramble', text: 'And take Pip. Pip is an Echo, born from the first notes of the First Song.' },
      { who: 'pip', text: 'Pip! Pip-pip-pip! (I hear things other people forget!)', mood: 'happy' },
      { who: 'bramble', text: 'Find Jan, at the far end of the island. He was the Keeper of our song.' },
    ],
    before: [{ who: 'strawberry', text: 'Stay back! Everything has gone grey and quiet. I will not be forgotten!', mood: 'angry' }],
    after: [
      { who: 'strawberry', text: 'Vooo? That song... I remember now. I am Jan. I was so scared of being small.', mood: 'happy' },
      { who: 'strawberry', text: 'I was big so I could shelter the little sprouts. Not to frighten them.', mood: 'happy' },
      { who: 'strawberry', text: 'The Hush blew up toward the volcano. Listen for the Triplets: they keep its beat.' },
    ],
  },
  2: {
    intro: [
      { who: 'pip', text: 'Strawblaze Volcano! Its fire used to rumble in time, like a big slow drum.' },
      { who: 'pip', text: 'Now it just roars. The Hush has knocked it off the beat.', mood: 'sad' },
    ],
    before: [
      { who: 'strawberry', name: TRIPLETS, text: 'Faster! Faster! If we slow down, we disappear!', mood: 'angry' },
      { who: 'pip', text: 'They spit seeds! Jump them, or hold Down to raise the Acorn Shield and send them straight back.' },
    ],
    after: [
      { who: 'strawberry', name: TRIPLETS, text: 'We stopped... and we are still here! We remember the Ember Call!', mood: 'happy' },
      { who: 'strawberry', name: TRIPLETS, text: 'We ran its beat around the crater. One, two, rumble! Sorry we kicked so much.', mood: 'happy' },
      { who: 'strawberry', name: TRIPLETS, text: 'The grey wind went up to the cherry blossoms. It left thorns in our shoes.' },
    ],
  },
  3: {
    intro: [
      { who: 'pip', text: 'Cherry Sky. Every year the whole island danced up here. Now nobody remembers the steps.', mood: 'sad' },
      { who: 'pip', text: 'I can feel a treasure chest somewhere up here. Something that can reach far away.' },
      { who: 'pip', text: 'And Vooo... the wind has a sound. Five notes, falling. Then nothing. Did you hear it?' },
    ],
    before: [
      { who: 'cherry', text: 'My crown! The wind took my crown, and my name with it. Who are YOU?', mood: 'angry' },
      { who: 'pip', text: 'That crown guards him from bops. A pebble from the slingshot will knock it right off!' },
    ],
    after: [
      { who: 'cherry', text: 'One, two, three... the Blossom Waltz! I led the first dance. I am Pitt. King Pitt!', mood: 'happy' },
      { who: 'cherry', text: 'I thought the crown was who I was. It was only a hat. The dance was me.', mood: 'happy' },
      { who: 'cherry', text: 'There was a guest in a thorny coat who would not dance. Then came the Hush, and blew on to the factory.' },
    ],
  },
  4: {
    intro: [
      { who: 'pip', text: 'The belts are running, but nobody remembers what for.', mood: 'sad' },
      { who: 'pip', text: 'Seals and fuses everywhere. Look for switches, and listen: machines have songs too.' },
    ],
    before: [
      { who: 'banana', text: 'PRODUCTION MUST CONTINUE. INTRUDER DETECTED. INTRUDER WILL BE PACKED.', mood: 'angry' },
      { who: 'pip', text: 'His peel is like armour. Get close and split it with the Thorn Sword, then bop him!' },
    ],
    after: [
      { who: 'banana', text: 'Oh. That march. We whistled it every morning. We made things FOR people.', mood: 'happy' },
      { who: 'banana', text: 'I used to bake banana bread for the whole island. I think I will again.', mood: 'happy' },
      { who: 'banana', text: 'The Hush went down into the jungle. The old temple shut itself tight.' },
    ],
  },
  5: {
    intro: [
      { who: 'pip', text: 'The jungle temple is silent. It used to have a heartbeat: a drum under the vines.' },
      { who: 'pip', text: 'Somewhere inside are the Wind Boots. With those, every high place we passed is in reach!', mood: 'happy' },
    ],
    before: [
      { who: 'grape', text: 'GRAAAPE! Too big... too loud... I cannot hear the drum!', mood: 'angry' },
      { who: 'pip', text: 'When it climbs the wall, jump three times to reach its head. Or wait: it has to come down sometime!' },
    ],
    after: [
      { who: 'grape', text: 'There it is. Boom... ba-boom. The Vine Drum. I can sleep again.', mood: 'happy' },
      { who: 'grape', text: 'I remember the whole jungle singing along. Thank you, little drummer.', mood: 'happy' },
      { who: 'grape', text: 'The Hush fell into the caves under the pastel cliffs. The crystals live there.' },
    ],
  },
  6: {
    intro: [
      { who: 'pip', text: 'Listen... The crystals used to sing together down here, each one a different voice.', mood: 'sad' },
      { who: 'pip', text: 'Now each one only hums alone. And under them all... those five falling notes again.', mood: 'sad' },
    ],
    before: [
      { who: 'floof', text: 'Halt! None shall pass! I forget why... but NONE SHALL PASS!', mood: 'angry' },
      { who: 'pip', text: 'That helmet is too hard to bop. When he melts into the fog, watch for sparkles: he lands there, dizzy!' },
    ],
    after: [
      { who: 'floof', text: 'The Lantern Lullaby! I kept the lanterns that kept it alight. Sir Floofalot, at your service!', mood: 'happy' },
      { who: 'floof', text: 'Hear that? The crystals are singing together again. Forgive me, I was guarding nothing at all.', mood: 'happy' },
      { who: 'floof', text: 'The Hush rose to the mountain peaks. Nobody lives up there. You will be alone.' },
    ],
  },
  7: {
    intro: [
      { who: 'pip', text: 'No Keeper on this mountain. Just the climb, and everything you have learned.' },
      { who: 'pip', text: 'And me! Pip-pip! We can do it.', mood: 'happy' },
    ],
    outro: [
      { who: 'pip', text: 'Look! From the top you can see every island. And you can hear them, singing again.', mood: 'happy' },
      { who: 'pip', text: 'Wait. Those five falling notes. I can hear where they go now: down, into the sea.' },
      { who: 'vooo', text: 'It always stops before the end.' },
      { who: 'pip', text: 'Like a song somebody stopped listening to.', mood: 'sad' },
    ],
  },
  8: {
    intro: [{ who: 'pip', text: 'Bubble Bottom Bay. The tide used to come and go like breathing. Now it only floods. Hold on to that bubble!' }],
    before: [
      { who: 'sponge', text: 'My palace! My sea! I cannot remember how to call the tide back!', mood: 'angry' },
      { who: 'pip', text: 'He is soaked right through: bops just sink in. Turn a drain valve to wring him out!' },
    ],
    after: [
      { who: 'sponge', text: 'In... and out. The Tide Song. I used to hum it to the whole sea.', mood: 'happy' },
      { who: 'sponge', text: 'Oh dear. I flooded my own home. How embarrassing. Thank you for not laughing.', mood: 'happy' },
      { who: 'sponge', text: 'The Hush sank into the Deep, child. The very bottom of the world.' },
    ],
  },
  9: {
    intro: [
      { who: 'pip', text: 'It is so dark. Stay close to my light.', mood: 'sad' },
      { who: 'pip', text: 'The Hush is strongest here. Those five notes are everywhere, like someone humming alone.', mood: 'sad' },
    ],
    before: [
      { who: 'shark', text: '...', mood: 'angry' },
      { who: 'pip', text: 'Its skin is like stone. Make it charge into the wall, then bop it while it reels!', mood: 'sad' },
    ],
    after: [
      { who: 'shark', text: 'The Hymn of the Deep. A promise: to guard the way to where all memories rest.', mood: 'sad' },
      { who: 'shark', text: 'I kept the promise, and forgot what it was for. The Rift is below us.' },
      { who: 'shark', text: 'Go, small one. Listen for all of us.' },
    ],
  },
  10: {
    intro: [
      { who: 'pip', text: 'The Memory Rift. Every song the world ever sang ends up here.' },
      { who: 'pip', text: 'Even the ones nobody wanted to hear.', mood: 'sad' },
    ],
    outro: [
      { who: 'pip', text: 'Vooo. The Hush is here. It is not attacking. It is... humming.' },
      { who: 'vooo', text: 'The five falling notes. It has been humming them the whole way.' },
      { who: 'pip', text: 'Everything the world forgot. The sad things. The lonely things. The mistakes.', mood: 'sad' },
      { who: 'vooo', text: 'It never gets to the last note.' },
      { who: 'pip', text: 'Nobody ever listened long enough.', mood: 'sad' },
      { who: 'vooo', text: 'Then I will.' },
    ],
  },
};

/** At an Echo Tablet's vision, the first time: Pip on the five falling notes, understanding more each world. */
export const VISION_PIP: Record<number, string> = {
  1: 'Pip? (a small, puzzled chirp)',
  2: 'Those notes again, at the end. They never finish.',
  3: 'Five notes, falling. Like someone stopped halfway.',
  4: 'The sound follows the Hush everywhere it goes.',
  5: 'Every vision ends with it. As if the Hush is trying to say something.',
  6: 'It is so sad, that tune. Nobody ever sings it back.',
  7: 'Up here it sounds lonely, more than frightening.',
  8: 'It is louder now. We are getting close.',
  9: 'It is all around us. Like someone humming in the dark, all alone.',
  10: 'Every song, and the five falling notes. They belong together. I can hear it now.',
};

/** After the finale on the Shore of Light, as the colours come back. */
export const AFTER_FINALE: Line[] = [
  { who: 'pip', text: 'Look, Vooo. The grey is turning into colours.', mood: 'happy' },
  { who: 'vooo', text: 'It did not go away. It just... got to finish.', mood: 'happy' },
  { who: 'pip', text: 'Pip-pip! Let us go home.', mood: 'happy' },
];

/** Back on Berry Island, under the old tree. */
export const ENDING: Line[] = [
  { who: 'bramble', text: 'That melody... I have not heard it in a very long time.' },
  { who: 'bramble', text: 'I stopped playing when the songs began to hurt. I thought forgetting would make it better.', mood: 'sad' },
  { who: 'vooo', text: 'The Hush only wanted to be heard. Even the sad parts.' },
  { who: 'bramble', text: '...May I?', cue: 'brambleplays' },
  { who: 'vooo', text: '(Vooo lifts the melodica, and plays along.)', cue: 'together', mood: 'happy' },
  { who: 'bramble', text: 'You found all the songs.', mood: 'happy' },
  { who: 'vooo', text: 'Not all of them.' },
  { who: 'bramble', text: 'What do you mean?' },
  { who: 'vooo', text: 'I think there are still more to make.', mood: 'happy' },
  { who: 'bramble', text: 'Then we have a lot of music ahead of us.', mood: 'happy' },
];

/** The closing lines over the last painting, after everything. */
export const CLOSING: string[] = [
  'The islands remember their songs again,',
  'the happy ones, and the sad ones too.',
  'Every Keeper sings, and the Hush has a voice.',
  'Every evening, Grandmother Bramble plays again.',
  "You don't have to play perfectly. You just have to listen.",
  'Thank you for playing.',
];
