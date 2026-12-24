import {clamp} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {ranges} from '../../src/world/ranges'

// Three folded chains. The notch in the west stays open to the evening
// sun from the ferry landing and from the road on the far side of the ravine.
// Bearings are relative to the island, so the peaks separate on approach.
const teeth=[
   [-180,.12],[-145,.24],[-126,.089],[-105,.21],[-89,.125],[-80,.202],[-67,.067],[-54,.15],[-46,.09],[-39,.075],[-35,.015],
   [-29,.02],[-25,-.008],[-20,0],[-17,.003],[-12,.056],[-8,.02],[-5,.023],[4,.089],[11,.07],[22,.171],[28,.078],[35,.16],
   [48,.117],[56,.244],[63,.086],[72,.135],[99,.067],[107,.166],[124,.112],[140,.089],[150,.228],[165,.06],[180,.12]
]
export const vista=(u:Fields)=>ranges(u,{teeth,ash:true,centre:[0,-64],calm:a=>clamp(Math.abs(a+.345)*7,.29,1),layers:[
   {away:930,tall:.74,level:.92,lift:.024,columns:1572},{away:598,tall:.48,level:.68,lift:.006,columns:1472},{away:336,tall:.33,level:.44,lift:-.005,columns:1292}
]})
