# goal.txt audit

Every requirement in `goal.txt`, checked one by one against the game. Each row says where it lives
and what proves it. **Unit** = Vitest (`tests/unit`), **e2e** = Playwright in a real browser
(`tests/e2e`), **tape** = a solver-recorded play-through of the whole level that must finish in
both the simulation and the browser (`tests/bot/tapes`, `tests/e2e/tapes.spec.ts`), **live** =
`scripts/live-check.mjs` playing every tape on the deployed site.

Status: ✅ done and proven · 🟡 done, with the limits noted · ❌ not done.

Gaps found during this audit and fixed as part of it are marked *(fixed in audit)*.

## 1. Project vision

| Requirement | Status | Where / proof |
|---|---|---|
| 2.5D platform adventure: Mario platforming + Zelda progression + Ori-like visuals | ✅ | The sections below |
| Original game, not a clone | ✅ | Original names, characters and music. OoT ideas are used as mechanics only (heart containers, chests, temple puzzles), with original art and names |
| Zelda influence recognisable (progression, rewards, music, exploration) | ✅ | Heart Containers, royal chests with item fanfare, temple puzzles in each level (`docs/GAME_PLAN.md`), overworld |
| Vooo's established design preserved | ✅ | `src/render/art/hero.ts`, matched to the user's concept sheets |

## 2. No external assets

| Requirement | Status | Where / proof |
|---|---|---|
| No models, sprites, textures, audio or animation files | ✅ | `dist/` holds only JS, HTML, CSS, `sw.js` and JSON. Every picture is painted on canvas in `src/render/art/*`, every sound is synthesized in `src/audio/*` |
| No remote URLs or CDNs | ✅ | No `http(s)://` references in `src/` or `index.html` |
| Works offline, needs no network | ✅ *(fixed in audit)* | `public/sw.js`, a network-first service worker. e2e: "once opened, the game reloads and plays with no network at all" |
| Reusable procedural asset library, deterministic seeds | ✅ | `src/render/paint.ts`, `art/cel.ts`, the texture cache, seeded RNG in `src/sim/rng.ts` |
| Hand-authored levels (randomness only for visual variety) | ✅ | `src/sim/levels/level1..10.ts` are hand-built with the builder. Decor scatter is seeded |

## 3. Visual direction

| Requirement | Status | Where / proof |
|---|---|---|
| Painterly, luminous, layered, organic | ✅ | Painted backdrops (`art/vista-*.ts`, `art/scenes.ts`), cel shading with brush texture (`art/cel.ts`). Reviewed by screenshots of every level against the brief, following goal.txt's own loop (list the five biggest weaknesses, fix them, look again). The 2026-12-13 pass fixed: cave walls that read as paving (L2, L3), the ruled temple brick grid (L5), cave light with no falloff toward the roof, and the near-black Midnight Caves (L9 now has cyan plankton glow). Taste stays the user's final call |
| Orthographic camera, X/Y gameplay, Z for layers, parallax | ✅ | `src/render/renderer.ts`, `backdrop.ts`. e2e "every backdrop layer tiles seamlessly" |
| Six layers: sky, far, mid, gameplay, foreground, post | ✅ | `backdrop.ts` (sky, far, mid), `level-view.ts` (gameplay), `art/foreground.ts`, bloom and grade in `renderer.ts` |
| Foreground never hurts readability | ✅ | The foreground is a soft framing strip at the screen edge (`backdrop.ts`), at 78% opacity, outside the play line. e2e "no decor sprite is clipped by its canvas" |
| Living world: sway, pollen, fireflies, water, clouds | ✅ | `level-view.ts` swayers, `particles.ts` ambient, water and waterfalls in `level-view.ts` |
| Proximity-reactive flowers | ✅ *(fixed in audit)* | `src/render/brush.ts`: plants lean away from Vooo and spring back. Unit `brush.test.ts`, e2e "grass and flowers notice Vooo" |
| A unique look per biome | ✅ | Ten separate vista painters and themes. Screenshots of every level in `docs/` reviews |

## 4. Gameplay

| Requirement | Status | Where / proof |
|---|---|---|
| Acceleration, momentum, variable jump height | ✅ | `src/sim/player.ts`, `constants.ts` (`gravityUpCut`). Unit `physics.test.ts` |
| Coyote time, jump buffering | ✅ | Unit: "coyote time allows a jump just after walking off a ledge", "jump buffering: pressing just before landing still jumps" |
| Double and triple jump | ✅ | Unit: "double jump adds height once", "the triple jump reaches higher than the double jump" |
| Stomping, collectibles, moving platforms, breakables, checkpoints | ✅ | `interactions.ts`, movers and crumbling blocks in levels 2–7, lanterns. Unit gameplay and placement tests |
| Hidden areas and secrets | ✅ | Star Seeds off the main path, with Pip glowing near them. e2e "Pip ... leans toward a Star Seed that is near" |
| Dedicated controller with explicit collision boxes | ✅ | `src/sim/collision.ts`, a fixed-step sim separate from rendering |
| Zelda progression built into level design | ✅ | Items gate routes (sword briars, slingshot bells, Wind Boots walls). Unit `reach.test.ts`, `levels.test.ts` |

## 5. Health

| Requirement | Status | Where / proof |
|---|---|---|
| 3 hearts at the start | ✅ | Unit "VOOO starts with three full heart containers", "a new adventure: 3 hearts..." |
| Each boss gives a Heart Container; max health persists | ✅ | Unit "a defeated boss leaves a Heart Container", "saved heart containers carry into a level". e2e flow |
| No container without a boss | ✅ | Unit "levels without a boss never give a Heart Container" |
| Small hearts refill, never past the max; at full they turn into points | ✅ | Unit "a small heart refills one missing heart", "a small heart never goes past the containers" |
| HUD shows real hearts (no x3 counter), with damage feedback | ✅ | `src/game/hearts-hud.ts`. e2e "the HUD shows real hearts". Hurt sound, flash and haptics |

## 6. Equipment and chests

| Requirement | Status | Where / proof |
|---|---|---|
| Slingshot: distant switches, bells, targets | ✅ | `items.ts`. Bells in L3, eye switches. Unit slingshot tests. Tape uses it |
| Wind Boots: triple jump, with a visible burst | ✅ | Sunken Temple of L5. Unit "a double jump cannot clear a 300 high wall, a triple jump can" |
| Protection Bubble: absorbs one hit, then pops | ✅ | Unit "the bubble absorbs one hit, then pops" |
| Chest sequence: approach, **prompt**, animation, light, item raised, melody, name and text, unlock | ✅ *(prompt fixed in audit)* | Prompt bubble (`paintChestPrompt`), lid animation and rays (`level-view.ts`), `itemGet` fanfare, `itemBanner`. Unit "walking up to a chest shows its Open prompt", e2e "a treasure chest: walking up to it pops up an Open prompt" |
| Items before the levels that need them; "come back later" spots | ✅ | Unit `reach.test.ts`. e2e "a come back later spot says so" |
| Extra OoT-style gear (from the user's playtest feedback) | ✅ | Acorn Shield, Thorn Sword. e2e for both |

## 7. Overworld and title

| Requirement | Status | Where / proof |
|---|---|---|
| Bird's-eye world map with ten biomes, one cohesive world | ✅ | `src/overworld/*`. e2e "boots to the title over the living world map" |
| Vooo walks paths between nodes; position persists | ✅ | e2e "Vooo walks the map path to an opened world, and the map remembers where he stands" |
| Locked worlds visible but not selectable; completing unlocks the next | ✅ | e2e "only Berry Island is open at first, locked worlds refuse", "completing a level opens the next world" |
| Shows completed worlds and rewards | ✅ | Map hearts and item badges (`.map-hearts`). e2e mobile map |
| Title over the map, with settings | ✅ | e2e "the title shows the painted vista...", settings persist |

## 8. Audio

| Requirement | Status | Where / proof |
|---|---|---|
| Original Web Audio music, OoT-like instrumentation | ✅ | `src/audio/music/tracks/*`: ocarina, flute, bells, plucks, pads |
| Themes for title, every biome, boss, victory, Memory Rift | ✅ | 15 tracks in `tracks/index.ts`. Unit "every track exists and compiles" |
| Chest and item jingles | ✅ | `chestOpen`, `itemGet` (harp sweep and fanfare), `heartContainer` |
| Boss music: more intense, with **phase transitions** | ✅ *(phase fixed in audit)* | `boss` and `bossPinch` (faster, full band) at half health. Unit "past half health ... crossfades", e2e "music and sound effects really play" |
| Every listed sound effect | ✅ | Unit "every Sfx name has a recipe". e2e confirms real output on the mix |

## 9. The ten levels: names, enemies, bosses, mechanics

| Level | Enemies | Boss / finale | Status |
|---|---|---|---|
| 1 Berry Island | Strawbites | Jan the Giant Strawberry → 4 hearts | ✅ tape, live |
| 2 Strawblaze Volcano | Strawberry Zoomers (fast, fiery: rev tell, then a 3x burst) | Speedy Strawberry Triplets | ✅ *(Zoomers fixed in audit: before, they were plain Strawbites)* |
| 3 Cherry Sky Showdown | Cherry Bombs | Cherry King Pitt | ✅ |
| 4 Banana Factory Mayhem | Banana Patrol | Bannamageddon | ✅ |
| 5 Grape Jungle | Grape Grumblers | Grapezilla | ✅ |
| 6 Cotton Candy Caverns | LolliHoppers, Cotton Candy Clouds | Sir Floofalot | ✅ |
| 7 Marshmallow Mountains | Jumping Mallos | No boss: the summit climb | ✅ Unit "level 7 is a bossless climb" |
| 8 Bubble Bottom Bay | Ocean creatures | King Neptune Sponge | ✅ swimming physics, the Deep Seal puzzle |
| 9 Challenger Deep | Anglerfish, jellyfish, sniper shrimp | Abyssal Great White Shark | ✅ darkness, true sight |
| 10 The Memory Rift | All past enemies and bosses, as friends | No combat | ✅ Unit "there is no combat: every creature is a friend" |

Every level has a tape that finishes in the simulation and in the browser (e2e `tapes.spec.ts`)
and on the live site (`live-check.mjs`).

## 10–12. Bosses, bossless finales, story

| Requirement | Status | Where / proof |
|---|---|---|
| Each boss: idle, move, telegraph, attack pattern, weak window, phases, defeat | ✅ | `src/sim/bosses/*`, one file per guardian with its own trick. Unit `guardians.test.ts`. Tapes beat every boss |
| Fair and learnable | ✅ | Measured, not assumed: `tests/unit/fairness.test.ts` stands Vooo still across every arena for 40 s and times the warning before every hit. Each thrown thing, blast, shockwave, charge and leap gives at least 0.5 s from its tell, about twice human reaction time; the test fails under 0.35–0.45 s. Every guardian is also beaten by tapes in the browser and on the live site |
| Bossless finale is a deliberate milestone, no container | ✅ | L7 summit, unit test above |
| Environmental story, short interactions, Acts I–IV | ✅ | Grandmother Bramble and Pip (`src/game/story.ts`). e2e "the story ... the scene plays once", "a guardian speaks before the fight" |
| Memory Rift: callbacks, memories instead of points, emotional ending | ✅ | Level 10 memories and cameos. e2e "the Memory Rift ends the journey with its closing lines" |

## 13–14. Architecture and performance

| Requirement | Status | Where / proof |
|---|---|---|
| Rendering, sim, audio, overworld kept apart | ✅ | `src/sim` (no three.js), `src/render`, `src/audio`, `src/overworld`, `src/game` |
| No monolithic file | ✅ | `game.ts` (1.1k lines) only orchestrates screens, the loop and stateful events. Sound-only events live in `src/game/event-sounds.ts` (unit tested). The other ~100 modules are split by system |
| Delta time, reuse, disposal | ✅ | Fixed-step sim with interpolation. e2e "replaying levels does not leak GPU memory" |
| Smooth camera with look-ahead and bounds | ✅ | `src/render/renderer.ts` (follow, look-ahead, level bounds). e2e "the camera frames Vooo the same way on a high route" |
| Runs smoothly | ✅ | e2e "performance budget on every level", "dynamic resolution" |
| Few dependencies | ✅ | One runtime dependency: `three` |

## 15–16. Process

| Requirement | Status | Where / proof |
|---|---|---|
| Built in phases, each validated | ✅ | Git history, `docs/GAME_PLAN.md` |
| Visual validation with real screenshots | ✅ | Playwright screenshots and the `_look` review loop |
| No claim without an executed test | ✅ | Each push passes the full local suite (unit + replays + 40+ e2e) before it leaves the machine |

## Feel, measured

These are the standards that make a platformer feel tight, each held by a test:

| Standard | Measured | Test |
|---|---|---|
| No input lag | jump, run and turn answer on the step the press is read (1/60 s) | `tests/unit/responsiveness.test.ts` |
| Quick to full speed, no ice-skating | full speed within 0.2 s; stops within 60 units of letting go | `tests/unit/responsiveness.test.ts` |
| Coyote time | a jump just after walking off a ledge still works | `tests/unit/physics.test.ts` |
| Jump buffering | a press just before landing still jumps | `tests/unit/physics.test.ts` |
| Variable jump height | tap gives a short hop, hold a full jump (about 134 units) | `tests/unit/physics.test.ts` |
| Corner correction | a head-clip on a ledge corner slides past | `tests/unit/physics.test.ts` |
| Impact | hitstop on a stomp, with input kept through it | `tests/unit/physics.test.ts` |
| Fair guardians | at least 0.5 s of warning before every hit | `tests/unit/fairness.test.ts` |
| Guardian always in shot | the camera frames both Vooo and the guardian | `tests/unit/frame.test.ts` |
| Smooth | CPU frame under 6 ms median and 12 ms p95 on every level (60 fps needs 16.7 ms) | `tests/e2e/flow.spec.ts` (performance budget) |

## What the tests prove, and what they cannot

- **Finishable:** every level and guardian is beaten by solver tapes, in the simulation, in a
  real browser and on the live site.
- **Fair:** `tests/unit/fairness.test.ts` times the warning before every way each guardian can
  hurt Vooo. The shortest is 0.5 s, about twice human reaction time.
- **Not provable by a machine:** how a fight *feels* to a child at the controls, and whether it
  "looks AAA". Difficulty follows the user's own playtest notes (`docs/GAME_PLAN.md`), and the
  looks are reviewed by screenshots against the user's concept art. Both stay the user's call.
