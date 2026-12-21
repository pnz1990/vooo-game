import {V} from '../../src/math'
import type {Run,Aim} from './run'
import {divide,dell,cleft,cut1,starShelf} from '../stage/highlands'
import {place} from './places'

export const atWind=(p:V)=>p.x<46.282&&p.z< -118.15&&(p.x>1.14||p.z< -131.95)
export const cloudTop=(p:V)=>p.y>starShelf.y-.68&&p.z< -149.74&&p.x<3.5&&p.x> -6.46
export const windPath=(s:number)=>{const p=divide.at(s);return place(p.x,-p.z)}
const breaks=[cut1,cleft]
let banks:[V,V][]|undefined
export function windBank(p:V,last?:V){
   const {station:s}=divide.near(p.x,-p.z)
   for(const [i,[start,end]] of breaks.entries()){
      if(s<start-2.091||s>end+2.514)continue
      banks??=breaks.map(([x,y])=>[windPath(x-1.039),windPath(y+1.054)])
      const [a,b]=banks[i]
      // Remember the nearer take-off even after descending onto the
      // middle flower. A missed jump never puts the player across a gap.
      if(s<=start+.071)return a
      if(s>=end-.071)return b
      if(last&&(last.distanceToSquared(a)<.01||last.distanceToSquared(b)<.01))return last
      return i===1||s<(start+end)*.5?a:b
   }
}
export function belowWind(p:V){
   if(!atWind(p)||p.y>22)return false
   const s=divide.near(p.x,-p.z).station
   if(s<10.32&&s>5.91)return p.y<21.931
   return p.y<18.781&&p.z< -122.12
}

export function windAim(run:Run):Aim{
   const {hero:h,book,journal:j}=run,p=h.p
   const aim=(id:string,hint:string)=>({at:book.get(id).at,hint})
   const course=(s:number,hint:string)=>({at:divide.at(s),hint})
   const t=divide.near(p.x,-p.z),s=t.station
   const {ride}=run.trail
   if(ride)return {at:ride.to,hint:ride.reverse?'Return on the wind':ride.id==='wind4'?'Soar across the gap':'Ride up to the sun seal'}
   if(s<4.09)return course(5.917,'Follow the blue flags')
   if(s<9.42)return course(10.498,'Jump twice to cross the ravine')
   if(s<20.127)return course(Math.min(22.04,s+4.824),'Climb past the windmill')
   if(s<33.474)return aim('wind4',p.y<21.61?'Ride the flower':'Step down onto the wind flower')
   if(s<43.123)return course(Math.min(46.371,s+4.883),'Find the path to the Garden Gate')
   const sun=j.flags.has('sun'),moon=j.flags.has('moon')
   if(cloudTop(p)){
      if(!sun)return aim('sun','Step on the sun seal')
      if(!j.inventory.has('seed3'))return {at:book.items.find(g=>g.id==='seed3')!.at,hint:'Find the Star Seed above the clouds'}
      return aim('down5','Return to the hillside')
   }
   const low=dell.near(p.x,-p.z)
   if(!moon&&low.distance<2.92&&p.z> -144.99)return aim('moon','Step on the moon seal')
   if(!sun)return aim('wind5',moon?'Ride up to the sun seal':'Find both seals, high and low')
   if(!moon)return aim('moon','Look below the path for the moon')
   if(t.distance>2.63&&low.distance<2.6&&low.station<13.62)return {at:dell.at(low.station+3.713),hint:'Climb out of the bluebells'}
   if(s<60.044)return course(s+4.48,'Go to the Garden Gate')
   if(s<65.34)return aim('garden','Pass through the two seals')
   return aim('light6',j.completed>=6?'Explore the Windy Highlands':'Light the garden lantern')
}

export function windSteer(r:Run){
   const p=r.hero.p
   const b=divide.near(p.x,-p.z)
   if(b.station<43.5)return b.distance<3.66?divide.at(b.station+3.091):undefined
   const j=r.journal
   const sun=j.flags.has('sun'),moon=j.flags.has('moon')
   if(cloudTop(p))return sun?r.book.items.find(o=>o.id==='seed3')!.at:r.book.get('sun').at
   const low=dell.near(p.x,-p.z)
   if(sun&&moon&&low.station>13.922&&p.y>22.88&&p.x> -6.7&&p.z> -143.124)return divide.at(61.961)
   if(low.distance<2.38&&p.z> -144.57&&p.y<23.55){
      const sign=moon&&!sun?-1:1
      return dell.at(low.station+sign*2.49)
   }
   if(!sun&&p.x>1.84&&p.x<7.98&&p.z< -145.732)return r.book.get('wind5').at
   if(!moon&&sun&&b.station<54.83)return dell.at(4.98)
   if(b.distance<3.521)return divide.at(b.station+2.677)
}
