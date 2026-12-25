import * as T from 'three'
import {TAU,V,fbm,mix,noise,rng,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {sample} from '../../src/environment/course'
import {bearing,depth,ground,ledges,limbs,slide,spot,stump,sx,sn,wall,within} from './hollows'
import {vestibule} from './isles'
import {aside} from '../../src/render/shy'

// What the great flower wakes: every root in the hall remembers that it
// belongs to a cherry tree. The buds are all there from the start, folded up
// in a single point. Each opens when the light has come as far as it.
type Dice=ReturnType<typeof rng>
const near=sample(),c0=new T.Color(),c1=new T.Color(),side=new V(),fore=new V(),tip=new V(),p=new V(),q=new V()
const hues:[root:number,tip:number][]=[[0xe58ba0,0xffe4e4],[0xd9748f,0xf9bccb],[0xeb9aa6,0xfff1ec],[0xf0a884,0xfff0d6]]
// `late` is how long it waits after the light has passed, `sway` how far the
// air carries it.
export function blossom(b:Draft,at:V,out:V,size:number,r:Dice,late:number,sway=0){
   side.crossVectors(out,Math.abs(out.y)>.9?p.set(1,0,0):up).normalize();fore.crossVectors(side,out)
   const [root,rim]=hues[r()<.1?3:Math.floor(r(0,2.99))],a0=r(0,TAU),cup=r(.1,.5)
   c0.set(root);c1.set(rim)
   for(let i=0;i<5;i++){
      const a=a0+i*TAU/5,x=Math.cos(a),y=Math.sin(a),k=b.count,long=size*r(.9,1.1)
      const put=(l:number,w:number,rise:number,c:T.Color,shade:number)=>{
         q.copy(side).multiplyScalar(x*l-y*w).addScaledVector(fore,y*l+x*w)
         // Petals catch the light as one cup, not as ten little mirrors.
         const n=tip.copy(out).multiplyScalar(1.35).addScaledVector(q,-cup*.9/size).normalize()
         b.point(p.copy(at).add(q).addScaledVector(out,rise),c.clone().multiplyScalar(shade),late,sway,at.x,at.y,at.z,n)
      }
      put(long*.06,0,0,c0,.86);put(long*.66,-long*.40,long*cup*.62,c1,.93);put(long,0,long*cup,c1,1.04);put(long*.66,long*.40,long*cup*.62,c1,1)
      b.quad(k,k+1,k+2,k+3)
   }
   const k=b.count
   for(let i=0;i<3;i++){const a=a0+i*TAU/3;q.copy(side).multiplyScalar(Math.cos(a)*size*.17).addScaledVector(fore,Math.sin(a)*size*.17);b.point(p.copy(at).add(q).addScaledVector(out,size*.13),c0.set(0xf6c766),late,sway,at.x,at.y,at.z,out)}
   b.triangle(k,k+1,k+2)
}
export function leaf(b:Draft,at:V,out:V,way:V,size:number,r:Dice,late:number,sway=0){
   const k=b.count,w=size*.3
   side.crossVectors(out,way).normalize();c0.set(r()<.5?0x5f8a4a:0x7c9a4e)
   for(const [l,x,h,s] of [[0,0,0,.7],[.5,-1,.1,.95],[1,0,.04,1.15],[.5,1,.1,1.05]])b.point(p.copy(at).addScaledVector(way,l*size).addScaledVector(side,x*w).addScaledVector(out,h*size),c0.clone().multiplyScalar(s),late,sway,at.x,at.y,at.z,out)
   b.quad(k,k+1,k+2,k+3)
}
// Free of every way one walks, surfs or stands on.
function clear(x:number,y:number,n:number){
   const r=Math.hypot(x,n),d=bearing(x,n)
   if(r>wall(d,y)-.08||y>41.8||y<ground(x,n)+.22)return false
   for(const o of limbs){o.road.near(x,n,near);if(near.distance<o.half*.88&&y>near.y-.5&&y<near.y+.9&&near.station>0&&near.station<o.road.length)return false}
   slide.near(x,n,near)
   if(near.distance<.98&&y>near.y-.5&&y<near.y+.9)return false
   if(Math.hypot(x-sx,n-sn)<2.05&&y>stump.y-.4)return false
   return !(n<-18.4&&Math.abs(x-vestibule.x)<2.7&&y>36.6)
}
export function strew(b:Draft,m:T.Mesh,tries:number,size:[number,number],least:number,r:Dice,free=clear){
   const g=m.geometry,P=g.getAttribute('position'),N=g.getAttribute('normal'),at=g.index!,sum:number[]=[],A=new V(),B=new V(),C=new V(),out=new V()
   let all=0
   for(let i=0;i<at.count;i+=3){
      A.fromBufferAttribute(P,at.getX(i));B.fromBufferAttribute(P,at.getX(i+1)).sub(A);C.fromBufferAttribute(P,at.getX(i+2)).sub(A)
      sum.push(all+=B.cross(C).length())
   }
   for(let i=0;i<tries;i++){
      const want=r()*all;let lo=0,hi=sum.length-1
      while(lo<hi){const k=lo+hi>>1;sum[k]<want?lo=k+1:hi=k}
      const u=Math.sqrt(r()),v=r(),w=[1-u,u*(1-v),u*v],spotAt=new V()
      out.set(0,0,0)
      for(let k=0;k<3;k++){const o=at.getX(3*lo+k);spotAt.addScaledVector(A.fromBufferAttribute(P,o),w[k]);out.addScaledVector(A.fromBufferAttribute(N,o),w[k])}
      out.normalize()
      const {x,y,z}=spotAt
      // They come in drifts, and never on the far side of a root.
      if(fbm(x*.36+y*.3+3,z*.36-y*.21,3)<least||out.y<-.72||!free(x,y,-z))continue
      const count=1+Math.floor(r(1,4.4)),late=r(0,3.4),s=r(...size)
      side.crossVectors(out,up).normalize()
      const e=new V().copy(side),f=new V().crossVectors(e,out)
      for(let k=0;k<count;k++){
         const a=k*2.4+r(0,.8),d=k?s*r(.8,1.5):0,g1=spotAt.clone().addScaledVector(e,Math.cos(a)*d).addScaledVector(f,Math.sin(a)*d).addScaledVector(out,s*r(.05,.4))
         const face=out.clone().addScaledVector(e,Math.cos(a)*.5+r(-.2,.2)).addScaledVector(f,Math.sin(a)*.5+r(-.2,.2)).normalize()
         blossom(b,g1,face,s*(k?r(.62,.95):1),r,late+k*.35)
      }
      for(let k=0;k<2;k++)if(r()<.7){const a=r(0,TAU);leaf(b,spotAt,out,e.clone().multiplyScalar(Math.cos(a)).addScaledVector(f,Math.sin(a)).addScaledVector(out,.35).normalize(),s*r(1.3,2),r,late*.6)}
   }
}
// Long strings of blossom that let themselves down from the vault.
function garlands(b:Draft,r:Dice){
   for(let i=0;i<116;i++){
      // Four or five together, like wisteria, and most of them by the wall.
      const g=Math.floor(i/4.4),d=g*137.5+r(-5,5)*(1+i%3),q0=mix(9.4,18.2,noise(g*7.7,3.1)**.6)+r(-.9,.9),top=spot(d,q0,41.9),n=-top.z
      let long=r(1.8,5.8)*(.7+.5*noise(g*3.3,9.2))
      // Nobody should have to part a curtain to see where he is going.
      const over=(y:number)=>{long=Math.min(long,top.y-y-3.7)}
      for(const o of limbs){o.road.near(top.x,n,near);if(near.distance<o.half+2)over(near.y)}
      slide.near(top.x,n,near);if(near.distance<2.6)over(near.y)
      for(const o of ledges)if(within(o,top.x,n)>-1.6)over(o.y)
      // And the first look at the flower, from the way in, stays free.
      if(long<1.2||n<-5.5&&Math.abs(top.x-2.4)<5.6)continue
      const count=Math.round(long/.105),bend=r(0,TAU),late=r(0,2)
      for(let k=0;k<count;k++){
         const f=k/count,a=k*2.39996+bend,w=.13*(1-f)+.03,out=new V(Math.cos(a),r(-.7,.1),Math.sin(a)).normalize()
         blossom(b,top.clone().setY(top.y-f*long-.1).addScaledVector(out,w),out,mix(.15,.05,f**1.4)*r(.85,1.15),r,late+f*long*.8,.34*f*f*long/4)
      }
      for(let k=0;k<4;k++){const a=r(0,TAU),w=new V(Math.cos(a),-.6,Math.sin(a)).normalize();leaf(b,top.clone().setY(top.y-r(.1,.8)),new V(-w.x*.5,.8,-w.z*.5).normalize(),w,r(.3,.5),r,late)}
   }
}
function meadow(b:Draft,r:Dice){
   for(let i=0;i<1500;i++){
      const d=r(0,360),R=Math.sqrt(r(.08,1))*17.4,at=spot(d,R,0),n=-at.z
      if(R>wall(d,28)-.4||depth(at.x,n)>-.25||noise(at.x*.55+17,n*.55)<.60)continue
      at.y=ground(at.x,n)+r(.05,.2)
      blossom(b,at,new V(r(-.4,.4),1,r(-.4,.4)).normalize(),r(.055,.115),r,r(0,3),.02)
   }
}
export function awakening(u:Fields,hall:T.Object3D){
   const b=new Draft(),r=rng(3307),mesh=(name:string)=>hall.getObjectByName(name) as T.Mesh
   strew(b,mesh('Taproot'),1500,[.13,.21],.1,r)
   strew(b,mesh('Hollow roots'),1500,[.11,.18],.06,r)
   strew(b,mesh('Slide'),700,[.1,.16],.06,r)
   strew(b,mesh('Stump'),240,[.11,.17],.0,r)
   strew(b,mesh('Ribs'),2200,[.17,.29],.1,r)
   garlands(b,r);meadow(b,r)
   const paint=celPaint(u,aside+'ao=1.;wrap=.42;spice=.3;rim=.2;add=base*(vec3(.17,.10,.085)*awake+vec3(.9,.5,.24)*surge(P));',{},/*glsl*/`
      float open=clamp((woken*52.-4.-distance(A,vec3(0.,28.6,0.))-uv.x)/4.6,0.,1.);
      open=open*open*(3.-2.*open);
      open*=(1.+.55*sin(3.14159*open))*smoothstep(.5,1.7,distance(A,cameraPosition));
      P=A+(P-A)*open+uv.y*vec3(sin(t*.9+A.x*.6+A.z*.4),0.,cos(t*.8+A.z*.7-A.x*.2))*wind;`)
   paint.vertexShader='uniform float woken;\n'+paint.vertexShader
   const m=b.mesh(paint,'Awakening')
   m.userData.noShade=m.userData.noClip=true
   m.visible=false
   return m
}
