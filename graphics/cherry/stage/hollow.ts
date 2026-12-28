import * as T from 'three'
import {V,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL,type Shades} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {bark,cliff} from '../../src/render/soils'
import {glowing,lantern,roof} from './crafts'
import {shy} from '../../src/render/shy'
import {pillar} from './crag'
import {cap,heart,mouth,vestibule} from './isles'
import {at,block} from './ways'

const vermilion=0xb8503f,dark=0x5d4335,gilt=0xc98a3f,iron=0x3c3540,rosewood=0x8a5a48
// The inside of the passage, as a share of the way in and an angle that
// runs from the floor on the left over the crown to the floor on the right.
export function throat(f:number,a:number,rough=1){
   const {from,to,wide,high,x,y}=vestibule,n=mix(from+.5,to+.2,f)
   const swell=1+.09*Math.sin(f*7.4)+.05*Math.sin(f*17),c=Math.cos(a),s=Math.max(0,Math.sin(a))
   const k=(wide+.16)*swell+rough*.34*(noise(n*.9+c*2.1,s*3.1+8)-.4),h=(high-.25)*swell*(1-.1*f)+rough*.4*(noise(n*.8-c*1.7,s*2.3+40)-.5)
   return new V(x-c*Math.max(wide+.03,k)*(1-.1*s**4),y-.12+s**.74*h,-n)
}
// It is one skin and so one piece of rock: `cliff` lays its pattern by that number, and where it changed from one row to
// the next, metres of pattern were squeezed in between and drew frames on the wall.
function lining(b:Draft,cols:number,rows:number,rough:number){
   const first=b.count,c=new T.Color()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=j/rows,a=i/cols*Math.PI
      c.setScalar(mix(1.02,.86,f))
      b.point(throat(f,a,rough),c,Math.sin(i*2.1+j)*.6,.5,mix(.92,.5,smooth(0,.6,f))+.3*smooth(.72,1,f),.37,.34*smooth(.4,0,f))
   }
   // Its far end opens out into the wall of the hall, like the bell of a horn.
   for(const [out,back,shade] of [[.24,.04,.74],[.7,-.12,.66],[1.4,-.45,.62],[2.3,-1.05,.55],[3.2,-2.2,.45]])for(let i=0;i<=cols;i++){
      const a=i/cols*Math.PI,p=throat(1,a,rough),lump=1+.3*(noise(i*.4,out*2.3)-.5)
      p.x-=Math.cos(a)*out*lump;p.y+=Math.sin(a)*out*.8*lump;p.z-=back
      b.point(p,c.setScalar(.84),Math.sin(i*2.1+out*3)*.6,.5,shade,.37,0)
   }
   b.join(first,cols,rows+5)
   // Packed earth under the flagstones, or the sky shines through the joints.
   const bed=b.count,trough=[[-1,.35],[-1,-.3],[1,-.3],[1,.35]]
   for(let j=0;j<=6;j++)for(const [s,h] of trough)b.point(new V(vestibule.x+s*(vestibule.wide+.8),vestibule.y+h,-mix(vestibule.from+.3,vestibule.to+.2,j/6)),c.setScalar(.5),s,j,.4,.4,0)
   b.join(bed,3,6,true)
}
// Root ribs that hold the passage open.
function ribs(b:Draft,r:ReturnType<typeof rng>){
   const tint=new T.Color(0x8a624b)
   for(let k=0;k<7;k++){
      const f=.06+k*.15+r(-.03,.03),lean=r(-.09,.09),thick=r(.13,.23),line=[]
      for(let i=0;i<=10;i++){
         const a=mix(-.02,Math.PI+.02,i/10),p=throat(clamp(f+lean*Math.cos(a)+.02*Math.sin(a*5+k)),a),in_=new V(vestibule.x,vestibule.y+1.4,p.z).sub(p).setLength(thick*.35)
         p.add(in_)
         if(i===0||i===10)p.y-=.3
         line.push(ring(p,thick*(1+.5*Math.abs(Math.cos(a))**3)))
      }
      sweep(b,line,tint,{sides:8,divisions:30,cavity:.55,offset:r(0,3),ribs:(a,v)=>1+.13*Math.sin(3*a+v*13)})
   }
   // Two that run the whole length, at the foot of either wall.
   for(const s of [-1,1]){
      const line=Array.from({length:12},(_,i)=>{const f=i/11,p=throat(f,s<0?.06:Math.PI-.06);p.x-=s*.02+.14*s*Math.sin(f*11);p.y=vestibule.y+.06+.05*Math.sin(f*9);return ring(p,.2+.05*Math.sin(f*8))})
      sweep(b,line,tint,{sides:8,divisions:44,cavity:.5,ribs:(a,v)=>1+.12*Math.sin(3*a+v*19)})
   }
}
// Buds that keep a little daylight for later. More of them wait below.
export const buds:[f:number,a:number,size:number][]=[[.36,1.25,.2],[.5,2.02,.16],[.62,1.02,.24],[.7,2.25,.15]]
function porch(wood:Carpenter,metal:Draft,paper:Draft,tiles:Draft,ridge:Draft,stone:Draft,r:ReturnType<typeof rng>){
   const {x,y,n}=mouth,z=n-.62,half=2.36
   for(const s of [-1,1]){
      const p=at(x+s*half,y,z)
      loft(stone,[[-.6,.42,.42],[.22,.42,.42],[.3,.35,.35],[.31,0,0]],0xb3a8a4,{segments:8,steps:1,origin:p,mask:(_a,_y,t)=>[.7+.3*t,.4,.3]})
      loft(wood,[[.28,.215,.215],[2,.225,.225],[4.36,.2,.2]],vermilion,{segments:14,steps:3,origin:p})
      loft(metal,[[.3,.245,.245],[.52,.245,.245],[.55,.225,.225]],iron,{segments:14,steps:1,origin:p})
      loft(metal,[[3.42,.222,.222],[3.46,.24,.24],[3.6,.24,.24],[3.64,.22,.22]],gilt,{segments:14,steps:1,origin:p})
      lantern(metal,paper,at(x+s*(half+.78),y+2.62,z-.16),.66,.42,s*.3)
      wood.beam(at(x+s*(half-.3),y+3.86,z),at(x+s*(half+1.24),y+3.94,z),.17,.2,dark)
   }
   wood.beam(at(x-half-.5,y+3.52,z),at(x+half+.5,y+3.52,z),.2,.26,0x9c4336)
   wood.beam(at(x-half-.86,y+4.3,z),at(x+half+.86,y+4.3,z),.34,.3,vermilion)
   for(const q of [-1.2,-.4,.4,1.2])wood.beam(at(x+q,y+3.6,z),at(x+q,y+4.2,z),.13,.13,dark)
   roof(tiles,ridge,at(x,y+4.42,z-.12),3.72,1.3,1.18,0)
   // The boards one sees from below, between the eaves.
   for(let i=0;i<7;i++)wood.beam(at(x-3.1,y+4.4,z-.96+i*.29),at(x+3.1,y+4.4,z-.96+i*.29),.06,.27,rosewood)
   // Worn flagstones, from the last plank to the dark.
   for(let j=0;j<13;j++){
      const k=j%2?3:2,span=vestibule.wide*2+.1
      let q=-span/2
      for(let i=0;i<k;i++){
         const w=i===k-1?span/2-q:span/k*r(.82,1.16),c=q+w/2
         block(stone,at(x+c,y+r(-.012,.016),vestibule.from+.72+j*1.16),new V(1,0,r(-.02,.02)).normalize(),new V(r(-.02,.02),0,-1).normalize(),w-.05,.5,1.1,r,.22*Math.max(0,1-j/11),mix(1.08,.8,Math.min(1,j/9)))
         q+=w
      }
   }
}
export function hollow(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(5150),rock=new Draft(),shell=new Draft(),limb=new Draft(),stone=new Draft(),wood=new Carpenter(414),metal=new Draft(),paper=new Draft(),tiles=new Draft(),ridge=new Draft(),pods=new Draft()
   root.name='Orchard Gate'
   lining(shell,30,34,1)
   ribs(limb,r)
   porch(wood,metal,paper,tiles,ridge,stone,r)
   const {x,y,n}=mouth
   // The rock ends just below the lawn, wherever there is lawn above it. Its split tops would lie in the grass like boxes.
   const below=(px:number,pn:number,top:number,wide:number)=>{
      for(const [i,j] of [[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8],[.6,.6],[-.6,.6]]){const h=cap(heart,px+i*wide,pn+j*wide);if(h>top-3)top=Math.min(top,h-.16)}
      return top
   }
   // Rock on either side and over the crown, so nothing gapes.
   for(const [dx,top,foot,wide,dn] of [[-3.5,43.1,35.6,1.25,.9],[-4.9,42.4,35.2,1.2,.8],[3.5,43,35.6,1.25,.9],[4.8,42.2,35.2,1.15,.7],[-1.5,43.4,41.35,1.15,.95],[.2,43.5,41.45,1.2,1],[1.7,43.4,41.3,1.1,.9]] as const)
      pillar(rock,at(x+dx,0,n+dn+.1),below(x+dx,n+dn+.1,top,wide),foot,wide,new V(),r,.8,r(),r(.92,1.08))
   // From the door to the pink fall the cliff steps back in split blocks.
   for(const [dx,top,foot,wide,dn] of [[4.2,43.8,38.6,1.15,3.4],[5.7,43.7,37.6,1.1,3],[7,43.8,38.8,1.2,3.5],[8.4,43.6,38,1.1,3.3],[9.6,43.4,37.2,1.15,3.9],[10.7,43.2,38.8,.95,4.6],
      [6.2,40.6,34.6,.95,1.9],[7.5,41.2,35.6,.9,2.3],[8.9,40.4,34.2,1.05,2.6],[10.2,40.9,35.4,.9,3.4],[7.9,38.4,32.8,.9,1.5],[9.7,38,32.4,.95,2.3],[11,38.6,33.2,.8,3.6]] as const)
      pillar(rock,at(x+dx,0,n+dn),below(x+dx,n+dn,top,wide),foot,wide,new V(0,0,-.05),r,.34,r(),r(.9,1.1))
   // The old tree has put two feet down either side of the door.
   const tint=new T.Color(0x9a704f)
   const leg=(s:number,k:number,spots:[number,number,number,number][])=>{
      const line=spots.map(([dx,h,dn,w])=>ring(at(x+s*dx,y+h,n+dn),w*k,w*k*.86))
      sweep(limb,line,tint,{sides:18,divisions:46,cavity:.66,offset:r(0,3),bend:.5,ribs:(a,v)=>1+.12*Math.sin(4*a+v*7+s)+.05*Math.sin(9*a-v*11)})
   }
   // Up on the lawn they come out of the ground.
   const under=(dx:number,dn:number,deep:number)=>cap(heart,x+dx,n+dn)-y-deep
   leg(-1,1,[[2.1,under(-2.1,9.4,1.5),9.4,.55],[1.85,under(-1.85,7.6,.5),7.6,1.02],[1.7,7.6,5.6,1.2],[2.7,7.3,1.4,1.12],[3.7,5.7,-1.1,1],[4.05,3.4,-1.75,.86],[4.5,1.25,-1.9,.78],[5.5,.1,-2.25,.56],[6.9,-.3,-2.5,.24]])
   leg(1,1,[[.5,under(.5,8.9,1.5),8.9,.55],[.95,under(.95,7.3,.5),7.3,1.02],[1.3,7.6,5.6,1.2],[2.5,7.35,1.3,1.1],[3.75,5.8,-1,.98],[4.2,3.5,-1.6,.84],[4.75,1.3,-1.7,.74],[5.5,.12,-2.1,.5],[6.3,-.3,-2.9,.22]])
   leg(-1,.5,[[3,7,.6,1],[3.05,5.5,-1.3,.9],[2.96,3.7,-1.5,.76],[3.3,1.7,-1.5,.6],[3.1,.2,-1.7,.46],[3.5,-.3,-2.3,.2]])
   leg(1,.46,[[2.7,7.1,.6,1],[2.95,5.6,-1.2,.9],[3.02,3.6,-1.4,.76],[3.4,1.6,-1.4,.6],[3.2,.2,-1.6,.46],[3.7,-.3,-2.2,.2]])
   // Vines that hang over the lintel.
   for(let i=0;i<11;i++){
      const px=x+r(-3.4,3.4),l=r(.5,1.7),p=at(px,y+6.3,n-1.05+r(-.2,.2))
      piping(limb,[p,p.clone().add(new V(r(-.1,.1),-l*.5,.05)),p.clone().add(new V(r(-.15,.15),-l,.02))],.025,0x7a6a42,4,3)
   }
   for(const [f,a,size] of buds){
      const p=throat(f,a),d=new V(vestibule.x,vestibule.y+1.2,p.z).sub(p).normalize()
      p.addScaledVector(d,.1)
      const tip=p.clone().addScaledVector(d,size*1.6).add(new V(0,-size*1.4,0))
      piping(limb,[p,p.clone().lerp(tip,.5).addScaledVector(d,.1),tip],.035,0x7c6a46,5,4)
      loft(pods,[[-size,0,0],[-size*.72,size*.42,size*.42],[-size*.1,size*.66,size*.66],[size*.42,size*.44,size*.44],[size*.74,size*.1,size*.1],[size*.86,0,0]],0xffb7a6,{segments:9,steps:3,origin:tip,
         pigment:(c,g,h)=>c.multiplyScalar(1.05+.2*Math.cos(5*g)-.5*Math.max(0,h/size))})
   }
   root.add(rock.mesh(cliff(u),'Gate rock'),shell.mesh(cliff(u,{cracked:.45}),'Passage'),limb.mesh(bark(u),'Gate roots'),stone.mesh(cliff(u,{cracked:.3,cool:.7}),'Gate stones'),wood.mesh(joinery(u),'Gate timber'),
      metal.mesh(celPaint(u,shy+'rim=.18;'),'Gate metal'),paper.mesh(glowing(u),'Gate paper'),
      tiles.mesh(celPaint(u,'vec3 stroke=brush(P.xz*.3+P.y*.2);base*=.86+.5*stroke.r;rim=.2;'),'Gate tiles'),ridge.mesh(celPaint(u,'rim=.2;'),'Gate ridge'),
      pods.mesh(celPaint(u,'add=C*vec3(1.,.62,.5)*(.95+.3*sin(t*1.3+P.z*2.));rim=.16;spice=.3;'),'Glow buds'))
   for(const m of root.children)if(['Gate metal','Gate paper','Gate ridge','Gate tiles','Glow buds'].includes(m.name))m.userData.noClip=true
   shades?.register(root,STILL)
   return root
}

