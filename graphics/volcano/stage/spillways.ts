import * as T from 'three'
import {clamp,mix,rng} from '../../src/math'
import {texture} from '../../src/render/field'

// Drainage on the OUTSIDE of the mountain. A branch is painted into the
// stone itself, including the cap on a vault, so it never floats above a
// folded or steep face. The red and green channels are the channel and
// the bounce around it. Blue carries downslope distance for the hot surge.
type Knot=[x:number,n:number,halfWidth:number]
const beds:Knot[][]=[
   [[-4.7,79.5,2.6],[-4.5,76.2,1.32],[-4.2,72.3,.72],[-6.1,70.4,.52],[-7.4,67.2,.41],[-11.1,64.7,.76],[-11.6,61.4,.46],[-14.6,59.8,.69],[-14.7,56.1,.67],[-17.8,53,.62],[-18.8,48,.22]],
   [[-4.2,72.3,.79],[-2.2,69.3,.63],[-1.9,64.7,.42],[.5,63.1,.39],[1.1,60.3,.34],[5.1,57.4,.26],[5.8,52.8,.42],[8.5,50.1,.14]],
   [[-2.1,68,.39],[4.5,65.3,.24],[6.2,62,.04]],
   [[2.4,78.6,.31],[3,75.3,.49],[5.1,73.4,.32],[5.7,70.9,.18],[11.1,68.4,.45],[11.2,63.4,.38],[16.7,61,.29],[18,57.1,.41],[21.5,56.4,.19]],
   [[-11.1,64.7,.44],[-14.3,64.2,.38],[-18.6,61.1,.43],[-22.4,61,.35],[-31.6,54.5,.27],[-37.4,50.2,.01]],
   [[-14.6,59.8,.46],[-10.8,57,.3],[-10.1,54,.35],[-6.4,51,.56],[-5.1,43,.29]],
   [[-16.4,84.8,.74],[-17.4,79.3,.4],[-21.2,77,.34],[-22.9,72,.56],[-24.5,70.8,.37],[-26,67.7,.23],[-32.1,63,.1]],
   [[17.3,86.5,.71],[22.8,82,.51],[23,78.4,.41],[27.9,75,.21],[29.7,66.5,.09]],
   [[21.2,93.2,.92],[25,91.4,.44],[26.4,89,.23],[30.8,89.3,.44],[33,87.4,.2]],
   [[16.7,114.6,1.2],[19.8,116,.7],[20,118.7,.29],[23.4,121,.19]],
   [[5,121.5,1.1],[9.5,125,.28],[9.3,129,.32],[15.4,132,.24],[16.1,135,.26],[21,137,.19]],
   [[-4,121,1.4],[-6.3,124.6,.37],[-6,131.2,.68],[-11,135,.3],[-10.5,140,.28],[-19,148,.09]],
   [[-18,111.6,.92],[-21.7,117,.72],[-26.6,119,.1]],
   [[-21.3,105.7,1.2],[-24.1,105,.62],[-27.9,108,.32],[-29.4,109.4,.32]],
   [[-17,83.3,.29],[-24.8,81,.27],[-28.6,79,.42],[-33,72,.24],[-37.4,71.1,.05]]
]

export function spillways(){
   const size=768,k=size/108,dice=rng(8438),ink=new Uint8Array(size*size*4)
   function dab(x:number,n:number,w:number,dist:number){
      const cx=(54+x)*k-.5,cy=(n-41)*k-.5,r=(w*3+.61)*k
      for(let j=Math.max(0,Math.floor(cy-r));j<=Math.min(size-1,cy+r);j++){
         for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(size-1,cx+r);i++){
            const l=((i-cx)**2+(j-cy)**2)/(k*k)
            const q=4*(i+j*size)
            const d=l/(.42*w*w+.002)
            const core=255*clamp(1-d*.406)
            if(core>ink[q]){
               ink[q]=core
               ink[q+2]=clamp(dist*6,0,255)
            }
            ink[q+1]=Math.max(ink[q+1],255*clamp(1-l/(w*3+.59)**2)**2)
         }
      }
   }
   // Midpoint displacements make sharp, diverging rivulets. Keep the
   // large direction changes anchored to particular ridges.
   function draw(a:Knot,b:Knot,dist:number,twig:boolean){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(length<.23){
         for(let i=0;i<3;i++)dab(mix(a[0],b[0],i/3),mix(a[1],b[1],i/3),mix(a[2],b[2],i/3),dist+length*i/3)
         return dist+length
      }
      const d=dice(-.156,.156)
      const fork:Knot=[(a[0]+b[0])*.5+d*(b[1]-a[1]),(a[1]+b[1])*.5-d*(b[0]-a[0]),(a[2]+b[2])*.5*dice(.71,1.21)]
      const s=draw(a,fork,dist,twig)
      if(!twig&&length>1.9&&dice()<.23){
         const ds=dice()<.5?1:-1
         draw([fork[0],fork[1],Math.max(.081,fork[2]*.48)],[fork[0]+(b[1]-a[1])*ds,fork[1]-(b[0]-a[0])*ds,.026],s,true)
      }
      return draw(fork,b,s,twig)
   }
   for(const line of beds){
      let d=0
      for(let i=1;i<line.length;i++)d=draw(line[i-1],line[i],d,false)
   }
   const map=texture(ink,size,size,false)
   map.wrapS=T.ClampToEdgeWrapping
   return map
}

export const spillwayLight=/*glsl*/`
   if(mantle>0.){
      vec2 world=vec2(P.x,-P.z);
      // On the southern escarpment the channels descend by elevation.
      // A top-down projection alone sends the same stream back uphill
      // on each fold of a cliff. Switch back to plan beyond the rim.
      float face=(1.-smoothstep(77.,81.,world.y))*(1.-smoothstep(19.,33.,abs(world.x)));
      world.y=mix(world.y,world.y*.13+(P.y-30.)*1.04+50.,face);
      vec2 flowUV=(world+vec2(54.,-41.)+(paint.gb-.5)*.49+(grit.gb-.5)*.165)/108.;
      vec3 lakebed=texture(veins,flowUV).rgb;
      float apron=lakebed.g*mantle;
      float trace=lakebed.r*mantle;
      float eddy=texture(randomField,vec2(P.x*.071,lakebed.b*3.7-t*.18)).g;
      float bright=smoothstep(.18,.83,eddy+.41*(paint.r-.5)+.32*(grit.r-.5));
      float flare=smoothstep(.39,.7,trace+bright*.27);
      float spill=trace*trace*(.81+.32*bright);
      base*=1.-apron*.61;
      add+=vec3(1.,.103,.006)*(.31*apron*apron+1.16*trace)
          +vec3(1.77,.536,.052)*(spill+flare*bright*1.26);
   }`
