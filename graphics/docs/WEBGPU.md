# From WebGL to WebGPU

Decided on 26 December 2026: the 3D game goes over to WebGPU whole, without a way back to WebGL, and it paints sixty
pictures a second and no more. A picture has 16.7 ms. What is saved below that goes into the picture.

`main` keeps today's renderer until all five islands and the world map pass everything on the new one. The work lies on
the branch `webgpu` until then, and WebGL is deleted when it lands.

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
   leaves, a rim, and shade from the shape itself. Missing: grain that holds up from near without a texture that
   repeats, the same grain on a wall as on the floor (from three sides), and stones that stand out of the ground
   instead of being drawn on it.
2. **Light that bounces.** Today a sky colour and a ground colour, the same everywhere. Coming: a lattice of probes over
   each island, a few of them renewed in every picture, so a red cliff warms the grass before it. It replaces the hand
   placed fill lights of the halls. What is dark because something is near comes from the picture's depth, at half size.
3. **Many of a kind, drawn by the card.** Grass, leaves and stones are copies already: 15,000 to 87,000 on an island.
   Script chooses which are drawn, and that is most of its time. Coming: the card chooses, and script hands over one
   command for each paint.
4. **Shapes in clusters.** An island holds two to six million corners, of 56 bytes each. In clusters of 124 triangles
   the card leaves out what looks away, lies behind a hill or is smaller than a dot. Packed to 16 to 20 bytes they load
   three times as fast. Shapes can then be three times as fine at the same cost.
5. **Air one can see.** Mist and distance are a formula of height and depth. Coming: a coarse box of air in front of the
   eye, lit by the sun through the shadows, so beams stand where leaves let them through.
6. **Reflections and what lies under water.** The lake has a mirror of its own and paints half the scene twice. Coming:
   the picture itself is asked first and the mirror only for the rest; light nets on the ground from the real waves.
7. **Weather and water that move by themselves.** The waves are solved in a worker, 3.7 ms of script in some pictures.
   On the card they cost next to nothing. The same goes for petals, embers, spray and grass that gives way to feet.
8. **The film.** Glow, depth of field, grading and the soft edge are one pass now. Steps of the glow become a share of
   the picture's height, so that it looks the same on every screen.
9. **Pictures that help each other.** The old game painted 3072 × 1728 dots for a canvas of 1920 × 1080 and shrank them.
   The new one paints 2400 × 1350 and gathers each picture from the last three, carrying every dot along to where it
   stands now. While the lens stands still, one picture grows out of all of them. How far that is from the truth is
   under Measures: better at rest, the same while turning, a little worse while running. Tried and dropped: more than
   three pictures (too much has changed since), a filter for edges on top (worse in every number), and four spots to a
   dot (2.76 against 2.57 while turning, for the same price as simply painting more dots).
10. **Shadows.** Four maps, drawn in slices so that a picture pays for a quarter of them. Coming: culled by the card
    like everything else, softer the farther the thing is that throws them, and fine contact from the picture's depth.

## Measures

`node tools/bench.mjs <build> [file.json]` weighs a frame on every island, `--compare a.json b.json` lays two side by
side. `WHOLE=1` weighs whole passes instead of single draws. `node tools/truth.mjs` measures how far a
picture is from one painted 64 times over.

| High, 1920 × 1080, five places on each of five islands | before | WebGPU |
|---|---:|---:|
| card, whole passes | 10.3 ms | 5.55 ms |
| script | 7.47 ms | 8.70 ms |
| dots painted for a picture | 5.31 million | 3.24 million |

The aim is a quarter of the first column. The card is at half. Script is not cheaper yet, it is dearer: every thing is
still walked past, chosen and handed over one by one. That ends with points 3 and 4.

How wrong a picture is, in steps of 255, against one painted 64 times over at the same moment with the same shadows
(Volcano and Grape, two places each; all dots / where there is most to see):

| | standing | turning | running |
|---|---:|---:|---:|
| before, 3072 × 1728 | 2.48 / 5.79 | 2.51 / 5.66 | 2.58 / 6.22 |
| WebGPU, 2400 × 1350 | 1.70 / 4.05 | 2.57 / 6.48 | 2.93 / 7.75 |

An earlier version of this page compared with the old game at 1920 × 1080, which nobody plays at the High setting, and
with shadows of another moment. Those numbers were wrong.

Standing on Berry's first meadow with the lake before him is the dearest place of the whole game, before (28.7 ms) and
after (19.0 ms): forty thousand blades of grass over each other, the lake and its mirror.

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
