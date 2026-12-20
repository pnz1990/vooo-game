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
