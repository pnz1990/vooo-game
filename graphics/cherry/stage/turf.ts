import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {blade,flower} from '../../src/art/petals'
import {meadowMaterial,tuft} from '../../src/art/meadow'
import {STILL,type Shades} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {Bloom,blossoms,type Puff} from '../render/blossom'
import {cliff} from '../render/ground'
import {pillar} from './crag'
import {cap,carpet,drowned,flagged,heart,inset,isles,onCap,trodden,type Isle} from './isles'
import {boleAt} from './elder'
import {trees} from './sakura'

// Is there room for something of this size to grow or lie here?
export type Taken=(x:number,n:number,r:number)=>boolean
const bare=(s:Isle,x:number,n:number)=>s===heart&&Math.hypot(x,n)<boleAt(Math.atan2(n,x),47)+.5

// Six tufts of grass, two dwarf ferns and five sorts of small flower. Every
// isle draws from the same few, so all of the planting is a dozen batches.
function species(){
   const r=rng(8813),list:T.BufferGeometry[]=[]
   for(let k=0;k<4;k++){
      const b=new Draft()
      for(let i=0;i<2;i++)tuft(b,new V(r(-.1,.1),-.04,r(-.1,.1)),r,r(.17,.34)+.04*k,6,r(.35,.95),false)
      list.push(b.geometry())
   }
   for(const [petal,heart1,size,count] of [[0xfff6ee,0xffcb6a,.056,6],[0xf7a9b6,0xffe08a,.052,6],[0xffd3d6,0xf4a45e,.045,7],[0xf6826f,0xffd36e,.047,5]] as const){
      const b=new Draft(),stem=new T.Color(0x7c8a44)
      for(let i=0;i<count;i++){
         const p=new V(r(-.3,.3),-.05,r(-.3,.3)),head=p.clone().add(new V(r(-.08,.08),r(.16,.36),r(-.08,.08))),w=new V(r(-1,1),0,r(-1,1)).normalize().multiplyScalar(.006)
         const k=b.count
         b.point(p.clone().sub(w),stem);b.point(p.clone().add(w),stem);b.point(head.clone().add(w),stem,0,1,1,head.y);b.point(head.clone().sub(w),stem,0,1,1,head.y);b.quad(k,k+1,k+2,k+3)
         const n=new V(r(-.5,.5),1,r(-.3,.6)).normalize(),first=b.count
         flower(b,head,n,size*r(.8,1.35),5,heart1,petal,r(.02,.26),r(0,TAU))
         for(let j=first;j<b.count;j++){b.mask[3*j+1]=head.y;b.uv[2*j+1]=Math.max(.35,b.uv[2*j+1])}
      }
      list.push(b.geometry())
   }
   const b=new Draft()
   for(let i=0;i<13;i++){
      const a=i*2.4+r(-.3,.3),d=new V(Math.sin(a),0,Math.cos(a)),tip=d.clone().multiplyScalar(r(.26,.48)).setY(r(.06,.34))
      blade(b,d.clone().multiplyScalar(.04).setY(-.06),tip,new V(0,.15,0),new V(.07*d.z,0,-.07*d.x),new T.Color(0x2f4a2a),new T.Color(0x93a24a),{rows:3,cols:2,wind:.08,taper:.6})
   }
   list.push(b.geometry())
   return list
}
// The lake's grass is cut for evening light. Shift it to this olive lawn.
export function lawnBlades(u:Fields){
   const m=meadowMaterial(u)
   m.fragmentShader=m.fragmentShader.replace('vec3 tip=mix(vec3(.454,.638,.244),vec3(.786,.677,.235),gold);','vec3 tip=mix(vec3(.70,.70,.34),vec3(.80,.66,.27),gold);C1=vec3(1.02,.93,.86);')
      .replace('base=C*(.927','base=C*C1*(.927').replace('float blade=sat(patchUV.y)','vec3 C1;float blade=sat(patchUV.y)')
   return m
}
export function turfs(u:Fields,taken:Taken){
   const root=new T.Group(),kinds=species(),grass=lawnBlades(u),petals=meadowMaterial(u,true),place=new T.Object3D(),n3=new V()
   root.name='Meadows'
   for(const s of isles){
      if(s.far)continue
      const r=rng(Math.round(s.seed*389)),cells=kinds.map(()=>[] as T.Matrix4[]),area=Math.PI*s.w*s.d
      const plant=(x:number,n:number,scale:number,kind:number)=>{
         const edge=inset(s,x,n)
         if(edge<.06||bare(s,x,n)||drowned(s,x,n)<.1||taken(x,n,.1))return
         const y=cap(s,x,n,edge)
         n3.set(cap(s,x-.12,n,edge)-cap(s,x+.12,n,edge),.24,cap(s,x,n+.12,edge)-cap(s,x,n-.12,edge)).normalize()
         place.position.set(x,y-.01,-n);place.quaternion.setFromUnitVectors(up,n3);place.rotateY(r(0,TAU))
         place.scale.set(scale,scale*r(.75,1.3),scale);place.updateMatrix()
         cells[kind].push(place.matrix.clone())
      }
      const q:[number,number]=[0,0]
      // Uneven beds, thick at the rim and along the way, thin where petals lie.
      const count=Math.min(5200,Math.round(area*(s===heart?1.5:7.5)))
      for(let i=0;i<count;i++){
         onCap(s,r(0,TAU),Math.sqrt(r()),q)
         const [x,n]=q,road=trodden(s,x,n),edge=inset(s,x,n)
         if(road<1.15+.5*noise(x*1.3,n*1.3)||flagged(s,x,n)>.1)continue
         const bed=.5+fbm(x*.24+9,n*.24+s.seed,3),want=smooth(.36,.7,bed)+.8*smooth(.9,.1,edge)-.55*carpet(s,x,n,road)
         if(r()<want)plant(x,n,r(.72,1.25)*(1+.3*smooth(.7,.1,edge)),Math.floor(clamp(noise(x*.4,n*.4)*4+r(-.7,.7),0,3.9)))
      }
      const lip=Math.round((s.w+s.d)*(s===heart?9:12))
      for(let i=0;i<lip;i++){onCap(s,r(0,TAU),1-r(.004,.05),q);plant(q[0],q[1],r(.8,1.3),Math.floor(r(0,4)))}
      const beds=Math.round(3+area/38)
      for(let i=0;i<beds;i++){
         onCap(s,r(0,TAU),Math.sqrt(r(.05,.9)),q)
         const [cx,cn]=q,kind=4+Math.floor(r(0,3.7)),wide=r(.9,2.3)
         if(trodden(s,cx,cn)<1)continue
         for(let j=0;j<wide*13;j++){const a=r(0,TAU),d=wide*Math.sqrt(r());const x=cx+Math.cos(a)*d,n=cn+Math.sin(a)*d*.7;if(trodden(s,x,n)>.95)plant(x,n,r(.75,1.2),r()<.86?kind:4+Math.floor(r(0,4)))}
      }
      for(const o of trees)if(!o.far&&inset(s,o.x,o.n)>0&&Math.abs(o.y-s.y)<4)for(let j=0;j<9;j++){const a=r(0,TAU),d=o.girth*r(1.1,2.6);plant(o.x+Math.cos(a)*d,o.n+Math.sin(a)*d,r(.8,1.4),j%3?Math.floor(r(0,4)):8)}
      cells.forEach((list,i)=>{
         if(!list.length)return
         const m=new T.InstancedMesh(kinds[i],i>3&&i<8?petals:grass,list.length)
         list.forEach((v,j)=>m.setMatrixAt(j,v))
         m.name=`Meadow ${s.id} ${i}`
         m.userData.noShade=true
         m.userData.viewDistance=i>3&&i<8?58:42
         root.add(m)
      })
   }
   return root
}

// Boulders that surfaced long ago, and azaleas in the lee of the trees.
type Boulder=[isle:string,x:number,n:number,size:number,tall:number]
const boulders:Boulder[]=[['lamp',-9.4,.6,1.5,.9],['lamp',-5.8,5.6,.8,.55],['lamp',6.4,-6.8,.9,.5],['lamp',-3.4,-8.2,.7,.4],
   ['root',-7.8,1.6,1,.6],['meadow',6.4,7.2,1.35,.7],['meadow',-11.6,-2.6,.9,.55],['meadow',10.8,-3.6,1.2,.55],['meadow',11.8,-5.2,.6,.4],
   ['mill',7.2,.6,1.9,1.2],['mill',9.4,-1.2,1.1,.7],['mill',5.6,-7.4,1.3,.8],['mill',-9.8,4.4,.8,.5],['pond',-1.2,6.8,1.3,.8],['pond',6.6,3.2,.9,.6],
   ['west1',2.4,4.8,1.6,.8],['west2',-4.8,3.2,1.5,.95],['west2',3.2,-5.8,.8,.5],['east1',2.6,-1.8,.9,.9],['east2',-2.8,4.8,1.8,1.1],['east2',5.2,-4.4,.9,.6],
   ['heart',-27.4,-5,1.6,1],['heart',-20.4,-22.4,1.2,.7],['heart',29.6,1.6,1.5,.95],['heart',23.6,-19.6,1.3,.8],['heart',8.4,29.2,1.6,1],['heart',-20.8,22.6,1.3,.8],['heart',5.6,-29.2,.9,.5],['heart',-6.4,-30,.8,.45],
   ['court',-9,12,1.4,.9],['court',12.6,-9,1.2,.8]]
export const stones=boulders.flatMap(([id,dx,dn,size,tall])=>{
   const s=isles.find(o=>o.id===id)!,x=s.x+dx,n=s.n+dn
   return inset(s,x,n)>size*.4?[{x,n,y:cap(s,x,n),size,tall,isle:s}]:[]
})
export function rubble(u:Fields,shades?:Shades){
   const root=new T.Group(),b=new Draft(),r=rng(610)
   root.name='Boulders'
   // The isle's own rock where it breaks the surface: split blocks that lean
   // on each other, the tallest in the middle, with moss on their heads.
   for(const o of stones){
      const at=new V(o.x,0,-o.n),foot=o.y-.55,turn=r(0,TAU),count=Math.round(4+o.size*1.6),lean=new V(Math.cos(turn)*.1,0,Math.sin(turn)*.1)
      pillar(b,at,o.y+o.tall*r(1,1.12),foot,o.size*.56,lean,r,r(.4,.8),r(),r(1,1.14))
      for(let i=0;i<count;i++){
         const a=turn+(i+r(-.24,.24))*TAU/count,k=i%3,d=o.size*[.52,.62,.8][k]*r(.92,1.08),h=o.tall*[.78,.52,.24][k]*r(.86,1.14),w=o.size*[.4,.34,.2][k]*r(.9,1.12)
         pillar(b,at.clone().add(new V(Math.cos(a)*d,0,Math.sin(a)*d*.86)),o.y+h,foot,w,new V(-Math.cos(a)*.13,0,-Math.sin(a)*.13),r,r(.3,.8),r(),r(.94,1.12))
      }
   }
   root.add(b.mesh(cliff(u),'Mossy boulders'))
   shades?.register(root,STILL)
   return root
}
const bushes:[string,number,number,number,number][]=[['lamp',-11.2,3.4,1.5,1],['lamp',-9.6,6.2,1.1,0],['lamp',2.6,6.6,.9,1],['root',-8.6,4.6,1.2,1],['root',3.8,7.8,1,1],['meadow',-7.2,7.4,1.3,.9],['meadow',12.4,5,1.1,1],
   ['mill',11.6,1.2,1.5,1],['mill',6.8,7.4,1.2,0],['mill',-6.4,8.4,1,1],['pond',9.6,-1.8,1.1,0],['pond',2.4,7.8,1.3,1],['west1',-6,2.2,1.2,0],['west2',-7,3.4,1.5,0],['west2',7.4,2,1,1],['east2',5.6,3.8,1.4,.9],['east2',-7.8,2.4,1.1,0],['east1',6.2,.6,.9,1],
   ['heart',-29.4,4.4,1.7,0],['heart',-27.6,11.6,1.4,1],['heart',-22,-18.4,1.5,0],['heart',29.6,9.8,1.7,0],['heart',29,-9,1.3,1],['heart',21.6,-21.8,1.4,0],['heart',-10.6,28.8,1.6,1],['heart',17.4,26.4,1.6,0],['heart',-24,18,1.7,0],['court',-14,1,1.4,1],['court',13,4,1.3,0]]
export function shrubs(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(97),paint=blossoms(u,.5),rose=new Bloom(r),leaf=new Bloom(r),roseMass=new Draft(),leafMass=new Draft()
   root.name='Azaleas'
   for(const [id,dx,dn,size,pink] of bushes){
      const s=isles.find(o=>o.id===id)!,x=s.x+dx,n=s.n+dn
      if(inset(s,x,n)<.3)continue
      const y=cap(s,x,n),b=pink?rose:leaf,m=pink?roseMass:leafMass
      const whole:Puff={at:new V(x,y+size*.3,-n),r:size,h:size*.72,light:1,hue:pink?.1:0}
      for(let i=0;i<6;i++){
         const a=i*2.4+dx,k=i?.62:0,o:Puff={at:whole.at.clone().add(new V(Math.cos(a)*k*size,i?r(-.16,.06)*size:.2*size,Math.sin(a)*k*size)),r:size*r(.4,.54),h:size*r(.34,.44),light:mix(.8,1.04,i?r():1),hue:r(-.1,.1)}
         b.core(m,o,.82,.7,undefined,whole);b.add(o,Math.round(26*size),.17*Math.sqrt(size),-.4,undefined,whole)
      }
   }
   const green=blossoms(u,.5)
   // The same clusters in three greens.
   green.colour.fragmentShader=green.colour.fragmentShader.replace('vec3 deep=mix(vec3(.535,.305,.41),vec3(.665,.39,.465),s.b);','vec3 deep=mix(vec3(.17,.235,.205),vec3(.245,.295,.19),s.b);')
      .replace('vec3 mid=mix(vec3(.80,.47,.565),vec3(.88,.555,.585),sat(s.b+A.z));','vec3 mid=mix(vec3(.325,.41,.235),vec3(.43,.47,.225),sat(s.b+A.z));')
      .replace('vec3 lit=mix(vec3(.968,.715,.745),vec3(.992,.782,.755),sat(s.b+A.z));','vec3 lit=mix(vec3(.55,.60,.29),vec3(.66,.655,.30),sat(s.b+A.z));')
      .replace('vec3 hot=vec3(1.02,.906,.868);','vec3 hot=vec3(.83,.80,.45);').replace('vec3(.17,.058,.0)*edge','vec3(.10,.10,.0)*edge')
   for(const [b,m,p,name] of [[rose,roseMass,paint,'Azalea'],[leaf,leafMass,green,'Laurel']] as const){
      const inner=m.mesh(p.colour,name+' mass'),f=b.mesh(p.colour,name+' sprays')
      f.userData.noShade=true
      inner.userData.noClip=f.userData.noClip=true
      root.add(inner,f)
      shades?.register(inner,STILL)
   }
   return root
}
