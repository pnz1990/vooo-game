# Release checks

## acdfcbb • first public build

The [workflow](https://github.com/pnz1990/vooo-game/actions/runs/50144917876) deployed both builds. The qa live scenario saw the root URL return VOOO (200) and the 3D app and render worker respond 200. The test started the published game, walked to Bramble, opened her dialogue, saved and reloaded to Continue. Root typecheck and Vitest excluding bot tapes passed, 553 tests and two skips. Original game sources are unchanged from b63d192. Untracked docs/RENDER_AUDIT.md and six scripts/_*.mjs predate the work.

The renderer host has eight vCPUs, no exposed /dev/dri, Node 24.23, Playwright Chromium 1255 and Vulkan via ANGLE SwiftShader. The GPU timer extension is unavailable. Run `npm --prefix adventure run qa -- profile` for two traversals with synchronous readback. The benchmark advances six simulation ticks, turns and moves, renders, then blocks until pixels are available. This deliberately serialises command submission and rendering. CPU submit time can include backpressure. GPU time remains null if unsupported. Frame percentiles below are estimates from short samples. Costs by section are visible object budgets before camera frustum rejection. Renderer totals can include additional shadow passes. Byte counts exclude driver allocations. The first interval includes one extra preparation render to configure quality. Do not use these software numbers as evidence of desktop GPU speed.

| Commit | Pixels | Frames | Submit p50 / p95 ms | Fenced p50 / p95 ms | Last calls / triangles |
| --- | --- | ---: | ---: | ---: | ---: |
| acdfcbb balanced | 1920 × 1080 | 24 | 4.9 / 8.8 | 1672.6 / 2493.9 | 215 / 865647 |
| acdfcbb performance | 652 × 367 | 24 | 2.5 / 5.2 | 503.6 / 569.2 | 133 / 536417 |
| LOD balanced | 1920 × 1080 | 24 | 3.7 / 8.4 | 1461.7 / 1989.8 | 214 / 709999 |
| LOD performance | 652 × 367 | 24 | 2.3 / 3.2 | 386.3 / 462.1 | 133 / 385521 |

The first profile identified high full-screen shading cost, excess distant and underwater geometry and a high shadow budget. The sky now draws at the end of the opaque pass. Mesh density falls with distance at sea, and four terrain resolutions preserve common edge vertices. Cached grass patches have an eviction limit. The location audit caught eight hard-to-reach optional pickups and a route beneath a tower. These now use a clearance pass or amended placement.

## What to check on a hardware GPU

Benchmark a fresh start and repeated routes at 1080p for at least 10 minutes. Log adapter, browser, viewport, resolution, frame percentiles, peak heap, VRAM if available and shader compilation hitches. Look for a sustained 16.7 ms frame budget without lowering resolution. Physically test gamepad mapping, room calibration, repeated notes, the 32-key instrument and live microphone refusal.

The LOD profile predates the smaller bead and button meshes included with the patch. Use `qa -- cast` for the generated character sheet. `qa -- asset-boss2-35 asset-vooo-180` rotates a specimen by any angle in degrees. `qa -- live` tests the Pages installation with an isolated ephemeral browser profile.
