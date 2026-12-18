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
