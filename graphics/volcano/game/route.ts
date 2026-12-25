import type {Section} from '../../src/gameplay/atlas'
import {duskPath,foundryLane,gardenLane,market,middle,orchardBridge,orchardSwing} from '../stage/gardens'
import {rimRoad,shoulder,slopes,westWay,eastWay,onHall} from '../stage/mountain'

export const highRoad=[...gardenLane.road,...orchardBridge.road.road,...market.road]
export const bellRoad=[...middle.road,...orchardSwing.road.road,...duskPath.road]
export const areas:Section[]=[
 {name:'Cinder Slopes',mark:[0,-3],label:[-31,-4],route:[...foundryLane.road,...slopes.road],branches:[westWay.road,eastWay.road],
  blurb:'Cross the lava runs. Wake two seals, one under the cinder hill and one on the cliff, to raise the Smelter Gate.'},
 {name:'The Magma Halls',mark:[3,51],label:[-49,62],
  route:Array.from({length:25},(_,i)=>[...onHall(8+i*13)] as [number,number]),branches:[[[14.6,64.6],[19,64.6],[22,66.4],[20.3,70.2],[22.66,74.06],[27.03,73.1],[26.72,68.33],[22,66.4]]],
  blurb:'Climb the ledges. Play the brass keys in the side chamber, then ride the high pipe to the forge.'},
 {name:'The Steam Shoulder',mark:[38,73],label:[72,112],route:shoulder.road,branches:[[[40.5,106.6],[46.4,110.5]]],
  blurb:'Ride the drifting rafts over the lava lake. A geyser reaches the Crown.'},
 {name:'The Obsidian Mine',mark:[27,125.6],label:[4,163],
  route:[[26,127],[16,137],[9.5,141.4],[4,143],[-1.6,140.9],[-12.4,139.2],[-26,132.6]],
  branches:[[[4,143],[-.6,135.9],[-10.2,128.7]],[[4,143],[14.6,150],[20.6,153.4]],[[4,143],[-6.4,148.2],[-15,149.2]]],
  blurb:'Three tunnels leave the crystal chamber. Three seals hold the Crucible Gate.'},
 {name:'The Crater',mark:[-26,132],label:[-61,99],route:[...rimRoad.road,[0,100]],branches:[],
  blurb:'Swing across the gully and follow the rim. The Triplets are running circles round the mountain’s heart.'}
]
