# Berry Island • The road around the lake

You can see where you’re going long before you can get there. Pip first looks across the water from Grandmother Bramble’s bluff. Later a flower carries you up the very waterfall you saw on arrival. The last descent turns back towards the bluff. Now you can see where you came from.

![Seven sections around a single lake](../evidence/berry/route.jpg)

The solid line shows the intended journey. Dotted lines mark detours, parallel routes and changes in elevation. The [field chart](../berry/ui/chart.ts) paints this from [world coordinates](../berry/game/route.ts). It is a traveller’s drawing, with exaggerated islets and ridges. The shoreline is schematic. North points along negative Z. The lake gives players a reference direction even when the road turns back on itself.

## Reading the original

I inspected [the built level](../../src/sim/levels/level1.ts) and [its musical additions](../../src/sim/levels/index.ts) at commit 6289a42. I replayed the [full 9,000-frame recording](../../tests/bot/tapes/level1.json) in the simulation through the goal, then looked at 20 frames of the browser game from the first rolling hill through the Heart Container. The playable layout includes the builder’s distance compression and the later placement of the chests, tablet and seal. The recorded run takes the roof of Hollow Hill and the forest floor. It passes the instrument chest. The tape can send the simulation a successful song input, so it is insufficient to verify a real player’s musical path.

| Section | First replay frame | Gems on paths | Enemies | Purpose in the original |
|---|---:|---:|---:|---|
| Sunrise Meadow | 1 | 41 | 7 | Move, stomp, jump twice, bounce to the sky ledge |
| Hollow Hill | 1,389 | 59 | 7 | Shield, pea pods, cloud switch, brazier, two webs, 20-gem chest, first Star Seed |
| Strawberry Fields | 3,131 | 72 | 12 | Melodica by the lantern, two gaps, low patch and ridge road |
| The Old Canopy | 4,436 | 61 | 9 | Echo Tablet, four branches, second seed, mushroom and 15-gem chest below |
| The Waterfall Cliff | 5,480 | 37 | 2 | Wake the flower from a shelf, ride the wind, cross the river |
| The Windy Highlands | 6,557 | 28 | 2 | Gust over a chasm, upper and lower seals, third seed, Garden Gate |
| The Royal Garden | 7,573 | 25 | 4 | Descent, healing chest, song gate, Jan, Heart Container and goal |

Counts describe the source. Jump reach, viewing distance and the time a child needs to spot a safe landing determine spacing in 3D. The island has its own progress and save data. Nothing here requires a previous save.

## Route and play

1. **Sunrise Meadow.** Bramble asks Vooo to find Jan, the giant who used to protect the smallest sprouts. Follow green gems along the bank. The first Strawbite has space on both sides to practise a stomp. A break in the meadow teaches the second jump. A red cap carries curious players to a heart above the path. Light the first lantern in sight of the blue banners.
2. **Hollow Hill.** Open the Acorn Shield chest and turn a pea back at its pod. Circling up the hill reveals a flower and an island above it. The switch there has an effect in the cave below. Use the brazier to carry an ember through both webs, then enter the vault for the first Star Seed. The treasure detour is optional. A view over the house points the way forward.
3. **Strawberry Fields.** Bramble’s blue 32-key melodica waits near the listening house. The equipment shown in the overlook study belongs to the later journey. The playable opening saves the instrument for this discovery. Low down, the two cuts in the field split up the patrols. High up, a mushroom leads onto the pickers’ ridge. The routes meet under one enormous crown.
4. **The Old Canopy.** The tablet teaches [the Song of Sprouting](../../src/audio/compose/songs.ts). Its upward phrase echoes the three heights of the landscape. A high spiral of four boughs leads to the second Star Seed. The forest floor offers a chest and a quicker way out. The exit frames the base of the falls.
5. **The Waterfall Cliff.** The flower is closed. Trace its light to a shelf, bounce up to the switch and watch the flower open. The climb beside the falling water is the first time the whole route is visible from above. Two blue pennants mark a narrow crossing. A lantern looks back across the lake from the far bank.
6. **The Windy Highlands.** Read the flags to cross a break in the ridge on a column of air. At the Garden Gate the player may take the seals in either order. One is on a cloud, with the third Star Seed, and one is tucked below the path. Both light up on the gate itself.
7. **The Royal Garden.** Descend through terraces, rest at a lantern and find a healing chest. Play E G C · E G C · D B C at the seal. Jan telegraphs his leaps. Dodge, then bounce onto his crown three times. His fear recedes, the flowers open and he remembers what his size was for. Pick up the Heart Container and finish the island.

## How to judge each release

- Check movement with a keyboard, a pad and touch. Walk back through each open connection. Try to skip each closed crossing and approach it from the side.
- Verify a clean start, a fall, a knockout and a reload. Opened shortcuts and collectibles must survive. Save the boundary of each playable section so the next release can continue there.
- Inspect the playable camera and a distant view. Check what cues the next action with the interface hidden. Keep the original lake study and both earlier games accessible.
- Test the song through the real UI without a microphone. The microphone is an optional way to play the same pitches.
- Finish at Berry Island. Connections to any other island are outside this chapter.

## Playtest notebook

### Sunrise Meadow

[Overlook](../evidence/berry/prod-title.jpg) · [Strawbites](../evidence/berry/prod-meadow9.jpg) · [Second jump](../evidence/berry/prod-meadow19.jpg) · [Mushroom](../evidence/berry/prod-meadow21.jpg) · [Field chart](../evidence/berry/prod-map.jpg)

The first build is playable to the first lantern. The guide turns gently when holding forward on the trail. Drag to break away and investigate the shore. Press C to turn back towards the next clue.

A browser run through the production bundle lit the lantern with 18 gems, a stomp and three hearts. I reloaded the page and continued at the light with all 18 gems. A fence initially shortened the camera arm to 0.76 m while passing the first enemy. Keeping the lens above the downhill slope and allowing a low post in the lower frame kept the arm at or above 4.51 m throughout the same keyboard run. Browser captures here use a fixed clock with Mesa llvmpipe. They verify rendering and simulation, and do not measure desktop GPU throughput.

### Hollow Hill

[The fork](../evidence/berry/c23-fork.jpg) · [Wind flower](../evidence/berry/hollow-crest.jpg) · [Vault](../evidence/berry/hollow-inside.jpg) · [Descent](../evidence/berry/hollow-descent.jpg) · [Playtest film](../evidence/berry/hollow.mp4)

Continue from the blue flags and open the chest with E. The Acorn Shield returns a pea when Vooo faces the pod and holds Q. The winding climb on the right reaches the listening house and the second lantern. To explore the lower route, ride the wind flower, press the cloud switch, descend to the brazier and carry its flame back into the hill. The ember lasts 12 seconds. A chest adds 20 gems to the 59 scattered along the trails. The cloud seal and webs stay open after collecting the Star Seed. The flower can be ridden again with E.

The excavated trail and its roof occupy the same horizontal coordinates. The foot solver limits downward queries to the current layer. The player capsule resolves against the rendered rocks, walls, tree, fences, floating ledges and transformed cottage meshes at 120 Hz. The camera samples the centre and edges of the arm. Blades, banners and leaves let the player pass. Broad stands of distant trees use simplified trunk bounds. The tests include a thin rotated wall, a jump onto rough rock, the inside and outside of the hill, the old lakeshore collision and 13 starts around the flower.

The controller run crossed the first two lanterns, opened the lower route and reloaded with 90 gems, one seed and full hearts. A separate run took the direct route and left the vault shut. The film contains silent fixed-clock extracts from the earlier 89-gem run. After reviewing it I shortened Pip’s guide flight at the switch and moved several pickups clear of the rock. The cloud view looks across the site of the next planting.

### Strawberry Fields

[Blue melodica](../evidence/berry/fields-play.jpg) · [Lower fields](../evidence/berry/fields-bounce.jpg) · [Ridge stones](../evidence/berry/upper-hopping.jpg) · [Lantern tree](../evidence/berry/upper-view.jpg) · [Third light](../evidence/berry/upper-lantern3.jpg) · [Playtest film](../evidence/berry/fields.mp4)

The blue chest is next to the listening house. Open it with E. Press F to play any time, or tap the notes. The screen and the model share the same 32 keys, F3 to C6. The original synthesizer and optional microphone worklet supply the sound and pitch detection. Escape puts the instrument away. The third lantern waits until you have the melodica.

The lower path has two streams, nine patrols and 44 gems. Follow the two arcs between blue flags, jumping again over the water. The red mushroom leads to three high ridges with three Strawbites, 28 gems and a heart. The two close stones over the first gap meet at the centre so you can land on either. A miss on either path returns you to the bank you approached from. Movement tests include dropping off all eight approaches and checking the return against the rendered stone meshes.

Browser runs on the two paths reached the light with 121 and 111 gems respectively after visiting the vault. A separate run skipped the vault, took the ridge and reloaded with 66 gems. The follow camera kept at least 4.51 m of its arm throughout both crossings. The camera can still shorten when players back up against the ridge wall. The tests use a software renderer and a fixed clock.

### The Old Canopy

[Echo Tablet](../evidence/berry/canopy-melody.jpg) · [Wind flower](../evidence/berry/canopy-drift.jpg) · [Star Seed](../evidence/berry/canopy-dream.jpg) · [Forest floor](../evidence/berry/canopy-bell.jpg) · [Playtest film](../evidence/berry/canopy.mp4)

Read the tablet beside the third lantern. Listen, then play the golden keys. The nine pitches are E4 G4 C5 · E4 G4 C5 · D5 B4 C5. On a keyboard, use D G K · D G K · L J K. The song releases the vines. By heart hides the notes for an optional challenge. The chimes in the trees answer each phrase. After visiting the stone you can revisit the lesson from the instrument anywhere.

A wind flower rises to four great branches. Follow the gems and jump twice across each gap for the second Star Seed. A fall brings you back to the forest floor. Ride again with E or follow the bluebells to a mushroom and a 15-gem chest. The forest has 61 gems on the two paths, nine Strawbites and a lantern above the shore.

The browser run through the vault and the canopy restored 185 gems and both seeds. The ridge and forest floor run restored 105 gems without collecting either seed. The second route revealed a missed input while bouncing away from the chest. Interactions now honour the visible prompt and a tap just before reaching a chest. The camera arm shortened to 2.27 m on the drop from the crown. Neither route showed capsule penetration. The 15.9-second film uses silent fixed-clock samples. The optional microphone recognised all nine notes from a generated stream in Chromium. Real instruments, background noise and hardware latency still need a listening test.

### The Waterfall Cliff

[The seed switch](../evidence/berry/falls-key-fly.jpg) · [Waking the flower](../evidence/berry/falls-key-turn.jpg) · [The climb](../evidence/berry/falls-key-waterfall.jpg) · [The ridge](../evidence/berry/falls-key-watch.jpg) · [The rim](../evidence/berry/final05-current.jpg) · [The river](../evidence/berry/falls-key-air.jpg) · [Ride back](../evidence/berry/ride05-rim.jpg) · [Keyboard playtest](../evidence/berry/falls.mp4)

From lantern four, walk into the mushroom beside the amber flag. Follow the gems on the shelf to the seed switch. A stroke of light travels down to the sleeping flower. Drop onto the bank and follow the wild irises to the falls. The wind lifts Vooo and Pip together, past a heart and over the rim. Guide the camera yourself or let go to watch the sweep over the lake. For a trip back down, stand on the circle of leaves and press E. The flower can be used again.

The original game places a checkpoint before the river. Here it waits on the far bank so the whole crossing belongs to this chapter. Two blue pennants and five gems mark the leap. A fall returns Vooo to the side he came from. The section has 37 gems and two Strawbites. You can cross the river in both directions and return to collect missed gems.

The full controller run restored 216 gems and two seeds. The W and Space run restored 215 and two seeds with no camera input. Its shortest camera arm was 2.06 m on the drop from the shelf. The film follows that continuous 18.65-second run with a fixed clock, without the HUD or audio. After recording I added the return circle and another layer of rock and ivy at the rim. A landscape touch test sent two simultaneous contacts to Chromium. The tests exercise both directions of the flower ride and ten misses at the crossing. Timing on a real phone and the mix between the waterfall and the orchestra still merit testing on hardware.

The alternate production run skipped the vault, took the ridge and the forest floor, and reloaded at the fifth lantern with 136 gems. A first cost sample in Chromium at 960 × 540 on Mesa llvmpipe used 30 moving frames after five warm-up frames at lantern four. Median simulation time was 1.5 ms. The median draw count was 850 with 8.11 million triangles, including 3.98 million in the mirror. Full pixel readback took 1,585 ms at the median while sharing the CPU with a second browser test. This is a software rasterizer measurement. The large share of mirrored geometry merits culling.

### The Windy Highlands

[Windmill](../evidence/berry/gust-sails.jpg) · [Long crossing](../evidence/berry/gust-soaring.jpg) · [Upper seal](../evidence/berry/gust-crest5.jpg) · [Lower seal](../evidence/berry/gust-crescent.jpg) · [Garden Gate](../evidence/berry/gust-royal.jpg) · [Playtest film](../evidence/berry/highlands.mp4)

Jump twice at the blue flags. The mill turns above the first ridge. Walk off the amber edge and the wind flower below will carry you across. Follow the gems to the fork. The upper flower rises to the sun and the third Star Seed. Press C or tap the objective to face the return circle, then E or the sparkle on the leaves. The lower path reaches the moon among the bluebells. The chart marks the seals and remembers which ones are awake.

The original checkpoint is on the approach to this puzzle. Lantern six here stands just beyond the two seals, so Continue starts on the garden side of the arch. Either seal can be first. Their progress persists independently, and the panels wait for you to approach before opening. For the way back, press E on the leaf circle above the long crossing. The section has 28 gems and two Strawbites.

The first return circle extended beyond the cloud. Moving it inward cleared all 16 tested approach bearings on each of the four lift directions. Collision tests also retrace the whole path backwards, try the locked gate with each single seal, and miss each jump from both banks. A camera check found a lantern covering the rider on departure. Low signs and posts now tuck out of the sightline while keeping their collision surfaces.

Chromium completed both seal orders with simulated gamepad input, picking up all 28 gems each time. A keyboard run used W, Space, C and E and recorded zero falls, zero measured penetration and a shortest camera distance of 2.05 m. A separate two-finger test at 844 × 390 collected the seed, activated both seals and reached the sixth lantern. The silent film uses fixed-clock samples on Mesa llvmpipe.

### The Royal Garden • The seven lanterns

[The view from the gate](../evidence/berry/tr-garland.jpg) · [First landing](../evidence/berry/tr-court1.jpg) · [Gold and slate](../evidence/berry/tr-run3.jpg) · [Lantern seven](../evidence/berry/tr-lantern7.jpg) · [The song door](../evidence/berry/r05-bend.jpg) · [Descent film](../evidence/berry/terraces.mp4)

Walk into the blossom trees below the gate. Four flights through the terraced beds drop just over 18 m to the lake. Each new height has a pair of seed lights. Follow the red banners and gems. Jump onto the Strawbites or pass them along the sides. The light at the foot of the stair is the original checkpoint at 45,600. Beyond it is the healing chest among the roses.

The curved stair originally compressed the steps on the inside of the bend. Several faces were steep enough to push back like a wall. Each flight now projects onto a straight line between its two landings. The tread edges and the analytic walking surface use the same grade. A regression samples 924 positions across all four flights, then walks down and back up with the capsule in contact with the real game geometry.

The controller film follows a 256-gem three-seed run. It is a silent 20 fps capture on a fixed clock, made before the inner edges were regraded. The minimum camera distance was 3.76 m. A two-finger run from a sixth-lantern save reached the seventh with 14 new gems and no falls. Testing a second route revealed an extra gem picked up on reload. Continue now begins just off the line of gems. The dedicated reload test waits on the spot and checks inventory and clearance.

### Jan and the little sprouts • End of Berry Island

[The nine notes](../evidence/berry/jan-nine.jpg) · [Jan](../evidence/berry/jan-warning.jpg) · [The leap](../evidence/berry/jan-jump1.jpg) · [The bow](../evidence/berry/jan-kneel1.jpg) · [A memory](../evidence/berry/jan-smile.jpg) · [The little sprouts](../evidence/berry/jan-hello.jpg)

The [original level](../../src/sim/levels/level1.ts) has seven lanterns. Jan stands at 48,620, between the seventh lantern and the goal at 49,150. Here the goal doubles as a final place to resume. Open the healing chest if needed. At the blue door, use E or the sparkle and play D G K · D G K · L J K. Listen and Show me are available here, as is the optional microphone. Playing from a distant spot on the island cannot open the door.

The [encounter](../berry/game/keeper.ts) uses Jan’s original three hits and speed scale, his [dialogue](../../src/game/story.ts) and the island’s three musical phrases. Each gold ring marks a fixed landing. Leave it or hold the Acorn Shield, then jump towards the sparkling crown when Jan bows. A successful bounce plays three notes, opens a row of flowers and shortens the next warning slightly. Look for the fourth heart when the paving regains its colour. Take it to the little sprouts. The save beside them lets you return to the open garden, with Jan friendly and the way back clear.

The camera eases out before take-off to keep the ring and Jan in view, without changing the direction of the controls. An early framing test hid Jan under the gate roof and cut off the top of his leap. A later one placed Vooo in front of the sprouts. The closing shot now frames their trellis, with space alongside them on a wide screen and beneath them on a phone.

A full Chromium run via the vault, treetops and moon seal first found 263 gems and all three Star Seeds. The final leg measured zero falls and zero capsule penetration. Continuing after another page load returned Vooo 1.75 m from the planter with all four hearts. Two-finger Chromium runs from lantern seven at 844 × 390 and 390 × 844 used the on-screen keyboard, shield and jump buttons. The collision suite also wins without raising the shield, loses deliberately, checks interrupted saves and walks back through the open door. These tests use software graphics and emulated controls.
