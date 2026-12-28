# From WebGL to WebGPU

Decided on 26 December 2026: the 3D game goes over to WebGPU whole, without a way back to WebGL, and it paints sixty
pictures a second and no more. A picture has 16.7 ms. What is saved below that goes into the picture.

It is online since 27 December 2026, 03:12 UTC. WebGL is gone. A browser without WebGPU gets a page that says so.
Not proven: Windows, where the browser talks to the card through another door (D3D12). There is no such machine here.

## Who does what

| Layer | Holds |
|---|---|
| Islands, rules, cast | scenes made of three.js objects, exactly as before |
| three.js 0.187, pinned | scene, matrices, the device, textures, and effects written as nodes (TSL) |
| `src/gpu/painter.ts` | draws the scene natively. One draw costs script 0.7 µs, three.js needs 4.3 µs for the same |
| WGSL | the paints. Until they are converted for good, `src/gpu/glsl.ts` translates them when a page starts |
| Compute | culling, waves, particles, light: whatever is many and alike |

Why the paints are not nodes: an island has 72 to 121 programs of ten thousand letters each. Building forty such
materials out of nodes took 650 ms of script before the card had seen one of them. Text costs nothing. Nodes are for what
three.js already has as a node, and for short things of our own.

What the game does without, and why:

* **Rapier.** Every jump, puzzle and check rests on the rules in `src/gameplay`. Another physics engine means another game.
* **Draco, KTX2, glTF.** There is nothing to load: shapes and textures are grown in code.
* **Glossy materials.** The islands are matt and painted. Real reflections are for water, metal and gems.

## The ten systems

What each means for these islands, what is there already, and what comes. Numbers are from this machine: a slice of an
NVIDIA L4, 1920 × 1080, quality High.

1. **Materials.** The light is one model for all, in `src/render/field.ts`: bent normals, two lights, light through
   leaves, a rim, and shade from the shape itself. Rock is laid on from the two sides it faces most (`crag.ts`,
   `faces.ts`), broken into blocks that each lean their own way. From near, `closeup.ts` gives every ground its crumbs
   and the paths have gravel a finger wide (`trodden` in `pebbles.ts`); both are gone a few strides away and cost
   .03 ms. Tried and dropped: dark hollows with an edge, which looked like the spots of a soldier's jacket.
   Broken slabs have a depth (`slabs.ts`: one looks into the gap, and its edge takes the light and throws a shade), and
   rock and bark have a height (`emboss.ts`, known to every paint made by `material`). Too cheap to be measured. A mask
   never goes into the height, or its own edges stand out like scratches: blend the two directions.
2. **Light that bounces.** `src/render/aura.ts`. How far away everything is, is painted before anything has its colour.
   Out of that every spot learns, at half size, how much of the sky its neighbours leave it and what light they throw
   at it, taken from the picture before; at full size, whether something small stands between it and the sun. Paints
   call `nearby()` and find `skyLeft`, `sunLeft` and `neighbourGlow`. It knows only what is in the picture.
   What is not comes from a lattice of points over the island (`src/render/lattice.ts`), worked out beforehand by
   `node tools/lattice.mjs <isle>`: the tool looks at the island from six sides, metre by metre and with its own paints,
   follows the sun at five hours and whatever burns round three corners, and writes `<isle>/light.bin`. Run it again after
   changing the land, what stands on it or its colours. `?unlit` shows the picture without. .01 ms.
3. **Many of a kind, drawn by the card.** `src/gpu/world.ts`. Everything that stands still is handed over once. In every
   picture the card itself chooses out of 27,000 to 59,000 clusters and 14,000 to 78,000 plants what is to be seen, and
   script plays back one recorded bundle. Whatever is moved, hidden or painted anew goes back to the direct way.
   `src/art/sward.ts` stands on that: a closed cover of grass over the ground of four islands, a hundred blades to a
   square of 56 cm, forty broader ones from eleven metres on. Every blade asks the ground's own paint, where its root is,
   for its colour and whether anything grows there, so it ends exactly at the painted path, and far away the paint goes
   on where the blades stop. It leans in the wind and lies down under his feet. .04 ms on the way, .07 to .25 ms in the
   middle of the thickest meadow (`AT=grass tools/bench.mjs`). Phones do without; `?bare` shows the picture they get.
4. **Shapes in clusters.** `src/gpu/clusters.ts`, pieces of at most 124 triangles, each with a box of its own. How far
   away everything is comes first, so no dot is painted twice; for that a paint with holes runs only up to its last hole
   (`holes` in `programs.ts`), a quarter of its text. That took Berry's first view from 12.2 to 6.0 ms.
   What lay behind something else in the picture before is left out before its corners are worked out (`src/gpu/behind.ts`):
   up to half of all triangles while he stands, about a seventh while he runs, for .025 ms. It must never be seen, and
   `tools/veil.mjs` proves that: 840 pictures of a running Vooo, with and without it, dot by dot the same. Whatever stands
   still belongs in the card's hands; `tools/outsiders.mjs` lists what does not get there, and why. The columns of the
   volcano did not, and cost .8 ms where there are many.
5. **Air one can see.** Mist and distance are a formula of height and depth. `src/render/beams.ts` adds what the sun does
   to it: at half size, fourteen looks along the way from the eye, each asking the shadow maps whether the sun gets
   there, in the colour of light of the island's own paints. Beams stand where leaves, a cliff or a window let them
   through, most of all against the sun, and nobody has to put them there. Under the moon there are a third of them. `stage.beams.dust` says how bright the air
   is, how fast that thins out with height and from what height on; the jungle has twice as much as open country, where more of it only takes the blue out of the water.
   .24 ms. Coming: clouds with a body.
   Lamps, braziers, carried flames and pools of fire light the air round them too (`lamplit` in the same file): each look
   along the ray also asks the island's own volume of lamp light, so it is brightest at the lamp and thins out into the
   room. `stage.beams.smoke` says how bright a metre of it is. .07 ms on average over the five islands.
6. **Reflections and what lies under water.** The reflected ray is followed through the picture itself (`inPicture` in
   `lake.ts`): thirteen strides that grow, the last one halved five times. So the bank, the grass on it and he himself are
   mirrored sharply, in the same moment, and right up to the shore. Only what is hidden or beyond the edge is left to the
   lake's own mirror, which is smaller and comes fifteen to twenty-four times a second. .07 ms at the lake. Under the
   surface: refraction, light nets of the waves solved on the card, absorption by depth, and beams.

7. **Weather and water that move by themselves.** The waves are solved on the card (`src/render/waves.ts`), and
   `tools/waves.mjs` holds them against the exact sum: .008 off at most. Coming: petals, embers, spray and grass that
   gives way to feet.
8. **The film.** Glow, depth of field, grading and the soft edge are one pass now. Steps of the glow become a share of
   the picture's height, so that it looks the same on every screen.
9. **Pictures that help each other.** The old game painted 3072 × 1728 dots for a canvas of 1920 × 1080 and shrank them.
   The new one paints 2400 × 1350 and gathers each picture from the last three, carrying every dot along to where it
   stands now. While the lens stands still, one picture grows out of all of them. How far that is from the truth is
   under Measures: better at rest, the same while turning, a little worse while running. Tried and dropped: more than
   three pictures (too much has changed since), a filter for edges on top (worse in every number), and four spots to a
   dot (2.76 against 2.57 while turning, for the same price as simply painting more dots).
10. **Shadows.** Four maps, drawn in slices so that a picture pays for a quarter of them. The card chooses what
    is in them, and fine contact comes from the picture's depth (point 2). The farther off a thing hangs, the softer the
    edge it throws (`thrown` in `shadow.ts`): four looks for what stands in the way and how far off, four for how much of
    the sun it leaves, somewhere else in every picture. Costs .14 ms, and the picture is as calm as with hard edges.

## The floor

Since 27 December 2026 the rule is: 1.35 times as fast as the game before WebGPU, on the card and in script, for good, and
everything above that belongs to the picture. `tools/old-game.json` has the old figures,

    node tools/bench.mjs <built game> now.json && node tools/bench.mjs --floor now.json

says how much is left. On that day it was 1.49 and 1.67 in the evening: .28 ms of the card. Whatever costs more has to be earned first.

## Measures

`node tools/bench.mjs <build> [file.json]` weighs a frame on every island, `--compare a.json b.json` lays two side by
side. `WHOLE=1` weighs whole passes instead of single draws. `node tools/truth.mjs` measures how far a
picture is from one painted 64 times over.

**The pauses of the card.** The card of this machine is shared. It works for us for 1.9 ms, then for others for 6.4, and so
on (`node tools/rhythm.mjs`). A pass that takes 2.5 ms was therefore measured as 8.9, and the least of many samples
does not help, because no sample of it is without a pause. Up to 2026-12-27 this page said the old game took 9.24 ms and the
new one 3.20, "2.9 times less". Most of that was pauses: the old game painted everything in one long pass. Now `bench.mjs`
and `ablate.mjs` measure the rhythm first and take the pauses out of each sample, and ten starts agree to .05 ms.

| High, 1920 × 1080, five places on each island, 60 pictures each | card before | card now | | script before | script now | |
|---|---:|---:|---:|---:|---:|---:|
| Berry | 6.52 ms | 3.90 ms | 1.7 × | 9.34 ms | 4.98 ms | 1.9 × |
| Volcano | 3.01 ms | 2.74 ms | 1.1 × | 6.20 ms | 4.66 ms | 1.3 × |
| Cherry | 2.94 ms | 2.57 ms | 1.1 × | 5.28 ms | 4.46 ms | 1.2 × |
| Banana | 3.70 ms | 2.91 ms | 1.3 × | 7.06 ms | 5.38 ms | 1.3 × |
| Grape | 4.38 ms | 3.11 ms | 1.4 × | 11.0 ms | 4.92 ms | 2.2 × |
| all | 4.11 ms | 3.04 ms | 1.35 × | 7.78 ms | 4.88 ms | 1.6 × |

The new picture also has hollows, contact shadows and calm edges that the old one had not. The aim is 4 ×, so the card
would have to come to 1.0 ms and the script to 1.9.

What each part costs, asked with `tools/ablate.mjs`. These are passes shorter than the pauses, so the numbers hold:

| what | saved | how far from the truth, standing |
|---|---:|---:|
| hollows of the lake pass: two factors instead of a matrix for every look, none where they do not count | .11 ms | 2.04, as before |
| four looks a picture instead of twelve, somewhere else each time, laid together by the afterimage | .17 ms | 2.19 |
| `aura` with one slice of the half circle instead of two | .24 ms | 2.21 |
| things without holes first in the depth pass | .20 ms on Berry | the same picture |

What did not help: shadows cost .1 ms in all, so fewer looks into them are not worth it, but finer ones are nearly free.
Grass without its question whether it touches the lens: nothing. Corners alone are a fifth of a picture, so leaving out
what is behind a hill could save .3 ms at most, on Berry. Taking the hollows from `aura`: too coarse.

What is left of script: moving everything once (.5 ms), looking through the scene (.3), the shadows' slices (1), the game
itself (1), and whatever goes the direct way.

How wrong a picture is, in steps of 255, against one painted 64 times over at the same moment with the same shadows
(Volcano and Grape, two places each; all dots / where there is most to see):

| | standing | turning | running |
|---|---:|---:|---:|
| before, 3072 × 1728 | 2.48 / 5.79 | 2.51 / 5.66 | 2.58 / 6.22 |
| WebGPU, 2400 × 1350 | 1.70 / 4.05 | 2.57 / 6.48 | 2.93 / 7.75 |

An earlier version of this page compared with the old game at 1920 × 1080, which nobody plays at the High setting, and
with shadows of another moment. Those numbers were wrong.

## Safari and every iPhone

The card may not write its own orders there. Safari looks through the corners of every such order before it draws, ends
the pass for it, and in a bundle it kept the orders of an earlier picture for corners that were new: rocks flew about and
there was no ground (iPhone, 2026-12-27, seen by the player and by no tool of ours). So `byHand` in `src/gpu/device.ts`
lets `src/gpu/hands.ts` choose, by the rules of `world.ts`, and give plain orders: 2 to 3 million triangles in a picture
instead of half a million, and the same picture. `?hand` does it in any browser, `HAND=1 node tools/two-builds.mjs <build>
<build>` compares both ways, and the gate does so before every push. Whoever changes a rule in one of the two files
changes it in the other. No WebKit with WebGPU runs on Linux: a real iPhone is the only proof.

Large meshes come in tiles of 8,000 triangles there, always the same ones. For the card itself every mesh is looked at in
pieces of 124 triangles, if no paint it may wear moves a corner: `holdsStill` in `src/gpu/clusters.ts` reads that from the
text of the paint, so nobody has to mark anything (`checks/still.spec.ts`). A paint that sways is seen as one ball.

There is a limit to how many buffers Safari's card holds, and beyond it the picture is black without a word of complaint.
On an iPhone 17 Pro with iOS 27.3.1 islands with 4,535 and 5,124 things on the card ran, those with 5,732 and 5,797 were
black (2026-12-27), and the memory they took had nothing to do with it. Every shape had a buffer for each of its values.
Now they lie behind one another in a few large ones (`src/gpu/pages.ts`), written once while loading: 87 to 125 things on
an island, half as many orders in a picture, and 27 to 103 MB less. Whoever adds shapes need not do anything. Only what
changes its corners while one plays has buffers of its own, so there should be few of those. `node tools/phone.mjs
<build>` plays the emulated phone and counts, and so does the gate.

Where every plant stands lies on the card once and for all, too. Script asks them in flocks of 24 neighbours and hands over
one number for each it has chosen: who it is, and how much of it is left at the edge of sight (`picks` in `hands.ts`, `place_`
in `programs.ts`). It used to be nineteen. Script for a picture that way, before and after the pages and this, 1920 x 1080:
Berry 8.5 to 6.9 ms, Grape 8.6 to 6.5, Cherry 5.7 to 5.1, Volcano 4.5 to 3.8, Banana 4.4 to 4.1.

A card can also die without anybody telling the game. `src/render/watch.ts` asks for two rows of the picture every few
seconds, on Safari only. No answer and no other sign of life, or nothing but black three times in a row, and the game comes back with a smaller
picture, twice at most. After that a note says what is wrong (`src/gpu/trouble.ts`).

Where fingers are all there is (`handheld` in `src/render/quality.ts`) there is only the light picture, .67 of the canvas
along each side, and nothing to choose in the menu: the player asked for that. If a phone cannot keep up with it,
`FrameBudget` goes on down to .5, and what an island has settled on is kept for the next visit.

## Where everything stands

`src/render/settle.ts` does what `updateMatrixWorld` of three.js does, for the whole scene once a picture, but works out only
what has moved, and lets the hidden sleep: on Cherry Sky and in Banana Factory that is more than half of all things. Script
for a picture, 1920 x 1080: Banana 4.5 to 3.8 ms, Cherry 4.3 to 4.1. Whoever reads `matrixWorld` of something that may be
hidden calls `updateWorldMatrix(true,false)` on it first; `localToWorld`, `worldToLocal` and `getWorldPosition` do so anyway.

## Traps

* A headless browser draws with WebGPU but never shows the picture: `toDataURL` and screenshots are black. The tools
  start a browser with a head on a screen that does not exist (Xvfb), in `tools/chrome.mjs`.
* The first `requestAdapter()` of a browser that has just started returns nothing. Ask again.
* A buffer made with `mappedAtCreation` took four times as long as one that is written: 226 MB in 700 pieces took 2.0 s
  against 0.46 s. Berry Island was ready five seconds later for it.
* A pipeline belongs to one kind of picture. Making it ahead for an 8 bit picture and then painting into a 16 bit one
  makes it twice, the second time while somebody waits.
* A phone or an old card allows 16 textures in a paint and 16 values from corner to dot. Stay below.
* `depth24plus` cannot be read back to script. Nothing should be read back to script at all: it waits for the card.
* A bundle keeps the textures it was recorded with. When one of them gets a new size, every bundle has to notice for
  itself: a note they share is put right by the first, and the second paints black. `tools/windows.mjs` tries it.
* A texture must not have the name of a local variable of any shared paint: the translator takes one for the other.
* After the canvas has been shown it reads as black. Copy it in the same breath as the picture is painted.
* Whoever paints into a picture of their own in the middle of a frame puts the old one back (`getRenderTarget`): Pip lost
  his wings and his glow because the beams did not.
* three.js counts in 64 bits, the card in 32. A position that was kept rounded never equals itself again: of everything that
  stood a little askew the card's own list said "it has moved", and Berry Island drew 171 things the direct way instead of 99.
  Nothing looked wrong. Count now and then what goes the direct way, and why.
* Whoever records a bundle anew still has to bring the values of its paints up to date. For one picture they were the old
  ones. `tools/two-builds.mjs` found it: a mark of the wind was six steps too dark.
* `tools/two-builds.mjs` passes over an island whose files are the same. To learn how much two runs of one build differ,
  add a comment to every file of a copy: up to five dots of 360,000.
* A script that compares two settings has to prove first that its switch does something. One of mine compared a picture
  with itself for half an hour.
* A loop that paints without a pause waits inside `writeBuffer` for the card. That is not the script's own time.
