# What went wrong on Berry Island

Recorded from [042d13c](https://github.com/pnz1990/vooo-game/tree/042d13c92a35e5e58c4ddc2274d3adc16e24a503/adventure) in Chromium on 17 Dec 2026. The subsequent adventure work is recoverable on the adventure-3d branch at 46b8b6c. Both game directories are frozen. The lab sits outside both builds.

[The four second traversal](../evidence/original/original.mp4) uses the original input, simulation and follow camera, including a jump on a slope and an orbit past a tree. The clock is advanced at 60 Hz and photographed every three ticks. This shows pose timing. It does **not** claim 20 fps throughput. [Measurements and world positions](../evidence/original/stats.json) and [sampled frames](../evidence/original/sample.jpg) are included. Reproduce with npm run audit:original in graphics after installing dependencies in both the repo root and graphics, with Chromium for Playwright and ffmpeg on PATH.

![Original opening](../evidence/original/berry.jpg)

## Diagnosis and provisional levels

Each level refers to the supplied 1–5 rubric. A working implementation can still be visually primitive. No aggregate score.

| Area | Level | Visible problem | Cause and change to test |
|---|---|---|---|
| Terrain | 2 | Soft mounds with a few low-sided boulders. Floating islands end in straight inverted spikes. | The height function cannot cut an arch or an overhang. Combine hand-placed profiles, eroded faces and free standing 3D formations. |
| Water | 2 | [Reflection test](../evidence/original/water.jpg) catches the high setting, but the whole fall ends at a straight line in air. Reflections stretch like stripes and the base has a row of blobs. | The upstream geometry is missing. Connect a stream, lip, accelerating strands, mist and runout. Include actual submerged depth and wave slope variance. |
| Lighting | 2 | [Sunset](../evidence/original/sunset.jpg) washes the distance apricot. Foreground greens stay almost equally opaque. The dark contact circle reads as a decal. | The sky, shadow fill and materials need a common source, occlusion and bounce. The sunset fog colour and strength compound the problem. |
| Materials | 2 | Wood, hair, petals, roof and ground all feel like dyed clay. A fixed screen grain is easy to see on the face. | Roughness, translucency, edge wear and directional fibres are largely absent. Increase information *inside* silhouettes before adding optical effects. |
| Vegetation | 1 | The biggest tree occupies a third of the launch view. Its smooth blobs intersect. Grass is bright triangular confetti. | Crown construction, placement, plant density and root contact all fail at this scale. Test individual sprigs against light and the combined crown in silhouette. |
| Atmosphere | 2 | Stretched sky noise and featureless distant hills. [Underwater](../evidence/original/dive.jpg) shows the same bright streaks across Vooo and distant terrain. | Cheap directional overlay has no intervening volume. Include view depth, cloud lobes, light direction and scatter along the submerged segment. |
| Modelling | 2 | [Vooo close-up](../evidence/original/hero.jpg) shows separated eyes, round boots, solid sections for arms and a rigid smiling face. The keyboard is legible. | Keep note layout, replace the model. Design a skull, hair flow, garment folds, wrapped seams, facial planes and finger silhouettes. |
| Animation | 2 | At takeoff feet swing in the air even just before liftoff. The cloak rotates as one piece. Landing lacks compression. | Vooo.ts drives the knee and ankle from phase without querying the ground beneath each sole. Lock support feet, solve legs to a projected substrate and react to velocity changes. |
| Camera | 2 | The running silhouette is lost against tree greens. The orbit passes under a solid roof of leaves. | Following a single point and clipping to obstacles cannot maintain a deliberate pose and sightline. Evaluate foreground obstructions independently and smooth recentering. |
| Composition | 1 | Both the windmill and foreground tree compete with the subject. The opening hides the lake entirely. | Art direction failure. Calibrate the camera and the negative space around the pair before distributing small details. |
| Coherence | 2 | Hard UI icons, globe-shaped trees, bright flowers and receding muted cones suggest several incompatible scales. | Establish a value hierarchy with a foreground frame, clearing, winding path, middle cliffs and distant ridges. Review in motion without a HUD. |

At 1024 × 576 the original Berry shot submitted 619,866 triangles on its final pass. A higher triangle count on its own would do little for the flat values and misplaced landmarks. The original sunset image shows that changing the hour alone also leaves the composition intact.

## New art contract

The two supplied 1672 × 941 paintings are private visual targets. They are never shipped or sampled by any game shader. Prioritize the lake reference for the graphical slice. In the first painting Vooo has a windblown chestnut silhouette, blue wrap and tunic, calf boots, satchel and a blue melodica strapped diagonally. Preserve all 32 real keys even though the illustration abbreviates them. Pip's visible lake form is white with feathered blue-tipped ears. The sun occupies a narrow clear gap beside Vooo's hair. A dark berry limb curls over the left edge. Warm flower tips, cliffs, a ribbon path, scattered trees, an eroded stone arch, drifting cloud bands, a thatched shelter and a silver cascade lead into cool violet peaks. Check the *positions* of these marks first, then refine the forms and material response from other angles.

The second reference puts a green hood and staff at 42% width with a glowing winged companion. The high crater at 64%, low left sun at 32%, hot fissures running into a valley and a curving rope bridge on the right establish another composition. Strawberries, coral blossoms and floating farms break its basalt skyline. Preserve this direction for human review. No additional region work while the approval gate is closed.
