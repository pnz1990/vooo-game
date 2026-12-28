import {giftOf,own,type Island} from '../src/gameplay/journal'
import {belongs,comet,scarfIn,wares,wareKey} from '../src/gameplay/wares'

// What Vooo carries, wherever he is, for the page that lists it.
export interface Thing{name:string;does:string}
export const gifts:Record<string,Thing>={
   sling:{name:'Slingshot',does:'Hits what is out of reach.'},
   twins:{name:'Cherry Twins',does:'The slingshot hits two things at once.'},
   parasol:{name:'Dancers’ Parasol',does:'Hold jump in the air, and it lets him down slowly.'},
   bell:{name:'Treasure Bell',does:'Rings near chests nobody has opened.'},
   magnet:{name:'Magnet Blossom',does:'Gems and hearts come flying.'},
   flask:{name:'Dew Flask',does:'Brings Vooo back once. Lanterns refill it.'},
   storm:{name:'Storm Buckler',does:'A bonk sends everything around flying.'},
   comet:{name:comet.name,does:'Draws a tail of stars.'},
   soles:{name:'Grip Soles',does:'Nothing makes Vooo slip any more.'},
   lunch:{name:'Lunchbox',does:'Stand still when hurt, and Vooo has a bite. Lanterns refill it.'},
   cogs:{name:'Cog Pebbles',does:'Pebbles bounce on to the next foe.'},
   cap:{name:'Foreman’s Cap',does:'The first knock costs no heart. Lanterns polish it again.'},
   sword:{name:'Thorn Sword',does:'Cuts briars, ropes and tins. Same button as the slingshot, up close.'},
   whirl:{name:'Briar Bloom',does:'The second stroke in a row goes all the way round.'},
   duck:{name:'Rubber Duck',does:'The first fall costs no heart. Lanterns blow it up again.'},
   card:{name:'Stamp Card',does:'Every eighth foe gives a heart back.'},
   letter:{name:'Love Letter',does:'Keeps two spare hearts for when only one is left.'},
   alarm:{name:'Alarm Clock',does:'After a knock, nothing can hurt Vooo for twice as long.'},
   pigeon:{name:'Post Pigeon',does:'Looks for a heart when one is missing, once a minute.'},
   label:{name:'Address Label',does:'Pebbles reach foes from much farther away.'},
   boomerang:{name:'Moon Boomerang',does:'Hits everything on its way out and home, and brings gems along.'},
   rain:{name:'Rain Song',does:'Play it on the melodica, and it rains. Anywhere.'},
   bubble:{name:'Bubble Spell',does:'For a minute nothing can hurt Vooo. Then it has to rest. Guardians burst it.'},
   lamp:{name:'Miner’s Lamp',does:'Burns by itself wherever it is dark.'},
   sled:{name:'Shield Sled',does:'Sprint down a slope with the shield up, and Vooo rides it.'},
   summit:{name:'Summit Song',does:'Play it on the melodica, and the wind lies down.'},
   echo:{name:'Echo Song',does:'Play it, and for a moment everything hidden answers.'},
   gills:{name:'Sea Pearl',does:'Under water the bubble never runs out.'},
   anchor:{name:'Anchor Hammer',does:'Breaks what has a crack in it. Under water it keeps Vooo on the ground.'},
   tide:{name:'Tide Song',does:'Play it, and the water comes or goes.'},
   gleam:{name:'Light Spell',does:'A burst of light. Shadows cannot stand it.'},
   truth:{name:'Truth Pearl',does:'It shows things as they are. It wants to be looked through.'},
   deep:{name:'Hymn of the Deep',does:'The oldest song in the sea. Old doors know it.'},
   goggles:{name:'Walnut Goggles',does:'Through them a false wall is no wall at all.'},
   boots:{name:'Wind Boots',does:'A third jump, off thin air. Older islands join in once they sing again.'}
}
const other:Record<string,Thing>={
   shield:{name:'Acorn Shield',does:'Hold it up, and nothing gets past. A tap gives a good bonk.'},
   melodica:{name:'Bramble’s blue melodica',does:'Whoever knows a song can wake things with it.'},
   wheelS:{name:'The small wheel',does:'It belongs on the gear board.'},wheelM:{name:'The middle wheel',does:'It belongs on the gear board.'},wheelF:{name:'The fourth wheel',does:'With this one the lift can go up.'}
}
const rose:Thing={name:'A rose for the thorn',does:'The Thorn Sword reaches a little further.'}
/** What stands below something he holds up: never nothing. */
export function found(o:{id:string;text:string},gold=0):Thing{
   if(gold)return {name:gold+' gems',does:''}
   if(o.id==='rest'||o.id==='sump')return {name:'A healing heart',does:''}
   if(o.text==='Heart Petal')return {name:o.text,does:'Four of them are a whole new heart.'}
   const gift=giftOf[o.id]??o.id,thing=gift.startsWith('rose')?rose:gifts[gift]??other[o.id]
   return thing??{name:o.text||'A surprise',does:''}
}
// The dew left in the flask: none, one sip or two.
export const dewIn=(flags:ReadonlySet<string>)=>flags.has('gift:flask')||flags.has('denChest')?Number(!flags.has('sipped'))+Number(flags.has(wareKey('sip'))&&!flags.has('sipped:2')):0
export function things(flags:Set<string>,isle?:Island):Thing[]{
   const has=(id:string)=>flags.has('gift:'+id)||flags.has(id)||(isle?own(isle,id,flags):Object.entries(giftOf).some(([chest,g])=>g===id&&flags.has(chest)))
   const list=Object.keys(gifts).filter(has).map(id=>id==='flask'&&!dewIn(flags)?{...gifts.flask,does:'Empty. The next lantern refills it.'}:gifts[id])
   for(const o of wares)if(!o.tint&&o.id!=='pie'&&o.id!=='sip'&&flags.has(wareKey(o.id)))list.push(o)
   const roses=['rose1','rose2','rose3'].filter(has).length
   if(roses)list.push(roses===3?{name:'Three Roses',does:'With every heart full, the thorn sends out a wave of petals.'}:{name:roses===1?'A Rose for the Thorn':'Two Roses for the Thorn',does:'The Thorn Sword reaches further. There are three of them.'})
   const worn=scarfIn(flags,has('comet'))
   if(worn.tint&&worn!==comet)list.push(worn)
   return list
}
export {belongs}
