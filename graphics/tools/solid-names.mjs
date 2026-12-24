// Which of the things one can see get their body from the picture. What opens,
// swings, rolls, is cut down or picked up has one of its own in the rules, or none.
// Nobody stands on what is `tall`: it goes on upwards for him.
export const names={
   banana:{
      // The rim of a horn is as high over its loft as a jump is, and its sill is
      // there to be stepped over.
      tall:{name:/^(Horns|Hoops round) /,over:[41,46,47.6,52,58],from:1.9,sill:.8},
      // Roots lie about to be hopped over.
      low:/^Roots of the jungle/,
      // The great brace in the tower goes on where nobody measured any more.
      more:[[37.2,38.6,-50.6,-49.2,48.7,51.6]],
      leave:/^(Banana|Briars|Three thick roots|Fingers of the roots|Cage|Great shutter|Container|Under the magnet|Crane|Magnet|Trolley|Basket|Frame of the basket|coat of the cellar|Chimneys$|Chimney iron|Barrels|Hoops$|Staves|Crates|Parcels|Stamps|Blanks|Tin|Lid|Half a tin|Floor cords|Moving floor|Pulley|The big wheel|Swinging crate|Its chain|First wheel|Lost wheel|Stand|Wheel|Little hoist|Hoist chains|Lift (boards|lamp|ropes|frame)|Rope|Cord|Boards of the gate|Iron of the gate|Raft|Iron of the raft|Vats|Hot syrup|First plate|Second plate|Bridge$|Iron of the bridge|The fourth wheel|Stem|Glowing|Cup of|Petal|Thorn|Leaves|Blossom|Stamp|Flap$|Trays|Chain|What a present|Side of|Ribbon|Bow|Letters$|Door of|Lamp of|Drips|Tower door|The sun|Minute|Hour|Clock wheel|Bars of the sky|Hinges|Glass|Echoes|Cedar|Chest|Valve (hand|wheel)|Air wheel|Needle|Lever|Light|Bulbs|Lights|.* · (door|a door|pendulum|leaf|helm wheel|signal|what waits)|Hooks|Rollers|Skirts|Lantern|Candle|Fingerpost|Copper and slate|Snail|Garden|Wares|Counter|Hearth|Outer walls|Clock face)/},
   volcano:{only:/^(Columns|Stalactites|Pit props|Iron and chain|Arch stones|Bronze and indigo|Cedar spars|Lava scarp|Cedar and hemp|Bend beams|Bridge pegs|Charred trees|Broken stone|Obsidian|Tub and crates|Wheels|Forked stems|Pipe arch|Belfry beam|Gate posts|Capitals|Lintel|Carved slate|Eaves|The mountain’s drum|Furnace lantern)$/},
   berry:{only:/^(Tapered limbs \d|Hanging roots|Carved slate|Brazier|Celadon basin|Cedar spars|Oak braces)$/},
   cherry:{leave:/^(Briars|Cherry|Fuse|Beetle|Pear|Stalk|Head|Face|Eyes|Lids|Mouth|Feeler|Shy|Moth|Dew|Bell cord|Silver shell|Bell trim|Door|Paper of|Frame of the king|Brass of the king|Amber|Shards|Lid|Leaf|Pan cords|Honey|Drop of|Whirl|Petals?|Spores|Cloud|Copper and slate|Lantern glass|Candle|Hearth post|Fingerpost|Waymark|Cedar|Chest|Treasure|Snail|Garden|Wares|Counter|Lantern|Cord and cork|Lily pads|Lotus|Fringe|Sprouts|Undergrowth|Rootlets|Cords|Trunk lanterns|Curl of|Broken cap|Wind|Seal lamp|Cap )/},
}
export const measured=(isle,name)=>{const {leave,only}=names[isle]??{};return !(leave?.test(name)||only&&!only.test(name))}
export const high=(isle,name,top)=>{const t=names[isle]?.tall;return t?.name.test(name)&&t.over.some(y=>top-y>t.from&&top-y<2.7)?2.7:0}
export const sill=(isle,name,top)=>{const t=names[isle]?.tall;return !!t?.sill&&t.name.test(name)&&t.over.some(y=>top>y&&top<y+t.sill)}
