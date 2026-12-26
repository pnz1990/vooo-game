import * as T from 'three'
import {V,rng,TAU,smooth,up} from '../math'
import {Draft} from '../art/mesh'
import {material} from '../render/surface'
import {lean,shy} from '../render/shy'
import type {Fields} from '../render/field'
import {leaf,outlines,flower} from '../art/petals'
import {oval} from '../art/loft'
import {roundness} from '../art/round'
import {ring,sweep} from '../art/sweep'

type Dice=ReturnType<typeof rng>
const stemColour=new T.Color(0x527036),seed=new T.Color(0xffde80)
const sprout=new T.Color(0x79a336),shadow=new T.Color(0x244b34)
/** The outline of a seed, once round against the clock: a drop with its narrow end towards the leaves. */
export const seedling:readonly (readonly [x:number,h:number])[]=Array.from({length:8},(_,i)=>{const a=(i+.5)*TAU/8;return [Math.cos(a)*(1-.26*Math.sin(a)),Math.sin(a)] as const})
const ripe=new T.Color(0xcc253d),blush=new T.Color(0xff6648),pip=new T.Color(0x77242b)

// The curved face widens near the leafy calyx and ends in a blunt taper.
// Each golden achene sits over a carmine recess on that same surface.
export function strawberryFruit(b:Draft,origin:V,axis:V,radius:number,green=false){
   const first=b.count,segments=roundness(radius*.94,15,2),rows=Math.round(segments*.67)
   const q=new T.Quaternion().setFromUnitVectors(up,axis)
   const radial=(v:number)=>Math.sin(v*Math.PI)*(.58+.714*v)*radius
   const point=(v:number,a:number,add=0)=>{
      const r=(radial(v)+add)*(1+.043*Math.sin(a*5+.42*v))
      return new V(r*Math.sin(a),-Math.cos(Math.PI*v)*radius*1.141,r*Math.cos(a)).applyQuaternion(q).add(origin)
   }
   const dark=green?new T.Color(0x8cac43):ripe
   const light=green?new T.Color(0xf3dd74):blush
   for(let i=0;i<=rows;i++){
      const v=i/rows
      for(let j=0;j<=segments;j++){
         const a=TAU*j/segments
         const tint=dark.clone().lerp(light,.353+.141*Math.sin(a*4.03)+.32*smooth(.44,.92,v))
         b.point(point(v,a),tint,0,v,.814+.172*v,0,1)
      }
   }
   b.join(first,segments,rows)
   for(let i=0;i<5;i++){
      const v=.238+.121*i,num=[6,8,10,10,8][i]
      for(let j=0;j<num;j++){
         const a=TAU*(j+(i%2)*.52)/num
         const k=b.count
         const center=point(v,a,.031*radius)
         const right=new V(Math.cos(a),0,-Math.sin(a)).applyQuaternion(q)
         const along=point(v+.05,a).sub(point(v-.05,a)).normalize()
         const shade=green?stemColour:pip
         for(const [wide,long,down,c] of [[.070,.108,.022,shade],[.039,.066,0,seed]] as const)for(const [x,h] of seedling){
            const p=center.clone().addScaledVector(right,x*wide*radius).addScaledVector(along,(h*long-down)*radius)
            if(c===seed)p.lerp(origin,-.021)
            b.point(p,c,0,0,1,0,1)
         }
         for(const e of [k,k+8])for(let i=1;i<7;i++)b.triangle(e,e+i,e+i+1)
      }
   }
   for(let j=0;j<7;j++){
      const a=TAU*j/7
      const v=new V(Math.sin(a),0,Math.cos(a)).applyQuaternion(q)
      const side=new V(Math.cos(a),0,-Math.sin(a)).applyQuaternion(q)
      leaf(b,origin.clone().addScaledVector(axis,radius*1.14),
         origin.clone().addScaledVector(axis,radius*(j%2?.769:1.04)).addScaledVector(v,radius*.991),
         axis.clone().multiplyScalar(.142*radius),side.multiplyScalar(radius*.217),shadow,sprout,outlines.oval,
         {crease:.176})
   }
}

function leaflet(b:Draft,r:Dice,base:V,theta:number,len:number,high:number){
   const start=b.count,tone=shadow.clone().lerp(sprout,r(.39,.91)),p=new V()
   const dir=new V(Math.cos(theta),0,Math.sin(theta))
   const across=new V(dir.z,0,-dir.x)
   for(let i=0;i<=10;i++){
      const v=i*.1
      const w=len*(.221+.128*v)*Math.sin(Math.PI*v)**.57*(i%2?1.165:.94)
      for(let j=-1;j<=1;j++){
         p.copy(base).addScaledVector(dir,v*len).addScaledVector(across,w*j)
         p.y+=high*v+Math.sin(v*Math.PI)*len*.27-.177*w*Math.abs(j)
         b.point(p,tone,j,v,.45+.53*Math.sqrt(v),0,-1)
      }
   }
   b.join(start,2,10)
}
export function bush(seed:number,fruit:boolean){
   const b=new Draft(),r=rng(seed)
   const turn=r(0,TAU)
   for(let i=0;i<6;i++){
      const a=i*2.399+turn
      const s=i>3?.077:.196
      const tip=new V(Math.cos(a)*s,r(.173,.381)+(i>3?.17:0),Math.sin(a)*s)
      sweep(b,[ring(new V(0,-.092,0),.012),ring(tip,.009)],stemColour,{sides:4})
      for(let j=-1;j<=1;j++)leaflet(b,r,tip,a+j*.974,r(.192,.312),r(-.142,.092))
   }
   const flowers=fruit?2:5
   for(let i=0;i<flowers;i++){
      const a=turn+i*2.399
      const dir=new V(Math.cos(a),0,Math.sin(a))
      const center=dir.clone().multiplyScalar(r(.144,.324)).setY(r(.286,.651))
      const ray=dir.clone().setY(r(.451,2.021)).normalize()
      sweep(b,[ring(new V(0,-.068,0),.008),ring(center,.005)],stemColour,{sides:4})
      flower(b,center,ray,r(.061,.092),5,0xffdf9d,0xfffaeb,.166,a)
      oval(b,center.clone().addScaledVector(ray,.017),.026,.022,.026,0xffac32,{segments:6,steps:3})
   }
   if(fruit)for(let i=0;i<2;i++){
      const a=turn+1.231+i*2.45
      const h=r(.137,.217)
      const origin=new V(Math.sin(a)*.379,h+r(.068,.18),Math.cos(a)*.379)
      const up=new V(-.21*Math.sin(a),1,-.21*Math.cos(a)).normalize()
      sweep(b,[ring(new V(0,.061,0),.013),ring(new V(origin.x*.55,.541,origin.z*.55),.011),
         ring(origin.clone().addScaledVector(up,1.09*h),.008)],stemColour,{sides:5,divisions:6})
      strawberryFruit(b,origin,up,h,i===1&&seed%4===0)
   }
   return b.geometry()
}

export function cropPaint(u:Fields){
   const m=material(u,`
      ${shy}
      float fruit=step(.96,A.z);
      float leaf=1.-step(-.86,A.z);
      float line=leaf*(1.-smoothstep(.003,.081,abs(patchUV.x)));
      float lateral=abs(patchUV.x);
      float vein=leaf*(1.-smoothstep(.01,.073,abs(fract(patchUV.y*4.61-lateral*.47)-.45)));
      float light=sat(n.y+.17);
      float fleck=brush(P.xz*1.83+P.y*.87).r;
      base=C*(.946+.331*fleck+.28*line+.097*vein+.11*light);
      n=normalize(n+vec3(0.,.66,0.)*leaf);
      ao=A.x;thin=.06+.54*leaf;rim=.42;
      add=day*C*fruit*vec3(.212,.086,.079);
   `)
   m.vertexShader=m.vertexShader.replace('gl_Position=projectionMatrix',`
      float beat=dot(instanceMatrix[3].xz,vec2(.781,.47))-t*1.92;
      float bend=sin(beat)+.413*sin(beat*2.47+.83);
      float height=max(.0,position.y);
      P.xz+=vec2(1.,.361)*wind*height*.094*bend;
      gl_Position=projectionMatrix`)
   return lean(m)
}
