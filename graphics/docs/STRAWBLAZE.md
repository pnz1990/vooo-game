# Strawblaze, second climb

## Starting point

The public build c88b1b0 has five lanterns. At the same time step and controls used
by the original climbing tool, the lower slopes took 41.07 seconds, the halls 34.28,
the shoulder 27.36, the mine 49.60, the rim 45.74 and the Triplets 27.71. This is a
route comparison only. The script topped up hearts, each section ran separately,
and it overrode closed boundaries. The mine alone registered five hits.

The 2D map and the Triplets’ lines in the original story set the direction. A pair
of quick sounds followed by a low rumble should come to mean something before the
player ever sees their drum. Give each stage a different way of listening or acting.
Keep the five lantern IDs and the ending so returning players keep their saves.

## Checks for the revision

- Look up at the real crater the player will climb. Use the supplied volcanic
  painting for the relationships between sun, smoke, fruit, bridge and hills.
  Walk the same ground by day and night. Inspect the silhouettes and landmarks
  with the HUD on, including on phones.
- Give the crossing and the steam shoulder room for discovery. Open lower and
  higher routes, with stopping points and reasons to use the shield.
- Make the foundry and mine distinct by their machinery and their sound.
  Give every branch a small challenge of its own and a legible way back out.
- Rehearse the Triplets’ rhythm and let the scenery react to their recovery.
- Keep a continuous route test with ordinary hearts, lava, closed gates and
  enemies. Verify reloads and the ending separately.

## First visual pass

The opening was lined up with a flat front wall of repeating basalt columns.
The same ochre colour was used for the sky, air and ash. The new spillways
run through an eroded saddle and a forked summit. They are printed into both
the rock and the roofs. The revised plume uses rising billows and ballistic
sparks. The warmer air stays low, with violet light in the high rock and an
opening between the distant ranges for sunset.

The first launch after that change crossed a ridge just before the shoulder.
The flue now crests at 54 m. A 500-interval sampling of the flight, collision
tests against the generated rock, all 108 graphics tests and production builds
passed locally. Preserve the 2D game and the previous 3D world as separate entry
points throughout this work.

## Second pass: the Hanging Gardens

A new approach leads to the old trailhead. From the overlook the whole route is in sight: the curved
bridge, the pool under the twin falls, both bells and the mountain. The opening section went from 41 to
85 seconds on the scripted route. The title and the first travelling shot share one camera, which swings
round Vooo's shoulder when play begins.

The first raft pair on the steam lake had different periods. After the longer approach they could drift
until the middle hop was impossible for a lap, so both now keep the same time. Continuous runs use ordinary
hearts, closed gates and enemies. A script that never dodges loses its three hearts in the mine now and then.

Still open from the list above: more to discover on the steam shoulder, machinery and sound of their own
for the foundry and the mine, and a rehearsal of the Triplets' rhythm.

## Performance pass after the gardens

The terrain atlas now covers the entire island. The main camera rejects terrain,
orchards and distant folds behind the mountain. Indexed right triangles preserve
the edge of every tile and the full collision surface. Both sides of a shared
edge consult the same split decision. Distant fruit and flower geometry retain
their placement, colours, wind and silhouettes. Near shadow passes keep full
detail. A close cloth fade and moving the shoulder standard off the camera line
keep the lake visible when restarting at the second lantern.

Use `OUT=test-results/profile FRAMES=3 node tools/volcano-profile.mjs` with the
same Chromium setup as the other tools. `LIST=pool,hub` selects named views.
Each file records individual draw costs, frame samples and a PNG of the view.
Keep the interior camera heights explicit. An unconstrained floor query on top
of a cave returns the **roof** and measures a different scene.

Measurements against c00bc05, before further changes to the playable route.
Chromium, Mesa llvmpipe, 770 × 433. Landscape triangles exclude other passes.
Times include three complete frames and the final readback, divided by three.
These are comparative software-renderer timings, not desktop GPU frame rates.

| View | Triangles before | Triangles after | ms before | ms after | Mean absolute RGB difference out of 255 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overlook | 2,741,920 | 1,384,284 | 738 | 371 | .177 |
| Bridge | 2,786,048 | 1,415,134 | 726 | 369 | .180 |
| Cinders | 2,038,283 | 889,338 | 548 | 243 | .641 |
| Gate | 327,023 | 238,760 | 150 | 106 | .000 |
| Magma pool | 748,440 | 281,859 | 227 | 123 | .000 |
| Lake | 927,736 | 402,774 | 301 | 144 | .199 |
| Mine entrance | 636,051 | 301,722 | 206 | 135 | .000 |
| Mine hub | 1,002,606 | 317,411 | 280 | 133 | .006 |
| Rim | 1,089,147 | 440,626 | 330 | 163 | .013 |
| Crater | 891,497 | 288,207 | 255 | 120 | .001 |

The most visible differences were among small flowers on the cinder slopes.
The gate, pool and mine entrance matched pixel for pixel. The public build
still needs a hardware 1080p frame pacing run. The triangle counts alone cannot
establish a 60 Hz floor.

## The brass keys

The second storey branches through two copper arches into a new vaulted room.
The physical notes have one, two and three marks in addition to their colour.
Jump onto the turquoise key. Each played key sounds, lifts, stays gold, and
carries Vooo up within reach of its neighbour. There is no timing penalty.
The third opens the high steam pipe back in the gallery. The column beside the
heart leads down to the arch. The first Star Seed is farther round the upper
ledge, past the jump to the furnace.

`organLight` saves inside that section without counting as one of the five
lanterns. Earlier saves with the bellows or the second lantern keep the vent
open. The test route plays the sequence, including a restart with each possible
number of keys raised. An ordinary ascent through the halls now took 46.74
seconds with one hit, zero falls and no detected rock penetration. The first
camera pass clipped a pipe, and the light from the whole organ was competing
with the next note. A second pass tests the arch clearance, selective fading,
lower bounce and the visibility of the cyan key. Use `SECTION=halls` with
`tools/ascent.mjs` to repeat it.
