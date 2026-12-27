import * as T from 'three'
import {V,TAU,clamp,fbm,mix,profile,smooth} from '../math'
import {Draft} from '../art/mesh'
import type {Fields} from '../render/field'
import {mountains} from '../render/mountains'

// Ranges of mountains all round an island, one behind the other. `teeth` is
// the skyline: a bearing in degrees and how steeply one looks up at it. Where
// it is below nothing the sea is open. Every layer has its own distance, its
// share of the height and its place in the haze.
export interface Layer{away:number;tall:number;level:number;lift?:number;columns?:number}
export interface Ranges{teeth:readonly (readonly number[])[];layers:readonly Layer[];ash?:boolean;centre?:readonly [x:number,z:number];foot?:number;rough?:number;ease?:number
   // How much of the noise there is on this bearing, for a gap that has to stay open.
   calm?:(a:number)=>number}
export function ranges(u:Fields,{teeth,layers,ash=false,centre=[0,0],foot=-23,rough=1,ease=.48,calm=()=>1}:Ranges){
   const root=new T.Group(),b=new Draft(),v=new V(),white=new T.Color(),knots=teeth as number[][]
   root.name='Distant ridges'
   const outline=(a:number,layer:number)=>{
      const x=Math.sin(a),z=Math.cos(a),d=layer*14,cliffs=fbm(x*21+d,z*21,5),crags=fbm(x*106,z*106+d,4),{tall,lift=0}=layers[layer]
      return (profile(knots,Math.atan2(x,z)*360/TAU,1,ease)*(.81+.45*cliffs)+(cliffs*.044+crags*.018)*rough*calm(a))*tall+lift
   }
   for(const [layer,{away,level,columns=1440}] of layers.entries()){
      const start=b.count,rows=17
      for(let i=0;i<=columns;i++){
         const a=i%columns*TAU/columns-Math.PI,si=Math.sin(a),co=Math.cos(a),top=outline(a,layer)*away,base=away*(1+.163*fbm(si*4,co*4,3))
         // Buttresses run down from the crest, with gullies between them that
         // wander and grow wider on their way.
         const stand=clamp(top/away*7,.16,1.15)
         for(let j=0;j<=rows;j++){
            const f=Math.pow(j/rows,1.18),wander=.030*fbm(si*9+f*1.3,co*9+layer*5,2)*f,x=Math.sin(a+wander),z=Math.cos(a+wander)
            const drain=fbm(x*31+layer*9,z*31+f*.9,4),chute=fbm(x*92,z*92+f*2.4+layer*3,3),tooth=fbm(x*221+f*3,z*221,2)
            const cut=(drain*.115+chute*.046+tooth*.017)*stand*smooth(-.12,.30,f)
            const r=base-away*(f*.21-cut),h=mix(Math.max(foot,top+tooth*away*.008),foot,Math.pow(f,.86))+away*cut*.34*(1-f)*smooth(0,.03,top/away)
            b.point(v.set(centre[0]+x*r,h,centre[1]-z*r),white,i/columns,f,level,clamp(.40+cut*4.6+.24*(1-f)),0)
         }
      }
      b.join(start,rows,columns,true)
   }
   const m=b.mesh(mountains(u,{round:true,ash}),'Far fold')
   m.userData.noClip=m.userData.noShade=true
   // It stands all round, and the card leaves out what is behind one, or behind a hill.
   m.userData.cells={width:Infinity,margin:.02}
   root.add(m)
   return root
}
