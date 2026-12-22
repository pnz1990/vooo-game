import * as T from 'three'
import {V,rng,noise,TAU,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ground,normalAt} from '../../src/world/land'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {blade,flower} from '../../src/art/petals'
import {oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {cut,reach,fieldTrack,laneWidth,ridgeTrack} from './fields'

type Dice=ReturnType<typeof rng>
const stemColour=new T.Color(0x527036),seed=new T.Color(0xffde80)
const sprout=new T.Color(0x79a336),shadow=new T.Color(0x244b34)
const ripe=new T.Color(0xcc253d),blush=new T.Color(0xff6648),pip=new T.Color(0x77242b)

// The curved face widens near the leafy calyx and ends in a blunt taper.
// Each golden achene sits over a carmine recess on that same surface.
export function strawberryFruit(b:Draft,origin:V,axis:V,radius:number,green=false){
   const first=b.count,segments=15,rows=10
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
         for(const [x,h,c] of [[-.075,0,shade],[0,-.142,shade],[.077,0,shade],[0,.093,shade],
             [-.041,.018,seed],[0,-.066,seed],[.041,.018,seed],[0,.076,seed]] as const){
            const p=center.clone().addScaledVector(right,x*radius).addScaledVector(along,h*radius)
            if(c===seed)p.lerp(origin,-.021)
            b.point(p,c,0,0,1,0,1)
         }
         b.quad(k,k+1,k+2,k+3)
         b.quad(k+4,k+5,k+6,k+7)
      }
   }
   for(let j=0;j<7;j++){
      const a=TAU*j/7
      const v=new V(Math.sin(a),0,Math.cos(a)).applyQuaternion(q)
      const side=new V(Math.cos(a),0,-Math.sin(a)).applyQuaternion(q)
      blade(b,origin.clone().addScaledVector(axis,radius*1.14),
         origin.clone().addScaledVector(axis,radius*(j%2?.769:1.04)).addScaledVector(v,radius*.991),
         axis.clone().multiplyScalar(.142*radius),side.multiplyScalar(radius*.217),shadow,sprout,
         {rows:3,cols:2,crease:.176})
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
      if(followTarget.w>0.&&isMirror==0.&&distance(cameraPosition,P)<1.19)discard;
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
   return m
}

export function strawberryRows(u:Fields){
   const group=new T.Group(),paint=cropPaint(u),r=rng(77410),node=new T.Object3D()
   const batches=Array.from({length:7},()=>[] as T.Matrix4[])
   const plant=(x:number,n:number,size:number,flowerOnly=false)=>{
      const y=ground(x,-n),normal=normalAt(x,-n)
      if(y<.386||normal.y<.721)return
      if(x<46&&n>70.7||Math.hypot(x-46.93,n-70.65)<1.64||Math.hypot(x-41.96,n-70.73)<1.42)return
      for(let i=0;i<2;i++)if(Math.abs(x-reach(n,i))<cut(n,i)+.16)return
      node.quaternion.setFromUnitVectors(up,normal.lerp(up,.26).normalize())
      node.rotateY(r(0,TAU))
      node.position.set(x,y-.012,-n)
      node.scale.set(size,size*r(.83,1.237),size)
      node.updateMatrix()
      batches[Math.floor(flowerOnly?r(5,7):r(0,5))].push(node.matrix.clone())
   }
   for(const side of [-1,1]){
      for(let row=0;row<3;row++){
         for(let x=44.053+r(.18,.64);x<82;x+=r(.731,1.309)){
            const windrow=laneWidth(x)+.53+row*.931+r(-.08,.176)
            const n=fieldTrack(x)+side*windrow
            const q=noise(x*.311,n*.247)
            if(q<.232||Math.abs(n-ridgeTrack(x))<2.1)continue
            plant(x,n,r(.59,1.1)*(.813+q*.405),r()<(row===0?.337:.186))
         }
      }
      for(let x=49;x<78.1;x+=r(.967,2.47)){
         if(r()<.238)continue
         plant(x,ridgeTrack(x)+side*r(1.14,1.388),r(.43,.841),r()<.413)
      }
   }
   batches.forEach((batch,i)=>{
      const m=new T.InstancedMesh(bush(8210+i*11,i<5),paint,batch.length)
      batch.forEach((matrix,j)=>m.setMatrixAt(j,matrix))
      m.name='Strawberry rows '+i
      group.add(m)
   })
   return group
}
