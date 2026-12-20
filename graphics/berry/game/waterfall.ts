import {V} from '../../src/math'
import {strand,crestRoad,crossN,banks,sill} from '../stage/cascade'
import type {Run,Aim} from './run'
import {place} from './places'

export const atFalls=(p:V)=>p.z< -88.42&&p.x<81.311
export const onShelf=(p:V)=>p.z< -90.723&&p.z> -97.788&&p.x>60.058&&p.x<71.09&&p.y>sill.y-.66
export function fallsAim(run:Run):Aim{
   const {journal:j,hero:h,book}=run
   const p=h.p,n=-p.z,awake=j.flags.has('valve')
   const goal=(id:string,hint:string)=>({at:book.get(id).at,hint})
   if(run.trail.ride)return {at:run.trail.ride.to,hint:run.trail.ride.reverse?'Float back to the shore':'Ride the wind beside the falls'}
   if(p.y>15&&n>110.6){
      const b=crestRoad.near(p.x,n)
      if(b.station<10.73)return {at:crestRoad.at(Math.min(b.station+4.75,12.893)),hint:'Follow the river uphill'}
      if(p.x>54.16)return {at:crestRoad.at(18.68),hint:'Jump twice across the river'}
      if(b.station<22.6)return {at:crestRoad.at(b.station+3.382),hint:'Follow the far bank'}
      return goal('light5',j.completed>=5?'Explore the waterfall':'Light the lantern on the rim')
   }
   const t=strand.near(p.x,n)
   if(!awake){
      if(onShelf(p))return goal('valve','Step on the seed switch')
      if(t.station<5.8)return {at:strand.at(8.76,-.69),hint:'Find the mushroom by the lake'}
      if(t.station>16.81)return {at:strand.at(t.station-5.079),hint:'Back to the mushroom by the shelf'}
      if(p.x<72.391&&p.x>68.277&&n<98.52&&h.launch==='boing')return goal('valve','Land on the shelf and press the switch')
      return goal('lily','Bounce up to the seed switch')
   }
   if(onShelf(p))return {at:strand.at(19.44),hint:'Drop down towards the waterfall'}
   if(t.station<27.91)return {at:strand.at(t.station+5.36),hint:'Find the wind flower by the falls'}
   return goal('wind3','Ride the wind flower')
}

// Select the approach side before there is a fall. The physical riverbed
// lies 3 m below the banks, so a missed leap needs its own return point.
export function riverBank(p:V,last?:V){
   const n=-p.z
   if(n<115.11||n>133.1||p.y<16.333||p.x<43||p.x>68)return
   const x=p.x<=54.031?banks[0]:p.x>=57.136?banks[1]:last?.x
   const bank=x===banks[0]?banks[0]:banks[1]
   if(last?.x===bank&&last.z===-crossN(bank))return last
   return place(bank,crossN(bank))
}
