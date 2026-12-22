# Berry Island study log

## Stage and target

Both supplied paintings were inspected at source resolution. Work on the second region remains on hold for human approval of the lake. The working unit is one metre. Use the 1,672 × 941 overlook, 1,260 px focal length, horizon at y337, camera 12 m above still water. The screen rays fix world-space compositions and clearances. The sun, mountain, arc, cascade, hero and companion have independent ranges and parallax. No projected painting or screenshot is part of the scene.

Aim for matte pigment, restrained ochre and sage against hazy lavender shadows, directional brush marks at more than one scale, and an occasional bright edge where sunlight traverses a thin leaf. Reserve the strongest local blue for the instrument and tunic. Soft gradations in distance must leave a clear silhouette and two or three large light masses on the figure. Review the same frame at 06:22, 14:00, 17:38 and 23:00 and in motion. Do not advance to a different region before the graphics review.

## First atmospheric and water passes

- [Sky](../evidence/iterations/sky.jpg), [ridge](../evidence/iterations/ridge.jpg), [revised silhouette](../evidence/iterations/ridge5.jpg). Constrained ridge profiles establish the height hierarchy. Break adjacent profiles with downslope drainage and a short thermal relaxation. The cloud bank stores front, thickness, contour distance and back, so sunward rims can change with time.
- [Limestone](../evidence/water/bluff.jpg) and [surface close-up](../evidence/water/stone.jpg). Model the arch and shelves outside the height field. The lake and contiguous upper stream use different surface motion. The water study combines a 128² band, 64² capillary band, periodic normals, projected caustic flux, a reflected camera, screen-depth refraction, depth attenuation, a submerged scattering pass, gestures and a particle curtain. Compare [model 0](../evidence/water/model0.jpg), [model 1](../evidence/water/model1.jpg) and [model 2](../evidence/water/model2.jpg). The studio slider isolates analytic and spectral motion.
- [Branching test](../evidence/water/green.jpg) and [11.5 s lake recording](../evidence/water/first.mp4). The 24 Hz film includes a touch impulse, a submerged take and a moving view. White highlights crawl on the far water, the edge of the peripheral mountain mesh is visible on the right from the flight path, and reed tufts are too uniform. The overlook currently lacks a foreground and has the wrong material finish.
- Skylight and warm ground fill use a normal-dependent hemisphere. Geometry stores cavity and height terms. A depth spiral darkens local contact. Directional shadows use two texel-stabilized scales and a separate dynamic layer. Independent controls allow systematic removal. The renderer uses Three r187 WebGL 2 with custom linear-light GLSL, half-float targets, two bloom scales and a spatial edge resolve. A WebGPU experiment is pending.

## Culling experiment

Chromium on ANGLE / Mesa llvmpipe, software rendering in Xvfb, 960 × 540. These timings include a forced one-pixel read, without PNG encoding. No hardware frame rate is inferred.

| Stationary overlook | Median ms | p95 ms | Submitted triangles |
|---|---:|---:|---:|
| [Original draw list](../evidence/water/unculled.json) | 619.6 | 643.2 | 3.25 M |
| [Frustum batches and cached mirror](../evidence/water/culled.json) | 316.6 | 527.3 | 1.20 M, 2.25 M during refresh |

The 1,160 × 653 view at t=2.1 changed by 0.183 of 255 mean absolute channel units, RMS 2.10, with 0.64% of pixels having a channel error above 12. Keep the geometry reduction. Refreshing the mirror on camera changes still costs more during movement. Recheck with the complete foreground. Frame-time tails matter more than a stationary mean.

## Integration order

1. Establish the matte world palette on the current framing. Check the edge of the world and the waterline in motion.
2. Add the framing bough, path architecture, grass and flowers in actual world coordinates.
3. Test the character and companion at portrait, inspection and play distances. Repeat locomotion over slopes, reversal, airborne and planting transitions. Inspect feet and fabric independently.
4. Compare the integrated scene, record representative footage and rate each visual area independently. Keep broad game development paused until approval.

## Matte finish • 18 December

- Compare [previous sun](../evidence/materials/glaze-lake.jpg) and [previous day](../evidence/materials/glaze-day.jpg) with [matte sun](../evidence/materials/paint-lake.jpg) and [matte day](../evidence/materials/paint-day.jpg), same 1,254 px camera at t=2.1. Removed opaque specular lobes, added two diffuse knees, cooler fill, a narrow thin-surface rim and directional bristle strokes generated on a torus. The treeline and dirt path now sit behind the golden focal point. The brightest forms still lack shadow-side breakup.
- Replaced the open-ended rear skirt with overlapping ridges in [the flight](../evidence/materials/sky-edge.jpg). Thin cloud decks preserve a brighter band around the sun. Exposed fields at the world boundary are still visible outside the primary valley.
- [First tuft pass](../evidence/materials/tufts-lake.jpg) buried the foot area. Isolated ambient occlusion, shadows, both off, AA and glow off. Depth discontinuities caused stipple and the shadow texel exceeded a blade width. Let height govern self-shade on small blades and let other geometry cast onto them. [Second pass](../evidence/materials/meadow-lake.jpg) was too brilliant. [Sunset](../evidence/materials/gold-lake.jpg) and [day](../evidence/materials/gold-day.jpg) after reducing height, clumping colour and separating petal silhouettes. The transition to the unplanted trail remains conspicuous.

## Branch, road and bell porch

- [First overhang](../evidence/path/arbor-lake.jpg) obscured leaf colour at the low sun. The higher key light still shapes broad landforms. A second, low-angle 14 m shadow projection now controls lower branches and the powdery blue fruit. [Next render](../evidence/path/rowan-lake.jpg) also has a small rowan in the middle distance, plus an adjustable near-field lens response. There is no full-frame blur.
- [Foreground](../evidence/path/marker-lake.jpg), [branch](../evidence/path/marker-bilberry.jpg), [path](../evidence/path/marker-trail.jpg), [flag](../evidence/path/marker-pennants.jpg) and [8.3 seconds of motion](../evidence/path/journey.mp4). Reframed the approach spline and opened a line of sight through the crowns. Geometry for the plants, pendants, railing, moss, stairs, arches and bell is generated in world or building coordinates. Filmed the same four cameras. The last take ends after 32 frames of the flag. Some spray motion at the tree edges is too busy.
- [Bell porch](../evidence/path/eave-house.jpg), [after dark](../evidence/path/eave-night.jpg), [across the lake](../evidence/path/eave-lake.jpg). An early visible roof seam and large holes between reeds led to periodic shape functions and arc-length placement. The entry uses real reveal depth and an analytic local lamp. The windows read dark when approached. Review the silhouette of the upper bell and the light on the waterfall again after the figures are placed.

## Vooo • charcoal, lake blue and linen

- Started from the two supplied paintings for silhouette and colour, the 2D game's brown eyes, hair, gloves and travel clothes, and its musical keyboard layout. The paintings stay outside the build and repository. The lake outfit has the blue embroidered tunic and scarf of the new reference. The canonical 32 keys take precedence over the fewer, much larger keys in the painting.
- The [first clothed study](../evidence/cast/v1-model.jpg) showed shorts through the fabric. Revised the sections and weights on both sides of the hem. Compare [a diffuse study](../evidence/cast/v6-model.jpg), [the opposite side](../evidence/cast/v6-back.jpg) and [the eyes](../evidence/cast/v6-portrait.jpg). Eyelids, pupils and cheeks are in the head's surface coordinates. Swept chestnut locks leave room for the ears. The scarf is a damped strip with woven motifs in material space.
- [Earlier light](../evidence/cast/v1-lake.jpg) caught individual key bevels and tiny slivers between locks. [Second look](../evidence/cast/v6-lake.jpg) uses a depth test in the direction of the visible sun to soften the edge, with hand-controlled diffuse bands inside. Compare [midday](../evidence/cast/v5-noon.jpg). The lighting stays matte. Some fine curls still bunch when viewed from the side and the cuffs could use cleaner edges. Motion needs a separate review.

## Pip on the sundial rock

The original seed spirit has diaphanous wings. The new lake painting gives Pip an ivory coat and a fan of blue-tipped feathers. Compare [the folded wings](../evidence/cast/p4-pip.jpg) and [the pair at the overlook](../evidence/cast/p4-lake.jpg). Initial wide splay hid the nearer cheek. Closed the wings along the back, held the auburn pupils through the transmission pass and kept a small warm light in the plumage at dusk. No part of either supplied painting goes into the renderer.

## From rest to a run

[Ten seconds of the studio](../evidence/berry/stride.mp4) at 24 Hz. The 120 Hz solver plants feet in world coordinates and advances the gait on travelled distance. The first pass swung the left hand with the left leg and put the palm inside the bag. Corrected the phase and swept the hand around the bag. In the repeated flat-ground take, the greatest measured slip between planted samples was below 1 mm. Added checks for opposition, ground penetration and clearance through the entire take. The in-world route still needs its own slope and collision checks.

## Pip, the glowing faery

The [2D portrait](../../src/render/art/portraits.ts) and [in-world companion](../../src/render/actors.ts) establish a warm firefly seed, a fresh sprout and luminous translucent wings. The faery replaces the earlier perched design in both the laboratory and the chapter. The wings flex in two pairs, the glow brightens near an undiscovered Star Seed, and the face and light respond when Vooo calls.

The first implementation lost the wings over open water. The lake is composited over opaque terrain depth, so a translucent foreground can disappear. A final pass for the three translucent meshes checks the same landscape depth and blends the wings and halo over the resolved lake before tone mapping.

[Studio](../evidence/berry/fae2-pip.jpg) · [Evening](../evidence/berry/fae2-lake.jpg) · [After dark](../evidence/berry/fae2-night.jpg)

## The moving sun and the sound of the garden • 21 December

One hour takes 30 seconds of active play. The sky uses a periodic 24 hour orbit with a smooth handover to the moon. Clock time lives in the island journal. The game samples the graphics lab controls at wind 0.2, glow 1 and a starting scale of 1.6. High locks that scale. Auto can adjust it. I inspected the same views at dawn, noon, dusk and night and added a cool edge to the clothing and warm light from Pip at night.

The original far cascade redrew the whole island whenever the key moved. A second target now accumulates complete batches of static casters before swapping to the new light projection. The two smaller maps update independently. Close actors still cast each frame. Meadow plants share the frustum pass across all sections. Distant fine growth fades towards its roots. A 72 × 42 depth test asynchronously checks for an appreciable patch of lake. When just a few pixels of water show through a crack, their reflection comes from the sky shader. The water pass and the ripples remain active.

| Lantern seven, 960 × 540, Mesa llvmpipe | Samples | Draws p50 | Triangles p50 | JS submit including simulation p50 / p95 | Completed frame p50 / p95 |
|---|---:|---:|---:|---:|---:|
| 0fbae93 | 24 | 920 | 9,918,306 | 13.1 / 18.1 ms | 1705.6 / 1731.8 ms |
| Moving sun and visibility pass | 28 | 422 | 3,470,468 | 10.0 / 12.4 ms | 645.4 / 691.8 ms |

Reproduce with `PROD=1 W=960 H=540 WARM=4 node tools/island-meter.mjs light7 28`. This uses native test resolution, steady walking and forced pixel readback. Geometry buffers occupied 221 MB in both runs. The sample covers the approach to the chest, so it cannot predict a lake vista, traversal stutter or a 60 fps floor. There is no hardware-accelerated graphics device on this host.

The island uses its own audio transport under the original composer, worker and effects. The worker fills a twelve-second reserve in stereo. Adjacent buffers start at the exact end time of their predecessor. A real AudioContext test at 1.6× held the main thread for 5.49 seconds, crossfaded twice, observed 27 blocks with zero scheduling gaps and checked clock continuity after a page reload. That check cannot rule out device-level dropouts.

## The sightline above Bramble’s bell

On the ridge, a rose tree at (49.10, 75.12 north) obscured two stepping stones, an enemy and the high path. The old proximity clipping left a bright pink tunnel around the player. A shear about the root now trains wood and blossom together away from the jumping line. All leaf cards and shadows remain. Twelve matched shots cover the lower road, mushroom, jump, ridge, reverse view and bell.

Camera steering and framing have separate jobs. Auto turns only when travelling forwards. Slope prediction samples ahead of the velocity, the look pivot anticipates lateral motion, and a short obstructed boom tests both shoulders. Portrait combat distance depends on the projected width between Vooo and Jan. Manual keeps the look direction and boom setting through bends, lifts and combat, subject to wall clearance. Asking Pip with C is still a deliberate recenter. A phone-sized Chromium session confirmed the pause switch, sustained manual heading through 177 frames and persistence across reload. A production run climbed the ridge, used the keyboard for the three hill approaches and finished the garden without penetration.

## Jan and the lanterns of Hollow Hill

The old story camera hid both listeners and froze Jan’s expression. A local frame along Jan’s eye line now stages the three characters together. A separate dialogue clock drives a slow push, breathing, emphasis gestures and speech, while the arena is paused. Blocking is visual only. The first pass put Pip on Jan’s nose on a phone. Projecting a point in the empty space above Vooo’s shoulder back into the shot fixed it. Tested dialogue at 390 × 844, 844 × 390 and 999 × 562. A controller run from the last lantern finished with all three phrases, four hearts and a minimum camera arm of 4.44 m.

Close views of the cavern showed a buried lamp and alternating horizontal and vertical stripes on the arches. Two meshes used exactly the same inner face. The carved bands now step out separately. Five frosted lanterns hang on their own oak brackets, with warmer glass near the entrance and two blue lamps around the Star Seed. Wider light falloff and bounded gain preserve the shape of the posts. Inspected thirteen cave and approach views, including both lamp colours at midnight. The geometry and route tests still pass.

## A grip for the ember and a shield for everyday wear

The old flame hovered next to a running arm. The new rig solves the shoulder and elbow in the chest’s frame, then places the bound hazel shaft at the curled fingers. One socket carries its flame, sparks and light. The shield is smaller and sits against the left bracer. A tap thrusts it forward. A held shield faces incoming peas and Jan. A short input is latched until a simulation step, even across a missed render frame.

Alternating left and right views cover standing, running, blocking and thrusting with the melodica on Vooo’s back. In the first keyboard tap test the enemy disappeared behind Vooo’s scarf at contact. Auto now looks over one shoulder without rotating the move axes. In the second recording a single press knocked a berry into the air, left all hearts intact and returned to the relaxed carry pose. Five tests check both enemy families, rear and distance exclusions, no repeat on hold, reflection and wrist placement across 151 samples.

## Missing a jump

The old routine teleported the player before audio panning and volume were computed. It also masked the moment of contact. Recovery now has a 0.76 s water phase. The geometry includes a folding skirt, three broken rings and 108 possible airborne droplets. It uses the local surface elevation at the lip of the waterfall and feeds the lake shader’s wave train at sea level. Wind gaps use a shorter fall. Neither takes a second heart when a blow has just pushed Vooo over the edge.

The first captured recovery was hidden by the near bank, particularly on the high stream. A brief waterline shot now looks down into the opening and probes the boom for intervening terrain. The second Chromium pass showed clear impacts at both heights, one splash and one bubble cue apiece, and a lantern reset on the last heart. The tests keep the original time limit to reach each hazard and check the rescue separately.

Use `SHOTS=1 node tools/island-actions.mjs camera bonk fall` for the settings, single-tap and three fall trials. Skip SHOTS to run just the checks. No save is imported from the player’s browser.

## A treasure in both hands

Each of the five chests has a 2.72 second reveal. Vooo reaches into the lid, turns, brings the item to his palms and returns to play. The lens probes both shoulders for space and checks the projected width of the keyboard on a phone. Reduced motion cuts between the two framings. A closer view of Pip originally washed out the keys and the shield hid Vooo’s mouth. Lowering the shield, placing the sparks around the hands and reducing the light at portrait distance preserved both details.

`SHOTS=1 node tools/island-actions.mjs chest prizes` tests the poses and interruptions. The prize is saved on opening. Pausing freezes the lift, skipping restores control and reloading during the snatch of music at the treasury restores precisely 20 gems. The next pickup beside the lantern is the separate gem `last4`. The full route also opens all five chests, then plays the instrument and reaches the planter.

## Drawing the island around a moving camera

The game solves both wind spectra in a module worker, with one transferable packet. It returns to the same synchronous solver beside the waterline, on a jump in the clock and if the worker fails. `PROD=1 node tools/waves.mjs` matched the two RGBA maps byte for byte across a 60 Hz run, then checked transitions, stale packets and fallback. Auto starts at 1.6× and can now respond within six frames to very slow devices, including frames longer than a second. It waits for sustained headroom before increasing detail again.

Three visibility experiments made the cut. A horizon built from actual land triangles can reject objects hidden behind hills. Maps of visible index spans keep whole valleys out of each draw, in authored triangle order. An initial spatial sort changed a few overlapping pixels. Preserving order restored identical pixels across 23 views. The mirror can now focus on a corner of the screen with the same texel density. Querying a pixel buffer stalled submission, so narrow visibility queries measure both axes independently. A 15-frame garden turn showed a peak difference of 5/255 in a channel, with eleven frames matching exactly.

`W=848 UNCUT=1 LABEL=ref- node tools/island-vistas.mjs` captures the originals. Repeat with `REF=ref- LABEL=cull-` in place of `UNCUT=1 LABEL=ref-` to compare. Both lock the mirror to its full size. For relative hotspots use `node tools/island-costs.mjs light7`. GPU queries can overlap in the driver, so compare synchronized whole frames with `island-meter.mjs` instead of adding timers.

| 1920 × 1080 at 1.6×, llvmpipe | Triangles p50 before → after | Completed frame p50 before → after | p95 before → after |
|---|---:|---:|---:|
| Bramble | 3.91M → 3.07M | 1676 → 1612 ms | 2471 → 2368 ms |
| Fourth lantern | 4.12M → 2.03M | 1866 → 1619 ms | 2537 → 1939 ms |
| Seventh lantern | 3.51M → 1.98M | 1369 → 1221 ms | 1981 → 1471 ms |

Each row compares 0189efe with the visibility and worker changes, 31 walking frames after five warm-ups. Chromium renders at 3072 × 1728 on a CPU-only Xeon 8488C VM. JS heap grew from about 284 to 322 MB. At Bramble the additional culling cost raised median CPU submission from 11.3 to 15.5 ms. No discrete GPU is available here to certify 60 fps. Run `DISPLAY_SCALE=1 PROD=1 W=1920 H=1080 WARM=5 node tools/island-meter.mjs light7 31` on a target device.
