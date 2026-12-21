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

**Status (2026-12-21): all 133 items done and pushed.** Load time, draw calls and frame time are
unchanged against the baseline; texture memory is about 1 MB higher (see `docs/PERF_BASELINE.md`).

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
Every boss now gets the boss finish (coloured ink, a wide rim light, a broad cool core shadow, gouache grain) at 4 px/unit, which keeps their texture memory in check.
- [x] Jan the Giant Strawberry: legs recast as one cel form per side, with a knee crease and a lit toe cap; the new berry body with the crown's scalloped shadow
- [x] Speedy Strawberry Triplets: cel sneakers with soles and laces
- [x] Cherry King Pitt (and crown): velvet capes in cel with lit fold lines; ermine collars and hems as cel fur with proper ermine tails; the crown gains engraving, dents and glints on its studs
- [x] Bannamageddon (tractor banana): a cut woody stem, brown-inked face, cel road wheels with hub bolts, scuffs on the chassis
- [x] Grapezilla: boss finish over the cel painting
- [x] Sir Floofalot: boss finish over the cel painting
- [x] King Neptune Sponge: boss finish over the cel painting
- [x] Abyssal Great White Shark: boss finish over the cel painting
- [x] Boss accessories: big fists (knuckles and finger creases), glove (a padded seam, a laced cuff), dizzy stars (chubby cel stars in amber ink), flame crown (done with the enemies)

## 4. Projectiles and hazards in flight
- [x] Pea, grapeshot: cel pea with a glint; grapeshot with the bloomed grape and tapered cross eyes
- [x] Banana peel (and flap), missile, bomb (and lit): peel with pale insides, bruised tips and a wet shine; flap with fibres, a ridge and sugar spots; missile with red fins and an exhaust flame; bomb with a twisted fuse, a brass cap and a ragged spark
- [x] Sticky orb and splat: cel sugar with a glassy rim, glossy molten bubbles
- [x] Water jet, sea bubble, snap shot: jet with a deep-water core, rushing streaks and two-tone droplets; bubble with thin-film colour bands and a window reflection; snap shot with a shock ring
- [x] Barrel: an end-on barrel with staves, grain, a riveted iron hoop and a painted banana brand
- [x] Protection bubble (shield): thin-film colour bands, a four-pane window reflection, a pinpoint glint

## 5. Pickups and items
All at 6 px/unit (was 4) with the pickup finish: a crisp rim, a little core shadow, fine grain.
- [x] Gem (brilliant) and hex gem
- [x] Heart pickup, filigree heart, heart container
- [x] Star seed
- [x] Memory orb (soft finish, no ink, so it stays a glow)
- [x] Silver note, pearl clam
- [x] Items: acorn shield, slingshot, thorn sword, wind boots, bubble, melodica (and held melodica)

## 6. Props
- [x] Treasure chest (body, lid, inside, mouth; plain and royal): wood grain and knots, riveted bands, an engraved lock plate with a lit keyhole; a cel royal star; the inside in dark planks catching the treasure's glow; coins and a gem in the mouth's light
- [x] Chest "Open" prompt: parchment bubble in flat tones with a drop shadow and a lit band; a raised key cap
- [x] Checkpoint lantern (off, on): bark nicks, a twine binding, a brass frame with lit edges, a ring and vents in the cap
- [x] Signs (every icon): prop finish at 6 px/unit
- [x] Flag pole and cloth: a cel pole with grain and iron bands, two-tone grass; cloth with cel folds and lit crests, a stitched hem and a stitched leaf
- [x] Gate (per theme): cel bars (grained wood or gold), riveted iron bands, cel spikes
- [x] Saw and housing: raked teeth, brushed-steel arcs, lit lightening holes, a painted hub and a hex bolt; the housing with a panel seam, bolts and a recessed hazard plate
- [x] Lamp (off, on): a caged lens with a glint
- [x] Bell: a cel cloud cluster, a chain, a gold bell with raised bands, a crown and a clapper, and a clearer target ring
- [x] Cloud bridge: cel puffs with lit crowns and a cool underside, still seamless
- [x] Pebble: a cel stone with speckle
- [x] Valve and pipe: a bronze torus wheel, grips, verdigris and a bored hub; a pipe with rust streaks, barnacles and a bolted flange
- [x] Anchor and rack: layered iron with a lit edge, cel flukes, rust and barnacles; the rack in grained, split posts with rope lashings and iron pegs
- [x] Barrel chute: prop finish at 6 px/unit
- [x] Song tablet and song gate: the tablet in weathered cel stone with a carved border, cracks and moss; its staff and notes cut as grooves that glow gold (the song gate follows the stone gate in section 7)

## 7. Features and concept props
- [x] Burrow (meadow, volcanic, pipe): prop finish (rim, core shade, grain, contact AO)
- [x] Updraft flower, lily, vents: decor finish at 4 px/unit
- [x] Switch (off, on): prop finish
- [x] Stone gate, steel shutter, carved gate: prop finish at 4 px/unit (the song gate still paints onto the stone gate)
- [x] Mushroom (bounce): decor finish
- [x] Steam vent, pipe mouth, floor vent: steam vent gets pumice pocks, magma fissures and the throat's heat on the rock; all with the prop finish
- [x] Chain mount, chain link, hook, vine link and knot: link, hook, vine and knot repainted in cel with coloured ink, lit edges and rivets (no more black outline); the canopy tuft is now cel leaves with midribs and cel grapes
- [x] Tangle, web: soft decor finish (light ink, low shade)
- [x] Brazier (lit, cold, volcanic) and flame: prop finish
- [x] Heavy stone and pressure plate: prop finish
- [x] Eye and eye post: the eye gets iris fibres, a limbal ring, the lid's shadow, a second glint and a cel stone lid when shut
- [x] Crate: prop finish
- [x] Deep rock and rim, crystal block, tunnel fixture: the deep walls repainted as cel slate with dipping strata, cracks and faceted crystals (no more flat gradient)
- [x] Stone lantern (off, lit): prop finish
- [x] Rune seal (off, on): prop finish
- [x] Lily and wilted lily: decor finish
- [x] Plank platform, rope bridge: prop finish at 4 px/unit
- [x] Geodes: prop finish
- [x] Cushion and spring (marshmallow): the spring repainted in cel (a bolted plate, inked candy coil, a cel pad); the cushion keeps its soft pillows with a pale rim and grain

## 8. Terrain (per world)
Shared across every world, so each world's line below covers the same improvements in its palette.
- [x] Ground top edge: meadow (moss lip with lit clumps along the crown, darker hollows, rounded moss tongues hanging over the face, shaded beneath and lit on their left flank, a few fine strands; still tiles seamlessly; grass blades fold along their midrib)
- [x] Ground top edge: ridge (volcano) (ash crust kept; grass folds; the basalt under it gets the new rock brushwork)
- [x] Ground top edge: grove (cherry sky) (moss tongues and clumps as in the meadow)
- [x] Ground top edge: factory (steel lip kept; the brick body gets the new brushwork)
- [x] Ground top edge: jungle (moss tongues and clumps)
- [x] Ground top edge: caverns (floss-pink tongues and clumps)
- [x] Ground top edge: marshmallow (snow crust kept; the cliffs get the new brushwork)
- [x] Ground top edge: bay (sand lip with shells kept; the sediment gets the new brushwork)
- [x] Ground top edge: deep (teal tongues and clumps)
- [x] Ground top edge: rift (moss tongues and clumps)
- [x] Rock body shader (all worlds): slanted brush strokes at two scales, warm where they lift and cool where they sink, fine grit, rare cel pebbles in the topsoil; bedded stones get speckle, a coloured ink edge and a lit lip; roots are bark brown (fixed: the old colour was given in sRGB to a linear shader, so roots came out pale cream) with a lit left flank, a shaded right flank and a shadow cast on the earth
- [x] Platforms (wood, stone, blossom, basalt, steel), crumble blocks, movers: painted platforms, rocks and overhangs get a soft finish (rim, shade, grain, no ink); the crumble block repainted as a mossy stone slab with joints, pits, a lumpy moss cap and tufts, and lit fissures and falling chips when cracked (3 px/unit, was 2); movers repainted in cel: a cupped leaf with midrib, veins and a blossom, a cloud to ride (floss pink in the caverns, snow white on the mountains; it used to be a yellow hazard plank), a riveted iron raft on a glowing thruster, a hazard-yellow lift deck with rivets
- [x] Conveyor belt, syrup, pits, lava, water surface: the belt with raised cleats and worn yellow marks and steel rollers end-on with hubs (4 px/unit, was 3); syrup as an amber cel pool with bubbles and gloss (its right end no longer runs off the canvas); lava gets cooled crust plates drifting on its surface with hot seams; the water surface at 2 px/unit (was 1) with a shadowed underside, a bright meniscus, foam on the crests and patches of caustic netting below. Pits kept (a dark chasm with a glow is right as is)

## 9. Decor (per world)
Every piece of decor in every world now takes the studio finish in one place (rim, core shade, grain,
contact shadow; hanging decor gets no foot shadow and no rim along its cut top edge), at the density it
was painted. The small painterly decor (fern clumps, berry bushes, kelp, coral, anemones, dead trees)
is painted at 3 px/unit (was 2).
- [x] Meadow decor: finish on oaks, ferns, berry bushes, flowers, boulders
- [x] Ridge (mine) decor: the vent's steam is a soft plume that drifts and fades instead of two hard ovals (taller canvas, 3 px/unit)
- [x] Grove decor: finish on blossom trees, bushes, lanterns, moss stones
- [x] Factory decor: finish on drums, crates, gears, gauge stands
- [x] Jungle decor: berries in clusters tucked inside the leaves with cel shading and stems (they used to float beyond the bush); moss stones with a lumpy moss cushion and lobes down the flanks
- [x] Caverns decor: glowcaps with tapered stems, gills, domed caps lit on the crown and spots; bellflowers as real drooping bells with scalloped lips, lit throats, clappers and leaves
- [x] Marshmallow decor: the same bellflowers, moss stones and ferns, in snow tones
- [x] Bay decor: finish on kelp, coral, anemones, moss stones
- [x] Deep decor: glowcaps and moss stones as above, finish on kelp and anemones
- [x] Rift decor: bellflowers, glowcaps, berry bushes and moss stones as above

## 10. Backdrops (parallax, per world)
- [x] Berry Island: every layer gets a baked edge of light where it meets the sky, from the upper left, and a fine paper grain
- [x] Strawblaze Volcano: same finish; the mine halls' back walls are now chiselled blocks, each bevel lit or shaded by the way it faces
- [x] Cherry Sky (grove): cloud sea rebuilt as cumulus (each billow a body with a crown of lit lobes); island waterfalls are translucent streaked sheets ending in spray
- [x] Banana Factory: same finish on every layer (reviewed in game: the hall, gears and windows hold up)
- [x] Grape Jungle: same finish; the temple hall's dressed blocks have rounded worn corners, a lit/shaded chamfer and weathering
- [x] Cotton Candy Caverns: same grain (cave layers are rock top to bottom, so no sky edge)
- [x] Marshmallow Mountains: same finish (reviewed in game)
- [x] Bubble Bottom Bay: same finish (reviewed in game)
- [x] Challenger Deep: tube worms repainted: tapered ringed tubes lit down one flank, dark collars, glowing feathered plumes
- [x] The Memory Rift: islands faceted into lit and shaded planes with strata and a fringe of turf over the rim; the volcano breathes billowing cel smoke
- [x] Clouds, mist, light shafts: ground mist repainted (pools, drawn-out streaks, rising wisps) and painted once per world instead of once per band

## 11. Foreground (per world)
- [x] Foreground plants and frames, all worlds: every foreground gets a back-light along its upper-left edges; the volcano (faceted basalt crags with glowing cracks, drifting embers), factory (lattice girders, braced crates, a lit pipe run with flanges), jungle (two-tone ferns and broad leaves) and deep (ringed tube worms with plumes) are repainted; meadow, Cherry Sky, Marshmallow, bay and rift were already two-tone

## 12. Effects
- [x] Particle atlas (sparkles, leaves, embers, petals, snow, bubbles, dust): 96 px cells (from 64), shaded in greys the tint multiplies: a haloed plump star, a twinkle with crossed rays, a notched cupped petal, a two-tone leaf with veins, folded confetti, a lobed puff lit on its upper left
- [x] Glow, contact shadow: painted at twice the resolution, the glow with a smooth near-exponential falloff (no rings)
- [x] Floating score text: edged in a deep shade of its own colour instead of black, lit from above, with a soft drop shadow
- [x] Sword swoosh, aim reticle: the swoosh is a tapered crescent with a white-hot cutting edge and speed lines; the reticle is a ground target with broken rings, chevrons pointing in and red ink under a bright core

## 13. HUD and menus
- [x] Hearts: reviewed: painted at 4x (128 x 120 shown at 34 px) as ruby cel hearts with a crimson edge and gloss; sharp on every screen
- [x] Gem counter, timer, pause button: the clock now carries a painted hourglass (gold caps and posts, sand running into a heap) as the gem count carries its gem; both pills and the pause button in parchment with a gold rim (reviewed in game)
- [x] Level banner and region card: the region card is engraved ivory (pale to warm parchment, a thin dark edge, a cast shadow) between the score's two gold scrolls instead of plain text in tildes; the level banner is engraved gold (reviewed in game)
- [x] Checkpoint pill, dialogue box: reviewed in game: the checkpoint ribbon is parchment with pointed gold ends, the dialogue a slate panel in a gold frame with the portrait in a gold ring
- [x] Boss name and health bar: a damage trail (a pale ember segment that holds, then drains behind the red fill), a glossy band along the fill and a bright notch at its leading edge, inside the gold frame with scrolled caps
- [x] Pause and settings menus: settings and help now dim and soften the scene behind them like the pause menu; checkboxes are gold-rimmed wells that fill with gold and a brown check (no browser white square); the key hint wraps evenly
- [x] Touch controls: parchment-and-gold discs matching the HUD (gold rim and inner ring, bevel lit from the upper left, warm glow when pressed), rounded brown arrowheads with a lit edge

## 14. World map and screens
- [x] Island land and shallows: reviewed in game (cel trees with cast shadows, a shaded sand rim, soft shallows); now painted at full density (1 texel per unit, from 0.8) on high-density screens, where it was being upscaled
- [x] Map nodes (disc, flag, heart, lock, ring, numbers): all at twice the resolution with coloured ink: a gold pedestal with a bevelled rim, studs and a sunk enamel inset, a waving pennant on a turned pole, a steel-and-gold padlock, a glowing halo, cream numerals in brown ink
- [x] Map clouds, sky isle, rift, waterfall, whirl: the puff is lobed with a lit crown and a cool belly; the sky isle is a faceted keel with strata and roots, a turf lip, cel blossom trees and a spilling waterfall; the waterfall strip has wrapped falling threads; the whirlpool has tapering lit foam arms; the rift swirl has tapering glowing arms strung with motes (all at twice the resolution)
- [x] Level card thumbnails: their parallax layers get the same edge light and grain as in game
- [x] Victory art and ending: the victory art has amber-inked dizzy stars, folded two-tone confetti and twinkles round the hero; the ending painting's volcano and chimney smoke (and the title scene's) billows in lobed cauliflower puffs lit on the upper left instead of soft grey discs
