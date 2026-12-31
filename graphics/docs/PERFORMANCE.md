# Faster frames with the same picture

The changes below preserve resolution, detail distances, lighting, shadows, reflections, animation and the 60 fps cap. Safari and iPhone use CPU selection. Other browsers typically let the GPU choose what to draw.

This assessment covers the six playable 3D islands at `972bbf5`. The older 2D game supplies the audio. Paths below start in `graphics/` unless indicated.

## Implementation results

- **Tile batching.** The 32 views below now return 165 ranges with no further joins. The original and batched builds matched pixel for pixel in 28 wide and tall playback captures across Grape and Cotton.
- **Plant selection.** The CPU classifies each visible plant once, retaining the original order and fade bytes in each detail level. The ordered selections matched the previous algorithm in 160 views including reflections and shadows. In an isolated Node benchmark of 16 main-camera views per island, median time per selection fell from 0.738 to 0.448 ms for Grape and from 0.344 to 0.213 ms for Cotton. These timings exclude drawing.
- **Sorting Tower.** Fixed brass hoops and horns now participate in instance culling. All four views inside the tower matched exactly on each path. The CPU path submitted 93,360 to 153,216 fewer triangles per sampled view. GPU indirect triangle counts are incomplete, so use the CPU figures for this comparison.
- **Temporary storage.** A Grape allocation profile identified repeated texture initialization and vertex buffer list creation. The renderer reuses fixed page bindings and checks texture versions against the current backend record. Changing meshes keep separate buffer lists. The renderer still initializes textures after changes, disposal or reallocation.
- **Mesh storage.** Sorting a mesh into tiles preserves its original 16-bit or 32-bit index width. All vertex attributes retain their original precision. The GPU path still combines indices in a 32-bit list. [Phone emulation](../tools/phone.mjs) reported the following resource totals before and after the storage change.

| Island | Before | After | Saved |
| --- | ---: | ---: | ---: |
| Banana | 414 MB | 402 MB | 12 MB |
| Grape | 342 MB | 336 MB | 6 MB |
| Cotton | 243 MB | 240 MB | 3 MB |

Browser checks used Chromium with a Tesla T4. Berry and Banana each passed three window sizes. The last three changes combined matched all 14 CPU-path playback captures on Banana. Separate runs varied too much to establish an overall frame-rate improvement. Real iPhone frame pacing remains to be measured.

## Coverage at the original revision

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

## Implementation and verification guide

Run the first experiment, then let the timings choose the next one. The [previous five-island measurements](WEBGPU.md#measures) put script time above GPU time on the test machine. Recheck both on all six islands. The two paths can have different bottlenecks.

### 0. Record a baseline for each path

- Build the unchanged revision in a separate worktree. Keep both production builds, revision IDs, browser version, device, viewport, actual render dimensions and quality settings. Run one benchmark at a time. Use the same camera routes and wait for warmup.
- Use [bench.mjs](../tools/bench.mjs) for the normal path. Use `HAND=1 QUALITY=Light` for CPU selection. The benchmark checks that the CPU selector is active and records the option in its JSON.
- WebGPU `draws` now comes from the renderer. Older reports counted timestamp samples, which can cover several draws. For tiled meshes, count submitted spans and indices by pass. Keep instrumentation out of timed runs.
- Start with Grape and Cotton on Light for CPU selection, then Grape and Banana on High for forest and factory scenes. Repeat on an iPhone with the same settings before claiming a Safari gain. Record frame intervals and missed 16.7 ms frames on device, including turns, doorways, water and fights.

### 1. Batch adjoining tile draws on the CPU path

**First commit.** In [Hands.cut](../src/gpu/hands.ts), after the existing frustum test, extend the previous visible range only when its end equals the next start. Otherwise append a new pair. Keep the immutable index buffer, its base offset, and the original tile order. [Painter.draw](../src/gpu/painter.ts) already accepts variable-length ranges. Leave culling decisions and GPU indirect draws alone.

**Proof.** Extend [hands.spec.ts](../checks/hands.spec.ts) with all visible, none visible, a gap between visible tiles, a short last tile and a moved mesh. Compare the entire ordered index sequence with the unmerged result. Test both index offsets and nonzero page bases. Rerun the probe. On the same scenes the selector should now return 165 ranges and find no further joins. Confirm equal triangle counts in depth, colour and shadow passes. Keep only if actual device timings improve.

### 2. Avoid repeated selection and individual draws

Choose the experiment that matches the slower path. Give each its own commit so either can be reverted independently.

- **CPU selection.** If `Hands.pick` is expensive in leafy views, classify each visible instance once. In the original build a plant with near and far shapes can visit the same group twice. Write near picks directly and far picks into reusable scratch space, then append them in order. Keep distance tests, fading bits, clipping and shadow rules identical. Compare ordered IDs, fade values and draw ranges against the current implementation at the exact switching distances and just to either side. Include mirrors and both shadow widths. Drop this change if copying the far picks costs more than the second scan.
- **GPU selection.** Run [outsiders.mjs](../tools/outsiders.mjs) and correlate its list with expensive draws from `DEAR=8`. Follow the most expensive recurring opaque group through [World.enter and World.take](../src/gpu/world.ts). Fix registration at its source if the group really stays still, or instance identical geometry and materials where that reduces calls. Preserve per-object visibility, transforms, shadows and order. Check the group during puzzles and cutscenes. Leave animated, transparent, callback-dependent and changing objects on their current path. Check for missing geometry with `veil.mjs`.

### 3. Reuse temporary storage where it prevents stalls

If allocation traces line up with slow frames, start with the span arrays in `Hands.cut` or the per-pass item lists in `Painter`. Measure one at a time. A depth pass can call `between` before colour and motion rendering have finished with the outer list. Give nested draws separate storage, clear stale references, and release only after the last consumer. Exercise repeated reflections, resize, respawn and long fights. Compare 90th-percentile script time, worst frame intervals, garbage collection pauses and retained heap. Skip pooling if the pauses have another cause.

### 4. Consider vertex storage only under memory pressure

A [standard generated vertex](../src/art/mesh.ts) has 14 floats, or 56 bytes before indices. Use `LIST=20 node tools/phone.mjs "$after"` to identify the largest allocations. If vertex pages dominate, look for repeated or constant attributes first. Only pack values that reconstruct exactly in the shader. Check actual ranges and round trips, including mask channels used for wind and material selection. Keep positions, collision data and normals intact. Reject lossy quantization, visible changes, extra startup stalls or a net increase in buffer count that threatens phone compatibility.

## How to decide what ships

Run from `graphics/` with `before` and `after` set to absolute paths of the two built game directories. Use separate results for each path and quality. The example uses the default High setting on the normal renderer. Set `SERIAL=1` for `two-builds.mjs` if loading both builds at once exhausts the GPU.

```sh
results=$(mktemp -d)
node tools/bench.mjs "$before" "$results/before.json"
node tools/bench.mjs "$after" "$results/after.json"
node tools/bench.mjs --compare "$results/before.json" "$results/after.json"
node tools/bench.mjs --floor "$results/after.json"
node tools/two-builds.mjs "$before" "$after"
BOTH_HAND=1 node tools/two-builds.mjs "$before" "$after"
HAND=1 node tools/two-builds.mjs "$after" "$after"
node tools/veil.mjs "$after"
node tools/phone.mjs "$after"
```

1. **Same picture and play.** Require the existing comparisons to pass. The `HAND=1` command compares two rendering paths in the candidate. Also capture baseline and candidate with `&hand` on **both** sides for CPU changes. Compare identical inputs, game state and camera positions. Inspect moving foliage, thin edges, shadows, water and fast turns in wide and portrait views. Investigate any repeatable difference, even within the tool's tolerance. Black frames, lost devices and skipped comparisons give no evidence of parity.
2. **Meaningful gain.** Alternate at least three pairs of runs and measure baseline variation first. Keep a change only if the target metric improves beyond that variation and the benefit repeats without a consistent regression elsewhere. Compare per-island GPU time, median and 90th-percentile script time, startup, memory and on-device frame pacing. Lower draw counts alone do not qualify.
3. **Release.** Preserve the existing 1.35× GPU and script floor against the old game on comparable hardware. Its reference covers only the first five islands, so compare Cotton directly with its baseline. Run the [release checks](MAKING.md) for the final code revision. Record the results and device coverage with each change. Revert any change that fails the visual or timing checks.
