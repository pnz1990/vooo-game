# 2D asset quality pass: checklist

Started 2026-12-20. Scope: **the 2D game only** (`src/`). The 3D projects (`adventure/`, `graphics/`, the
title's 3D overlook) are out of scope.

Goal: every asset visibly better (resolution, texture, overall look), to a studio standard, in the house
style of the art bible: painterly cel shading, 2–3 flat tone steps, coloured ink (never black), a
warm rim light from the upper left, cool tinted shadows, brushed gouache texture. No frame-rate cost.

How each asset is done:
1. Painted large in the asset gallery (`gallery.html?g=<group>`, dev server) and judged against the bar.
2. Repainted where the design or rendering falls short (shape language, materials, detail, palette).
3. Finished with the shared studio pass (`src/render/art/finish.ts`): coloured ink, rim light, cool core
   shadow, reflected light, gouache grain, base occlusion, tuned per family.
4. Checked in game, then committed and pushed to `main` after the local gate.

Performance guard: `docs/PERF_BASELINE.md` holds the before numbers (load, texture memory, draw calls,
CPU frame) per level; every push is compared against it.

Legend: `[x]` done and pushed · `[ ]` not done yet. Each done line says what changed.

## 0. Tools
- [x] Asset gallery page (`gallery.html`, `lab/gallery.ts`): every painter, large, on light and dark cards, with a before/after finish preview (`&fin=`)
- [x] Studio finish pass (`src/render/art/finish.ts`): ink, rim, shade, bounce, grain, AO in one sweep, presets per family
- [x] Performance baseline (`docs/PERF_BASELINE.md`)

## 1. Vooo and friends
- [x] Vooo head (normal, blink, shout, hurt, happy): cel-painted hood with fold wedges, a stitched rolled brim and shadowed cowl; fringe in four lit locks; detailed irises, tapered lashes and brows; 7 px/unit (was 4). Eyes rebalanced after playtest: a gentle three-quarter turn with a matched pair (the far eye only a touch narrower), nose and mouth centred under them
- [x] Vooo torso: cel tunic with fold shapes and a lit hem, a stitched belt, a brass buckle, a leaf-cut mantle and clasp (the unused front-facing torso, arm and leg painters were removed)
- [x] Vooo arms: gathered linen sleeve; laced bracer with a brass band; a real fist with a wrapped thumb and knuckle creases
- [x] Vooo legs: wool trousers with a knee fold; boot with a stitched cuff, instep crease, lit toe cap, sole and heel
- [x] Vooo cape: three uneven folds with lit ridges, a shaded collar, an embroidered and stitched hem band
- [x] Pip (in-level sprite): a cel-lit golden seed with an inner light, coat stripes, a two-leaf sprout and four veined, blue-tipped wings (the wings are no longer cut by a round mask)
- [x] Hen (cuckoo) and wing: cel feathers, three tail plumes, breast scallops, a lobed comb and wattle, a two-part beak, scaled legs and toes, a heavy-lidded eye
- [x] Dialogue portraits: 256 px (was 168, soft on HiDPI); a bevelled, engraved gold medallion with a recessed vignette; Grandmother Bramble repainted (cel leaf clumps, berries, bark crevices, moss, a heartwood face); new Pip. Bosses follow their own repaints (section 3)

## 2. Enemies
All enemies are now painted at 6 px/unit (was 4) and get the studio finish (coloured ink, rim light, cool core shadow, gouache grain). The shared fruit face was redrawn: lidded eyes with a cream white, a bead pupil with two catch-lights, tapered brows, and teeth and tongue, all in each creature's own deep ink instead of black.
- [x] Strawberry (all faces) and its limbs: a scalloped shadow from the leaf crown over the shoulders, warm light through the flesh at the lit rim, a crisp glint
- [x] Zoomer (flaming strawberry): same body, a gold rim light; flame crown with a white-hot heart and sparks
- [x] Pea pod: cel shell with its pale inside along the lip, veins, a lit seam ridge, a stem cap; cel peas with glints
- [x] Cherry pair: finish pass over the cel bodies and stems
- [x] Banana: peel facets, a green blush at the stem, sugar spots, a cut woody stem, a face inked in deep brown
- [x] Grape bunch: every grape has the dusty bloom and a reflected light; violet-inked face
- [x] Lolli (LolliHopper): cel wooden stick; a glassy disc whose three swirl ribbons are lit along their edge, a cool shade crescent and an inner rim light
- [x] Floss (cotton candy): plum-inked face, a white rim light and a violet core shadow
- [x] Mallo (marshmallow): a gently bulging cel side with powdered sugar speckle, a toasted top with an unbrowned ring
- [x] Crab: tapered jointed cel legs and stalks, serrated pincers, lit studs and a dark band along the shell rim; cel stalk eyes with catch-lights
- [x] Puffer (and puffed): cel body, a ray-lined tail and fin, tapered lit spines, a belly with its own shade
- [x] Urchin: two rows of tapered needles glowing at the tips, rows of tubercles catching violet light, a violet rim
- [x] Angler (and gape): mottled cel hide, ray-lined tail, translucent lit teeth, a throat glowing with the lure's cyan, glowing photophores, a heavy brow
- [x] Jelly: layered translucent bell with a thick rim band and inner bell, ruffled oral arms, beaded tentacles, a four-lobed glowing heart
- [x] Shrimp (and raised): armour segments lit on their leading edges, a three-blade fan tail, jointed legs, a cel claw
- [x] Enemy accessories: leaf crown, mitts (a cuff seam), shoes (a sole and laces), all at 6 px/unit with the finish

## 3. Bosses
- [ ] Jan the Giant Strawberry
- [ ] Speedy Strawberry Triplets
- [ ] Cherry King Pitt (and crown)
- [ ] Bannamageddon (tractor banana)
- [ ] Grapezilla
- [ ] Sir Floofalot
- [ ] King Neptune Sponge
- [ ] Abyssal Great White Shark
- [ ] Boss accessories: big fists, glove, dizzy stars, flame crown

## 4. Projectiles and hazards in flight
- [x] Pea, grapeshot: cel pea with a glint; grapeshot with the bloomed grape and tapered cross eyes
- [ ] Banana peel (and flap), missile, bomb (and lit)
- [x] Sticky orb and splat: cel sugar with a glassy rim, glossy molten bubbles
- [ ] Water jet, sea bubble, snap shot (snap shot done: a shock ring and a refraction crescent)
- [ ] Barrel
- [ ] Protection bubble (shield)

## 5. Pickups and items
- [ ] Gem (brilliant) and hex gem
- [ ] Heart pickup, filigree heart, heart container
- [ ] Star seed
- [ ] Memory orb
- [ ] Silver note, pearl clam
- [ ] Items: acorn shield, slingshot, thorn sword, wind boots, bubble, melodica (and held melodica)

## 6. Props
- [ ] Treasure chest (body, lid, inside, mouth; plain and royal)
- [ ] Chest "Open" prompt
- [ ] Checkpoint lantern (off, on)
- [ ] Signs (every icon)
- [ ] Flag pole and cloth
- [ ] Gate (per theme)
- [ ] Saw and housing
- [ ] Lamp (off, on)
- [ ] Bell
- [ ] Cloud bridge
- [ ] Pebble
- [ ] Valve and pipe
- [ ] Anchor and rack
- [ ] Barrel chute
- [ ] Song tablet and song gate

## 7. Features and concept props
- [ ] Burrow (meadow, volcanic, pipe)
- [ ] Updraft flower, lily, vents
- [ ] Switch (off, on)
- [ ] Stone gate, steel shutter, carved gate
- [ ] Mushroom (bounce)
- [ ] Steam vent, pipe mouth, floor vent
- [ ] Chain mount, chain link, hook, vine link and knot
- [ ] Tangle, web
- [ ] Brazier (lit, cold, volcanic) and flame
- [ ] Heavy stone and pressure plate
- [ ] Eye and eye post
- [ ] Crate
- [ ] Deep rock and rim, crystal block, tunnel fixture
- [ ] Stone lantern (off, lit)
- [ ] Rune seal (off, on)
- [ ] Lily and wilted lily
- [ ] Plank platform, rope bridge
- [ ] Geodes
- [ ] Cushion and spring (marshmallow)

## 8. Terrain (per world)
- [ ] Ground top edge: meadow
- [ ] Ground top edge: ridge (volcano)
- [ ] Ground top edge: grove (cherry sky)
- [ ] Ground top edge: factory
- [ ] Ground top edge: jungle
- [ ] Ground top edge: caverns
- [ ] Ground top edge: marshmallow
- [ ] Ground top edge: bay
- [ ] Ground top edge: deep
- [ ] Ground top edge: rift
- [ ] Rock body shader (all worlds): anti-aliased stones and seams, richer strata
- [ ] Platforms (wood, stone, blossom, basalt, steel), crumble blocks, movers
- [ ] Conveyor belt, syrup, pits, lava, water surface

## 9. Decor (per world)
- [ ] Meadow decor
- [ ] Ridge (mine) decor
- [ ] Grove decor
- [ ] Factory decor
- [ ] Jungle decor
- [ ] Caverns decor
- [ ] Marshmallow decor
- [ ] Bay decor
- [ ] Deep decor
- [ ] Rift decor

## 10. Backdrops (parallax, per world)
- [ ] Berry Island
- [ ] Strawblaze Volcano
- [ ] Cherry Sky (grove)
- [ ] Banana Factory
- [ ] Grape Jungle
- [ ] Cotton Candy Caverns
- [ ] Marshmallow Mountains
- [ ] Bubble Bottom Bay
- [ ] Challenger Deep
- [ ] The Memory Rift
- [ ] Clouds, mist, light shafts

## 11. Foreground (per world)
- [ ] Foreground plants and frames, all worlds

## 12. Effects
- [ ] Particle atlas (sparkles, leaves, embers, petals, snow, bubbles, dust)
- [ ] Glow, contact shadow
- [ ] Floating score text
- [ ] Sword swoosh, aim reticle

## 13. HUD and menus
- [ ] Hearts
- [ ] Gem counter, timer, pause button
- [ ] Level banner and region card
- [ ] Checkpoint pill, dialogue box
- [ ] Boss name and health bar
- [ ] Pause and settings menus
- [ ] Touch controls

## 14. World map and screens
- [ ] Island land and shallows
- [ ] Map nodes (disc, flag, heart, lock, ring, numbers)
- [ ] Map clouds, sky isle, rift, waterfall, whirl
- [ ] Level card thumbnails
- [ ] Victory art and ending
