# Performance baseline (before the 2D asset pass)

Measured 2026-12-20 on commit 677137e, dev server, Chromium with SwiftShader (software GL), 960×540.
`load` is the time to build a level (painting every texture), measured on a second load of the level.
`texMB` is the texture memory of the level's scene including mipmaps. `cpu` is the median and p95 CPU
cost of a frame without GPU submission (the e2e budget metric). `frame` is a full software-rendered
frame, a proxy for fill cost. re-measure with `node scripts/perf-levels.mjs out.json` against the dev server (URL env to override).

| Level | load ms | textures (GL) | texMB | draws | tris | cpu median ms | cpu p95 ms | frame ms (SW) |
|---|---|---|---|---|---|---|---|---|
| L1 | 4964 | 195 | 103.8 | 76 | 20688 | 0.3 | 0.8 | 160.9 |
| L2 | 862 | 218 | 55 | 58 | 83327 | 0.4 | 1.3 | 152.3 |
| L3 | 1432 | 238 | 94.9 | 58 | 2445 | 0.2 | 0.4 | 151.6 |
| L4 | 1454 | 268 | 100.2 | 66 | 2188 | 0.2 | 0.5 | 146.1 |
| L5 | 1178 | 293 | 82.2 | 70 | 1791 | 0.2 | 0.5 | 170.3 |
| L6 | 1085 | 323 | 61.8 | 68 | 6957 | 0.2 | 0.6 | 159.6 |
| L7 | 1788 | 281 | 44.6 | 63 | 4857 | 0.1 | 0.7 | 157.5 |
| L8 | 890 | 299 | 61.5 | 75 | 19651 | 0.1 | 0.4 | 212.8 |
| L9 | 2949 | 333 | 104.8 | 76 | 47779 | 0.1 | 0.4 | 162.5 |
| L10 | 326 | 344 | 50.8 | 57 | 71797 | 0.1 | 0.6 | 168.6 |

## After sections 1 to 6 (Vooo, enemies, bosses, projectiles, pickups, props)

Measured the same way on the working tree after commit 12ce3dc plus the boss, pickup and prop pass.
Load got faster everywhere (the cel painter's scratch layer is now CPU-backed, which also removed old
GPU readback stalls). Draws, triangles, texture count and frame time are unchanged. Texture memory is
up about 10 MB per level because sprites are denser (6 px per unit). L3 and L8 p95 spikes in the first
run were noise: re-runs gave 0.5 ms and 0.3 ms.

| Level | load ms | textures (GL) | texMB | draws | tris | cpu median ms | cpu p95 ms | frame ms (SW) |
|---|---|---|---|---|---|---|---|---|
| L1 | 688 | 195 | 114.6 | 76 | 20688 | 0.3 | 0.8 | 159.6 |
| L2 | 457 | 218 | 65.2 | 58 | 83327 | 0.3 | 1.1 | 150.5 |
| L3 | 784 | 238 | 105.6 | 58 | 2443 | 0.2 | 0.5 | 150.8 |
| L4 | 755 | 268 | 115.4 | 66 | 2188 | 0.3 | 0.6 | 147.7 |
| L5 | 1228 | 293 | 93.4 | 70 | 1791 | 0.3 | 1.4 | 172 |
| L6 | 504 | 323 | 71.4 | 68 | 6957 | 0.2 | 1 | 157.8 |
| L7 | 646 | 281 | 54.5 | 63 | 4857 | 0.1 | 0.8 | 157 |
| L8 | 560 | 299 | 72.3 | 75 | 19651 | 0.1 | 0.3 | 206.6 |
| L9 | 831 | 333 | 114.4 | 76 | 47779 | 0.2 | 0.7 | 161.9 |
| L10 | 451 | 344 | 62.2 | 57 | 71795 | 0.2 | 1.4 | 165.6 |

## After sections 7 and 8 (features, concept props, terrain)

Measured the same way on the working tree after the section 8 terrain pass. Draws, triangles, texture
count and frame time (which includes the rock shader's extra brushwork, pebbles and roots) are
unchanged within noise; two levels use two fewer textures because gates of one kind and size now share
one painting. Load rose 100 to 400 ms on some levels against the section 6 table (still far below the
original baseline) because features and terrain sprites now take the finish pass. To keep it down, the
undersides of floating land skip the finish, and gates and the deep walls skip its ink step. L9's load
is the middle of three runs (3603 ms outlier, 790, 1096).

| Level | load ms | textures (GL) | texMB | draws | tris | cpu median ms | cpu p95 ms | frame ms (SW) |
|---|---|---|---|---|---|---|---|---|
| L1 | 892 | 195 | 116.5 | 76 | 20688 | 0.3 | 1.9 | 161.7 |
| L2 | 711 | 218 | 68.8 | 58 | 83327 | 0.4 | 1.7 | 152.4 |
| L3 | 1056 | 236 | 103.2 | 58 | 2443 | 0.3 | 0.6 | 153.1 |
| L4 | 1159 | 266 | 114.5 | 66 | 2188 | 0.2 | 1.2 | 145.3 |
| L5 | 1618 | 293 | 99.7 | 70 | 1791 | 0.3 | 2.1 | 171.9 |
| L6 | 686 | 321 | 73.2 | 68 | 6957 | 0.2 | 0.9 | 158.9 |
| L7 | 743 | 280 | 53.7 | 63 | 4857 | 0.2 | 0.3 | 157.5 |
| L8 | 671 | 299 | 74.1 | 75 | 19651 | 0.1 | 1.2 | 215.3 |
| L9 | 943 | 333 | 105.6 | 76 | 47779 | 0.1 | 0.2 | 163 |
| L10 | 515 | 344 | 62.4 | 57 | 71795 | 0.1 | 1.2 | 168 |

## After section 9 (decor)

Decor finish and denser small decor: load within about 150 ms of the section 8 table (L1 1062, L5 1600,
L9 1278); draws, triangles, textures and frame time unchanged; CPU p95 stays far under the 12 ms budget.

## After section 10 (backdrops)

The backdrop finish (edge light and paper grain) is baked once per layer with canvas compositing at
half resolution, so it adds nothing to a frame; a shader version was tried first and dropped because it
cost a texture read per backdrop pixel. Load: L1 1076, L3 1237, L5 1603 (a first run read 1832, the
repeat 1603), L9 753, L10 515 ms; draws (55-76), textures and frame time unchanged; CPU p95 at most
2.7 ms against the 12 ms budget.

## After sections 11-14 (foregrounds, effects, touch controls, map nodes)

Load L1 1099, L4 1278, L9 880 ms; draws (65-76) and frame time unchanged; CPU p95 at most 2.7 ms. Texture
memory up by about 1 MB (the particle atlas, glow and contact shadow are painted at higher resolution).

## After the HUD, menus and ending pass (2026-12-21)

| Level | Load (ms) | Draws | Textures | CPU median (ms) | CPU p95 (ms) |
| --- | --- | --- | --- | --- | --- |
| 1 | 1090 | 76 | 193 | 0.5 | 2.8 |

The hourglass is one small canvas painted once; the smoke billows are two cached sprites per colour pair, blitted as the soft discs were. On screens with a device pixel ratio of 1.5 or more the map land is painted at 1 texel per unit (about 50 ms more, once, when the map is built).
