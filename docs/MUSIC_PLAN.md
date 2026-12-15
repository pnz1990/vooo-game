# Music plan: procedural orchestra and the melodica (Dec 2026)

## Audit (what exists)

- `src/audio`: everything synthesized with Web Audio, no files or libraries. A sample bank renders
  notes ahead of time (Karplus-Strong plucks, modal bars, drums), plus live oscillator synths, FM
  bells, a convolution reverb and a section/pattern song format (`music/song.ts`). There are 15
  hand-written, pop-styled tracks: marimba, ukulele, drum kit. None of it is orchestral.
- The game picks a track by level theme (`THEME_MUSIC` in `game.ts`), plus `boss`, `bossPinch`,
  `victory` and `title`.
- Bosses: levels 1-6, 8 and 9 each end in an arena. Level 7 (Marshmallow Mountains) and level 10
  (Memory Rift) have none.
- Items: `Abilities` flags found in treasure chests (shield, slingshot, sword, Wind Boots, bubble).
  They are saved and shown on the map card.
- Input: keyboard, touch and gamepad come together in one `InputFrame` per step. Menus use
  `Action`s.
- The sim is deterministic. Bot tapes replay recorded inputs, so anything that gates progress has
  to be reachable from the sim.

## Architecture

```
src/audio/orchestra/      instruments: one synthesis method per family, rendered off-thread
  render-worker.ts        Web Worker: renders note buffers (Float32) without blocking frames
  instruments/*.ts        per-instrument models (see below)
  hall.ts                 seating plan, early reflections, synthesized stereo hall impulse
  player.ts               schedules notes on the AudioContext (look-ahead), articulations, dynamics
src/audio/compose/        the composer: one canonical theme per level, developed procedurally
  motifs.ts               the 10 melodica songs: the canonical source for every use of a song
  harmony.ts              progressions, voice leading, counterpoint, cadences
  arrange.ts              orchestration plan: who plays which line, doublings, dynamics curve
  scores/*.ts             per-level identity: theme, mode, tempo, palette, form, seed
src/music/melodica/       the gameplay instrument
  songs.ts                re-exports motifs: note, octave, duration, tolerance, key positions
  keyboard.ts             32-key layout (F3..C6): white/black key geometry for the UI
  validate.ts             one validator shared by buttons and the microphone
  mic-worklet.ts          AudioWorklet: YIN pitch detection on the audio thread
  pitch.ts                YIN plus a McLeod fallback, confidence, stability, note on/off
  ui.ts                   the melodica overlay, tablet discovery and the five learning modes
```

## Instrument synthesis (the technique chosen per family)

| family | technique | why |
|---|---|---|
| violin, viola, cello, bass (sections) | additive sawtooth-like partials through a bowed-body formant bank, bow noise, delayed vibrato, 3-6 detuned players per section | warmth, and an ensemble rather than one oscillator |
| harp | Karplus-Strong (already in the bank) with a soundboard | plucks are what KS does best |
| flute, piccolo | mostly-sine additive plus band-passed breath noise and a chiff | an airy tone |
| oboe | additive with nasal formants (~1.1 and 2.8 kHz) | a double reed |
| clarinet | odd-harmonic additive below the break | the hollow chalumeau |
| bassoon | additive with formants at ~500 Hz | |
| horn, trumpet, trombone, tuba | additive with brightness that follows dynamics (soft = dark, loud = brassy), a lip-buzz attack, pitch scoop | soft brass is not just quieter brass |
| timpani, bells, chimes, celesta, glockenspiel | modal resonators and FM (some exist) | inharmonic strikes |
| bass drum, snare, cymbals | noise excitation through modal and filter banks | |
| choir ("aah") | additive through vowel formants, many slightly detuned voices | |

Each note is rendered once per instrument, pitch, articulation (sustained, staccato or pizzicato)
and dynamic (p or f), off the main thread, and cached. Playback adds the release, swells and
crossfades between dynamics.

## Composition

Each level's score is authored as identity, then developed by rules:
- an **identity**: the level's melodica song (its motif), a longer main theme built on it, a mode,
  a tempo, an instrument palette and a form (intro, A, B, development, climax, return);
- the **composer**: voice-led chords (smooth, common tones kept), a counter-melody by
  constrained choice (consonant on strong beats, contrary motion), bass lines, and inner voices;
- the **arranger**: the theme is passed between families (woodwind states it, strings answer, brass
  reinforces it at the climax). Dynamics are shaped across each section.
- Seeds make every score repeatable. Weighted choices never run without musical rules.
- Boss music reuses the level's theme in a minor, driving arrangement. The finale (the Memory Rift)
  weaves all the learned songs together.

## Melodica gameplay

- **Melodica:** a chest in level 1 before the midpoint. It's a new `Abilities.melodica`, saved,
  and opened with **E** (gamepad Y, a touch button).
- **Song tablet:** an ancient inscription in each level, around the middle. It teaches the song:
  it is demonstrated, then shown on a 32-key keyboard with note names and a simple staff.
- **Songs:** 5-8 notes, white keys, near middle C (C4-G5), small steps, simple rhythm. All within
  a 32-key melodica (F3-C6).
- **Song gate:** in each boss level, a song gate before the arena. It opens when the level's song
  is performed, with runes lighting note by note. In the sim it is a stone gate opened by a
  `songPlayed` event. The bot tapes perform the song at the gate.
- **Input:** the computer row A S D F G H J K (and W E T Y U for black keys), on-screen keys
  (tap or click), or the arrows to choose a key and Jump to play it. The microphone is optional
  and can be switched on at any time, with a calibration step.
- **Learning modes:** A demonstration, B guided (the next key glows), C follow the melody (scrolling
  timeline), D independent, E gate performance. Wrong notes show the right key and never punish.
- **Microphone:** `getUserMedia` then an AudioWorklet running YIN (it finds the fundamental even
  when an upper harmonic is louder). Confidence and RMS gates, ±45-cent tolerance, note-on after
  ~70 ms of steady pitch, note-off on a drop or a change (so a held note counts once and a repeated
  note counts again), and a noise floor learned in calibration. No audio is stored.

## Status (2026-12-15): built

- **Orchestra in game:** `src/audio/orchestra/` (instruments, hall, a Web Worker that renders 1 s
  blocks, `OrchestraTrack` scheduling ~4 s ahead), composed by `src/audio/compose/`
  (one genre plan per world, a title theme, boss and pinch arrangements, the victory theme). The
  old sequencer stays as the fallback wherever there is no Worker.
- **Songs:** `src/audio/compose/songs.ts` is the one definition. It holds 10 songs, each a short
  rhythmic cell in its own mode and meter, and each with a different first four notes.
- **Melodica:** a chest in Berry Island by the lantern before the tablet. **E** or gamepad **Y**,
  or the 🎵 HUD button, opens `src/music/melodica/panel.ts`, and the world holds still while it is open.
- **Tablets:** in every world, by the lantern nearest the middle (`songFeatures` in
  `src/sim/levels/index.ts`). They teach in four modes: Listen, Step by step, Play along and On my own.
  Each mode finished earns a star, saved in `save.songs` as bit flags.
- **Song gates:** in worlds 1-6, 8 and 9, before the arena. The deep levels place theirs in the
  builders, with a rock lintel so they cannot be swum over. Performing the song sets `InputFrame.song`,
  which opens the gate in the sim. Tapes carry it as mask bit 32, and the solver has a "play the
  song" macro at a gate. After two slips the gate offers **Show me** (guided mode). It also opens
  without the melodica item, so the song can never soft-lock the game.
- **Song Book:** in the pause menu. It lists the learned songs with their stars, and any of them
  can be practised from there.
- **Microphone:** opt-in from the panel. A worklet (`mic-worklet.ts`) decimates the input and runs
  YIN off the main thread. Calibration (room noise, then one held note) is saved in `save.mic`.
  Only pitch frames ever leave the worklet; no audio is kept.
- **Tests:** `tests/unit/pitch.test.ts`, `melodica-lesson.test.ts` and `song-gate.test.ts`.

## Order of work (prototypes first)

1. **A:** the orchestral engine plus the level 1 score; WAV demos for the user to listen to.
2. **B:** pitch detection, tested on synthesized melodica tones (harmonics, breath noise,
   detuning, weak fundamental), then microphone calibration in the browser.
3. **C:** the melodica item, the level 1 tablet and the learning modes.
4. **D:** the level 1 song gate, end to end (buttons and microphone), the bot tape included.
5. Then scores, songs, tablets and gates for levels 2-10, boss and finale arrangements, and
   audio demos for every level.
