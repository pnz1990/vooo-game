# Faster frames with the same picture

Start with adjacent tiles on Safari and iPhone. We can issue fewer draw calls while keeping every visible triangle in its original order. Then profile the cost of drawing objects individually and allocating temporary objects. Keep the current resolution, detail distances, lighting, shadows, reflections, animation and 60 fps cap.

This assessment covers the six playable 3D islands at `972bbf5`. The older 2D game supplies the audio. Paths below start in `graphics/` unless indicated.

## What Vooo already uses

**Established** means the technique already covers its intended use well. **Selective** means there is a specific limit to its coverage. Neither rating promises a speedup from doing more.

| Technique | Coverage | Evidence and decision |
| --- | --- | --- |
| 1. Frustum culling | Established | [World](../src/gpu/world.ts) tests plants and clusters against six planes. [Hands](../src/gpu/hands.ts) tests groups, instances and tiles on the CPU. [Painter](../src/gpu/painter.ts) checks ordinary meshes. Keep the conservative bounds for moving shapes. |
| 2. Occlusion culling | Selective | [Behind](../src/gpu/behind.ts) uses the previous depth image to skip hidden clusters and plants on the GPU. It backs off when the view changes too much. Safari uses the CPU path without this test. Avoid reading depth back to the CPU. |
| 3. Draw call batching | Selective | Repeated plants and pickups use instancing. [Pages](../src/gpu/pages.ts) shares buffers and World replays recorded draw commands. Those commands still contain individual draws. Adjacent visible tiles are the clearest opportunity. |
| 4. Level of detail | Selective | [Trees](../src/environment/trees.ts), [ground cover](../src/environment/verge.ts) and [volcano terrain](../volcano/render/sight.ts) have simpler distant geometry. Keep the current transitions. Look for savings in how the renderer chooses these shapes. |
| 5. Billboard impostors | Selective | [Cherry blossoms](../cherry/stage/bower.ts) use camera-facing cards. There is no general replacement of distant trees or buildings with flat images. Avoid changes to silhouettes and parallax as the camera turns. |
| 6. Light baking | Established | Five islands load a [baked light volume](../src/render/lattice.ts) from `light.bin`. [Cotton](../cotton/render/cave.ts) builds a [lamp volume](../src/render/mood.ts) at setup. Keep moving lights and time of day dynamic. |
| 7. Object pooling | Selective | [Sparks](../src/render/sparks.ts) cycles through 190 reusable particles. Hands and Painter still allocate arrays and records while drawing. Profile pauses before adding more pools. |
| 8. Mesh quantization | Unused for vertex attributes | [Pages](../src/gpu/pages.ts) converts attributes to floats and [Programs](../src/gpu/programs.ts) binds float32 formats. Some indices already use 16 bits. Investigate compact vertex data only if memory or bandwidth is limiting. |
| 9. Trim sheets | Unused, low priority | [Foliage](../src/art/foliage.ts) has a generated texture atlas. Repeating architectural details use geometry and procedural materials. A trim sheet would require new UV and shading work with uncertain savings. |
| 10. Tree shaking | Established | The [production build](../vite.game.ts) removes unused code. Separate island entries share chunks. The [offline cache](../door/sw.js) fetches the full build, so chunk splitting alone does not reduce its total size. |
| 11. Audio synthesis | Established | [The player](../shell/sound/player.ts) streams synthesized stereo blocks ahead of playback from a worker. [Sound effects](../../src/audio/sfx/sfx.ts) also come from code. Preserve audio timing. |
| 12. Procedural generation | Established | [Grape Jungle](../grape/stage/island.ts) shows how authored locations, seeded planting and generated meshes fit together. Profile generation separately from rendering if island startup is slow. |

## Evidence for the first experiment

From `graphics/`, run `node tools/tile-ranges.mjs` with Node 24 and the project dependencies. The [probe](../tools/tile-ranges.mjs) builds the land and static scenery, then asks the CPU tile selector what it sees from the start and hub in eight directions each. It counts consecutive index ranges **within each mesh**. A gap starts a new draw.

| Island and location | Selected ranges | Draws if joined |
| --- | ---: | ---: |
| Grape Jungle, start | 295 | 47 |
| Grape Jungle, hub | 375 | 64 |
| Cotton Candy Caverns, start | 137 | 27 |
| Cotton Candy Caverns, hub | 146 | 27 |
| **32 views in total** | **953** | **165** |

This would remove 788 calls for the sampled tiles, about 25 per view in one pass. The probe omits other draws, game-specific visibility changes and additional passes. It runs without a GPU. Only an on-device comparison can establish how many milliseconds this saves.

For comparison, two in-memory Vite builds with Node 24 on the same revision produced 1,737,666 gzip bytes with defaults and 1,772,991 with `build.rollupOptions.treeshake=false`. These are sums over the 48 JavaScript chunks, each compressed separately with Node's `gzipSync`. The 35,325-byte saving concerns download size. It gives no reason to prioritize bundler work for frame rate.
