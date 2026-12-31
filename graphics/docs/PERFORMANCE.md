# Faster frames with the same picture

All six 3D islands use one WebGPU renderer. Visibility, geometry detail, ground cover and draw submission follow
the same rules across browsers. All devices use a [fixed 75% scale](../src/render/style.ts) on both axes.
Real-time lake reflections are enabled on Berry and the world map. The frame rate is capped at 60 fps.

## Implementation

- **Visibility and detail.** [World](../src/gpu/world.ts) computes visible clusters and plant instances for each view.
  The Sorting Tower's fixed brass hoops and horns take part in instance culling.
- **Submission.** Each pass reads the GPU-generated counts and offsets with `drawIndexedIndirect`.
  Cached lists retain sorted bindings. Inactive objects skip submission. See [WebGPU](WEBGPU.md#one-webgpu-renderer)
  for the iPhone issue with replaying recorded draws.
- **Index storage.** [Clusters](../src/gpu/clusters.ts) store a base vertex and pairs of 16-bit offsets when the
  span fits. Wider clusters retain full 32-bit values. The GPU expands only visible triangles into the index buffer.
  Vertex attributes keep their full precision.
- **Allocation.** [Painter](../src/gpu/painter.ts) reuses fixed vertex buffer lists. Texture initialization checks
  versions and backend allocations so changes, disposal and resizing still take effect. Bone matrices and
  per-draw uniforms share one 8 MiB buffer and upload. Persistent material uniforms use 256 KiB pages
  allocated on demand.

## Resource checks before the fixed scale change

At the former adaptive phone resolution with baseline WebGPU limits, no optional features and a 402 × 760 touch viewport at 3× pixel density,
[the phone test](../tools/phone.mjs) measured the following live buffers and textures on Chromium.
These are allocation estimates on a test machine. Physical iPhone memory usage and frame times still need device testing.

| Island | Resources | MB |
| --- | ---: | ---: |
| Berry | 324 | 463 |
| Volcano | 381 | 382 |
| Cherry | 611 | 491 |
| Banana | 598 | 441 |
| Grape | 494 | 416 |
| Cotton | 399 | 287 |

The previous CPU visibility implementation used 402 MB on Banana, 336 MB on Grape and 240 MB on Cotton in
earlier touch tests. The shared renderer keeps GPU visibility buffers and includes the same grass on all devices.
Cherry is closest to the 500 MB budget. Recheck that island after adding geometry or render targets.

## Coverage

| Technique | Coverage | Evidence and decision |
| --- | --- | --- |
| 1. Frustum culling | Established | [World](../src/gpu/world.ts) tests plants and clusters against six planes. [Painter](../src/gpu/painter.ts) checks ordinary meshes. Keep the conservative bounds for moving shapes. |
| 2. Occlusion culling | Selective | [Behind](../src/gpu/behind.ts) uses the previous depth image to skip hidden clusters and plants on the GPU. It backs off when the view changes too much. Avoid reading depth back to the CPU. |
| 3. Draw call batching | Selective | Repeated plants and pickups use instancing. [Pages](../src/gpu/pages.ts) shares buffers. World compacts visible clusters into a shared index buffer and submits one draw per active mesh and detail level. |
| 4. Level of detail | Selective | [Trees](../src/environment/trees.ts), [ground cover](../src/environment/verge.ts) and [volcano terrain](../volcano/render/sight.ts) have simpler distant geometry. Keep the current transitions. Look for savings in how the renderer chooses these shapes. |
| 5. Billboard impostors | Selective | [Cherry blossoms](../cherry/stage/bower.ts) use camera-facing cards. There is no general replacement of distant trees or buildings with flat images. Avoid changes to silhouettes and parallax as the camera turns. |
| 6. Light baking | Established | Five islands load a [baked light volume](../src/render/lattice.ts) from `light.bin`. [Cotton](../cotton/render/cave.ts) builds a [lamp volume](../src/render/mood.ts) at setup. Keep moving lights and time of day dynamic. |
| 7. Object pooling | Selective | [Sparks](../src/render/sparks.ts) cycles through 190 reusable particles. Painter still allocates arrays and records while drawing. Profile pauses before adding more pools. |
| 8. Mesh quantization | Unused for vertex attributes | [Pages](../src/gpu/pages.ts) converts attributes to floats and [Programs](../src/gpu/programs.ts) binds float32 formats. Some indices already use 16 bits. Investigate compact vertex data only if memory or bandwidth is limiting. |
| 9. Trim sheets | Unused, low priority | [Foliage](../src/art/foliage.ts) has a generated texture atlas. Repeating architectural details use geometry and procedural materials. A trim sheet would require new UV and shading work with uncertain savings. |
| 10. Tree shaking | Established | The [production build](../vite.game.ts) removes unused code. Separate island entries share chunks. The [offline cache](../door/sw.js) fetches the full build, so chunk splitting alone does not reduce its total size. |
| 11. Audio synthesis | Established | [The player](../shell/sound/player.ts) streams synthesized stereo blocks ahead of playback from a worker. [Sound effects](../../src/audio/sfx/sfx.ts) also come from code. Preserve audio timing. |
| 12. Procedural generation | Established | [Grape Jungle](../grape/stage/island.ts) shows how authored locations, seeded planting and generated meshes fit together. Profile generation separately from rendering if island startup is slow. |

## Verification

Run from `graphics/` with two production builds. Use the same machine, canvas size and camera locations.
Run GPU comparisons sequentially on machines with limited graphics memory.

```sh
node tools/checks.mjs
SERIAL=1 node tools/two-builds.mjs "$before" "$after"
node tools/phone.mjs "$after"
node tools/apple.mjs "$after"
node tools/poor.mjs "$after" /tmp/minimum
node tools/veil.mjs "$after"
node tools/bench.mjs "$before" /tmp/before.json
node tools/bench.mjs "$after" /tmp/after.json
node tools/bench.mjs --compare /tmp/before.json /tmp/after.json
```

Check pictures and gameplay state in both orientations. Use `veil.mjs` for triangle counts from indirect arguments.
The ordinary renderer counter only knows the size of direct draws. Compare script and GPU times separately.
Repeat on a physical iPhone in Safari, moving between open terrain and enclosed areas and rotating the device.
Watch for missing terrain, misplaced rocks, detail changes, black frames and reloads.
