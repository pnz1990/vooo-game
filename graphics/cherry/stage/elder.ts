import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {pieces} from '../../src/art/pieces'
import {fracture} from '../../src/art/rock'
import {ring,sweep,type Turn} from '../../src/art/sweep'
import {STILL,type Shades} from '../../src/render/shadow'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {Bloom,blossoms,openness,type Puff} from '../../src/render/blossom'
import {axisAt,bole,boleAt,buttress} from './bole'
import {branches,free,knot,swallowed} from './canopy'
import {girth,limbs,puffs,spine,wellAt,inWell} from './crown'
import {aloft,bark as barkAt,core,cut,gaps,gapSpot,gullet,reachOf,stair,through,turn,wayOf} from './heartwood'
import {cap,heart} from './isles'

// Bark the way it is painted: folds with violet in them and gold on their
// backs, long strokes that follow the grain, plates that have split, and moss
// wherever rain runs. uv holds metres round the wood and along it, the mask
// the shade in a fold, how much of a crest it is, and its age.
const skin=/*glsl*/`
   vec2 g=vec2(patchUV.x,patchUV.y*.08);
   vec4 wide=texture(randomField,g*vec2(.055,.21)+A.z*.41);
   vec4 line=texture(randomField,g*vec2(.30,.40)+wide.gb*.05);
   vec3 stroke=brush(vec2(patchUV.x*.13,patchUV.y*.021)+.07*wide.gb+A.z)*detail;
   vec3 dab=brush(vec2(patchUV.x*.33,patchUV.y*.075)+.05*line.gb)*detail;
   float gap=distance(cameraPosition,P),close_=1.-smoothstep(9.,42.,gap);
   float tone=sat(.45+.8*(wide.r-.5)+.5*(line.r-.5)+.72*stroke.x+.3*dab.x*mix(.5,1.,close_)+.46*(A.y-.5));
   vec3 wood=mix(vec3(.315,.235,.255),vec3(.535,.40,.335),smoothstep(.04,.55,tone));
   wood=mix(wood,vec3(.755,.595,.45),smoothstep(.5,.97,tone));
   wood=mix(wood,vec3(.60,.40,.385),.32*smoothstep(.55,.8,wide.b+.35*stroke.z));
   wood=mix(wood,vec3(.62,.60,.555),.30*smoothstep(.6,.82,line.b*.6+.4*wide.g+.3*dab.z)*close_);
   // Lichens, sage and ochre, older than anybody.
   vec4 spots=texture(randomField,vec2(patchUV.x*.062,patchUV.y*.057)+.03*dab.rg);
   float lichen=smoothstep(.63,.68,spots.r*.72+line.b*.18+.10*dab.y+.04)*close_*.62;
   wood=mix(wood,mix(vec3(.60,.625,.51),vec3(.76,.66,.44),smoothstep(.45,.6,spots.b))*(.72+.42*tone),lichen);
   // Plates that have come apart, as wide as a hand.
   vec4 plate=texture(plates,vec2(patchUV.x*.44,patchUV.y*.078)+.04*dab.rg+.02*wide.gb);
   float split=(1.-smoothstep(.01,.10,plate.r))*close_*smoothstep(.40,.62,wide.r*.5+line.g*.5);
   wood*=1.-.40*split;
   wood+=vec3(.06,.042,.026)*smoothstep(.11,.2,plate.r)*(1.-smoothstep(.2,.34,plate.r))*close_;
   float lee=smoothstep(.60,.80,wide.g+.32*dab.y+.42*n.y+.16*(1.-A.y)-.010*max(0.,P.y-47.));
   wood=mix(wood,mix(vec3(.315,.345,.205),vec3(.60,.585,.31),tone),.74*lee);
   base=dye(wood*C)*mix(1.,.90+.2*stroke.y+.12*dab.z,detail);
   n=normalize(mix(n,emboss(n,P,(.050*mix(1.,smoothstep(.0,.13,plate.r),smoothstep(.36,.60,wide.r*.5+line.g*.5))+.035*line.r)*near(P,10.,34.)*detail),1.-.7*lee));
   n=normalize(n+(vec3(line.g,wide.g,line.r)-.5)*.34*detail+vec3(plate.b-.5,0.,plate.a-.5)*.2*close_*detail);
   ao=A.x*(1.-.25*split);
   rim=.24;rough=.92;
`
export function hide(u:Fields){
   u.plates??={value:fracture()}
   const m=material(u,skin)
   m.fragmentShader='uniform sampler2D plates;\n'+m.fragmentShader
   return m
}

function twig(b:Draft,from:V,to:V,thick:number,tint:T.Color,r:ReturnType<typeof rng>,sides=7){
   const mid=from.clone().lerp(to,.52),k=b.count
   mid.y-=from.distanceTo(to)*r(.03,.12);mid.x+=r(-1,1)*thick*2;mid.z+=r(-1,1)*thick*2
   sweep(b,[ring(from,thick),ring(mid,thick*.62),ring(to,thick*.2)],tint,{sides,divisions:9,ribs:(a,v)=>1+.12*Math.sin(3*a+v*7),offset:r(0,3)})
   for(let i=k;i<b.count;i++){b.uv[2*i]*=thick*TAU;b.mask[3*i+1]=.5}
}
// A groove is 0, the back of a fold 1. The big ones wind up round the bole
// from left to right, and the smaller ones follow.
const fold=(f:number)=>{const q=2*(f-Math.floor(f))-1;return Math.sqrt(Math.max(0,1-q*q))}
export function folds(a:number,y:number):[number,number,number]{
   const w=(a+.043*(y-43)+.09*Math.sin(y*.09+2*a)+.05*Math.sin(y*.17-3*a))/TAU
   return [fold(w*9+.22*Math.sin(3*a+y*.05)),fold(w*23+.35*Math.sin(5*a-y*.09)),fold(w*61+.3*Math.sin(7*a+y*.13))]
}
const calm=(deg:number,y:number)=>{let k=1;for(const o of gaps)if(Math.abs(y-o.y)<o.tall*2.8&&Math.abs(turn(o.deg,deg))<30)k=Math.min(k,smooth(1.1,2.1,through(o,deg,y)));return k}
// How deep the bark is cut there, and how far out it reaches.
const relief=(a:number,y:number):[number,number,number,number,number]=>{
   const [big,mid,small]=folds(a,y),k=calm(a*180/Math.PI+90,y),deep=mix(.34,.60,smooth(48,56,y))*mix(1,.6,smooth(80,92,y))
   return [k*(.13-deep*(1-big)-.15*(1-mid)-.045*(1-small)),big,mid,small,k]
}
export const hideAt=(deg:number,y:number)=>{const a=(deg-90)*Math.PI/180;return boleAt(a,y)+relief(a,y)[0]}
// A root or a bough with folds of its own.
function limb(b:Draft,line:Turn[],tint:T.Color,most:number,rows:number,seed:number,wide:number,deep=1,from=3){
   const k=b.count,at=(a:number,v:number):[number,number]=>[fold(a/TAU*5+v*1.7+seed),fold(a/TAU*13-v*2.6+seed*2)]
   const {base,sides,divisions}=sweep(b,line,tint,{sides:most,divisions:rows,from,ribs:(a,v)=>{const [p,q]=at(a,v);return 1.03-deep*(.15*(1-p)+.05*(1-q))}})
   for(let i=k;i<b.count;i++){
      const v=clamp(Math.floor((i-base)/(sides+1))/divisions),u=((i-k)%(sides+1))/sides,[p,q]=at(u*TAU,v)
      b.uv[2*i]=u*TAU*wide;b.mask[3*i]=mix(.42,1,smooth(0,.6,p))*mix(.8,1,q);b.mask[3*i+1]=p*(.65+.35*q);b.mask[3*i+2]=.17*seed
   }
}
const porchway=gaps.find(o=>o.id==='rootDoor')!
// Bole, buttresses and boughs, without a twig. Shoulders meet this too, only
// smoother: they get the tree without its folds. fine says how closely it is
// woven, for those who only see it from afar.
export function trunk(r:ReturnType<typeof rng>,limbed=true,fine=1){
   const bark=new Draft(),tint=new T.Color(1,1,1),p=new V(),joints:{at:V;r:number}[]=[]
   const less=(n:number)=>Math.max(5,Math.round(n*fine)),near=fine<1?28:3
   const seg=limbed?less(324):150,rows=limbed?less(132):96,top=94
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const f=j/rows,y=mix(bole.foot-1.5,top,f**1.12),a=(i%seg)*TAU/seg,[cx,cn]=axisAt(y)
      let q=boleAt(a,y),shade=1,crest=.5
      if(limbed){
         const [cutIn,big,mid,,k]=relief(a,y)
         q+=cutIn
         const rib=q-(boleAt(a-.09,y)+boleAt(a+.09,y))/2
         shade=mix(1,mix(.30,1,smooth(0,.62,big))*mix(.76,1,mid),k)*clamp(.9+.3*rib)*mix(.72,1,smooth(43,54,y));crest=big*(.6+.4*mid)
      }
      p.set(cx+Math.cos(a)*q,y,-(cn+Math.sin(a)*q))
      bark.point(p,tint,(i/seg*TAU+.043*(y-43))*9,y,shade,crest,.3)
   }
   // Where there is a way through the bark, there is no bark.
   for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){
      const k=j*(seg+1)+i,y=mix(bole.foot-1.5,top,((j+.5)/rows)**1.12)
      if(!cut((i+.5)*360/seg+90,y,.08))bark.quad(k,k+1,k+seg+2,k+seg+1,true)
   }
   const shell=bark.faces.length
   for(const [a,reach,w] of buttress){
      const c=Math.cos(a),s=Math.sin(a),side=r(-.4,.4),line:Turn[]=[]
      const spots:[number,number,number][]=[[7.6,54.5,1],[11,50.6,1.04],[14.2,47.9,.86],[18,46.5,.66],[22.4,45.5,.48],[27,44,.36]]
      for(const [d,y,k] of spots){
         const f=(d-7.6)/19,q=d*mix(1,reach,f),bend=side*f*f*7+1.1*Math.sin(f*5+a*3)*f
         const x=c*q-s*bend,n=s*q+c*bend,ground=cap(heart,x,n)
         line.push(ring(new V(x,Number.isFinite(ground)&&d>13?Math.max(ground+w*k*.36-(d>25?1.4:0),0):y,-n),w*k,w*k*.82))
      }
      if(limbed){r(0,4);limb(bark,line,tint,less(30),less(64),Math.abs(a),w*.8,1,near)}
      else sweep(bark,line,tint,{sides:16,divisions:40,cavity:.7,offset:r(0,4),bend:1,ribs:(b,v)=>1+.1*Math.sin(3*b+v*6+a)+.06*Math.sin(7*b-v*9)})
      // Side roots that let go of the big one and slip under the grass.
      for(let i=0;i<3;i++){
         const from=line[2+(i%2)].point.clone(),b=a+r(.35,.8)*(i%2?1:-1),l=r(5,10)
         const to=from.clone().add(new V(Math.cos(b)*l,0,-Math.sin(b)*l)),g=cap(heart,to.x,-to.z)
         to.y=(Number.isFinite(g)?g:43)-.5
         const mid=from.clone().lerp(to,.5);mid.y=Math.max(mid.y,cap(heart,mid.x,-mid.z)+.1)
         const way=[ring(from,w*.32),ring(mid,w*.24),ring(to,w*.1)]
         if(limbed)limb(bark,way,tint,less(14),less(22),i+a,w*.22,.8,near)
         else sweep(bark,way,tint,{sides:9,divisions:12,bend:1,ribs:(q,v)=>1+.1*Math.sin(3*q+v*5)})
      }
   }
   if(limbed)limbs.forEach((l,i)=>{
      const nodes=l.map(([x,y,n,q])=>ring(new V(x,y,-n),q))
      r(0,4)
      limb(bark,nodes,tint,less(30),less(78),i*.7+.2,l[1][3]*.8,1,near)
      const curve=new T.CatmullRomCurve3(nodes.map(o=>o.point),false,'centripetal')
      for(let k=3;k<=10;k++)joints.push({at:curve.getPoint(k/10),r:girth(l,k/10)})
   })
   if(limbed)for(const {l,big,i} of branches){
      const line=l.map(([x,y,n,q])=>ring(new V(x,y,-n),q))
      limb(bark,line,tint,less(big?14:8),less(big?26:13),i*.37,Math.max(.2,l[1][3]),1,near)
      const curve=spine(l)
      for(const t of [.55,.8,.97])joints.push({at:curve.getPoint(t),r:girth(l,t)})
   }
   // Roots and boughs begin deep in the wood. The tree is hollow, so what
   // would stick out in there is left away.
   const lost=(i:number)=>{const x=bark.p[3*i],y=bark.p[3*i+1],n=-bark.p[3*i+2],r=reachOf(x,n,Math.min(y,93.8));return r<(y>93.8?gullet(y):barkAt(wayOf(x,n,y),y)-(limbed?1.05:.22))}
   const bare=(i:number)=>{
      const x=bark.p[3*i],y=bark.p[3*i+1],n=-bark.p[3*i+2],r=reachOf(x,n,Math.min(y,93.8))
      if(r<(y>86?gullet(y):core(wayOf(x,n,y),y)+.12))return true
      // Nor does a bough go through the room in the knot.
      if(y>knot.floor-.5&&y<knot.floor+4.4&&x>20&&swallowed(x,n))return true
      // No root lies across the threshold.
      const {out,side}=gapSpot(porchway,x,n)
      return y>stair.top-.1&&y<stair.top+3&&out>9&&out<stair.from+1&&Math.abs(side)<porchway.half+.12
   }
   const kept=bark.faces.slice(0,shell)
   // Six faces meet in a corner, and it is measured once.
   const once=(ask:(i:number)=>boolean)=>{const known=new Int8Array(bark.count);return (i:number)=>(known[i]||(known[i]=ask(i)?1:-1))>0},out=once(lost),open=once(bare),f=bark.faces
   for(let i=shell;i<f.length;i+=3){const a=f[i],b=f[i+1],c=f[i+2];if(!(out(a)&&out(b)&&out(c))&&!open(a)&&!open(b)&&!open(c))kept.push(a,b,c)}
   bark.faces=kept
   return {bark,joints,tint}
}
export function elder(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(91),{bark,joints,tint}=trunk(r)
   root.name='The great tree'
   const twigs=new Draft(),cloud=puffs(),flowers=[0,1,2,3].map(()=>new Bloom(r)),mass=new Draft()
   // Nor does anything grow in the rooms the wind has kept open. Their walls
   // are drawn by themselves.
   for(const f of flowers){
      f.skip=p=>inWell(p,.4)||p.y>78&&p.y<142&&free(p.x,-p.z,p.y)<1.2
      f.push=p=>{if(!inWell(p,0))return;const dx=p.x-aloft.x,dz=p.z+aloft.n,d=Math.max(.01,Math.hypot(dx,dz)),w=wellAt(p.y)*(1+.05*Math.sin(5*Math.atan2(dz,dx)+p.y*.6));p.x=aloft.x+dx/d*w;p.z=-aloft.n+dz/d*w}
   }
   // The mass inside a heap keeps out of the rooms: it is as large as they let
   // it be, and always whole.
   const probe=new V(),snug=(at:V,r:number,h:number,share:number)=>{
      if(at.y+h<80||free(at.x,-at.z,at.y)>Math.max(r,h)*share+1.2&&!inWell(at,r+1))return share
      for(let q=share;q>.33;q-=.09){
         let ok=true
         for(let j=0;j<5&&ok;j++)for(let i=0;i<9;i++){
            const e=(j/4-.5)*Math.PI*.94,a=i/9*TAU,c=Math.cos(e)
            probe.set(at.x+Math.cos(a)*c*r*q*1.16,at.y+Math.sin(e)*h*q*1.16,at.z+Math.sin(a)*c*r*q*1.16)
            if(free(probe.x,-probe.z,probe.y)<1.5||inWell(probe,-.1)){ok=false;break}
         }
         if(ok)return q
      }
      return 0
   }
   for(const o of cloud){
      const under=o.at.clone().setY(o.at.y-o.h*.3)
      let best=joints[0],d=Infinity
      for(const j of joints){const e=j.at.distanceToSquared(under)+(j.at.y>under.y?90:0);if(e<d){d=e;best=j}}
      const room=(q:V)=>inWell(q,1)||free(q.x,-q.z,q.y)<.6,thick=Math.min(best.r*.94,clamp(Math.sqrt(d)*.034,.24,.72)),mid=best.at.clone().lerp(under,.5),kept=!room(under)
      if(d>4&&kept&&!room(mid)&&!room(mid.clone().lerp(under,.5))&&!room(mid.lerp(best.at,.5)))twig(twigs,best.at,under,thick,tint,r)
      for(let i=0;i<3;i++){
         const a=r(0,TAU),end=under.clone().add(new V(Math.cos(a)*o.r*.72,r(.1,.5)*o.h,Math.sin(a)*o.r*.72))
         if(kept&&!room(end)&&!room(end.clone().lerp(under,.5)))twig(twigs,under,end,Math.min(.26,thick*.6),tint,r,5)
      }
      // Every great form is a heap of smaller ones: many on its back, a few
      // under it. Quarters of the crown are drawn apart, so that a lens
      // inside the tree only pays for what it looks at.
      const part=flowers[(o.at.x>0?1:0)+(o.at.z>0?2:0)],open=(p:V)=>.17+1.12*openness(p,cloud,17)+.46*Math.exp(-Math.max(0,Math.hypot(p.x-aloft.x,p.z+aloft.n)-wellAt(p.y))/7)*smooth(134,122,p.y)
      const many=Math.round(5+o.r*.5)
      for(let i=0;i<many;i++){
         const y=i?1-1.5*(i+r(-.2,.2))/many:1,a=i*2.39996+o.r,k=Math.sqrt(Math.max(0,1-y*y)),s=o.r*(y>.4?r(.4,.56):r(.3,.46))
         const at=o.at.clone().add(new V(Math.cos(a)*k*o.r*.66,y*o.h*.58,Math.sin(a)*k*o.r*.66))
         const child:Puff={at,r:s,h:s*r(.62,.82),light:o.light*(y>0?1:.9),hue:o.hue+r(-.08,.08)}
         part.core(mass,child,snug(at,s,child.h,.82),1,open,o)
         // Whoever walks in the crown sees them from below as well.
         const seen=free(at.x,-at.z,at.y)<s+6
         part.add(child,Math.round((14+s*s*1.25)*(seen?1.4:1)),1.12+s*.075,seen?-.96:y>.2?-.35:-.8,open,o)
      }
      part.core(mass,o,snug(o.at,o.r,o.h,.6),1.2,open)
      // And where one can see down to it between them, it is in flower, too.
      part.add({...o,r:o.r*.63,h:o.h*.63},Math.round(o.r*2.2),1.75,-.45,open)
   }
   // Nothing spans the well, and its wall is in full flower.
   mass.faces=mass.faces.filter((_,i,all)=>{
      const k=i-i%3,[a,b,c]=[all[k],all[k+1],all[k+2]],x=(mass.p[3*a]+mass.p[3*b]+mass.p[3*c])/3,y=(mass.p[3*a+1]+mass.p[3*b+1]+mass.p[3*c+1])/3,z=(mass.p[3*a+2]+mass.p[3*b+2]+mass.p[3*c+2])/3
      return !(y>100&&Math.hypot(x-aloft.x,z+aloft.n)<wellAt(y)*.88)
   })
   for(let j=0;j<13;j++){
      const y0=103+j*2.75,count=Math.round(wellAt(y0)*1.45)
      for(let i=0;i<count;i++){
         const a=(i+.5*(j%2)+r(-.2,.2))*TAU/count,y=y0+r(-.8,.8),s=r(1.5,2.5),q=wellAt(y)+s*.62,at=new V(aloft.x+Math.cos(a)*q,y,-aloft.n+Math.sin(a)*q),part=flowers[(at.x>0?1:0)+(at.z>0?2:0)]
         const child:Puff={at,r:s,h:s*.78,light:mix(.62,1.42,smooth(102,132,y)),hue:r(-.1,.14)}
         part.core(mass,child,.84,.7);part.add(child,15,.95,-.95)
      }
   }
   // Long strands that hang from the rim of the crown like slow rain.
   const strand=(x:number,y:number,n:number,long:number,wide:number)=>{
      const part=flowers[(x>0?1:0)+(n<0?2:0)],count=Math.round(long*2.1)
      for(let i=0;i<count;i++){
         const f=i/count,w=wide*(1-.62*f)*(.7+.5*Math.sin(f*9+x)**2)
         part.add({at:new V(x+.9*Math.sin(f*2.3+n)*f,y-f*long,-n+.7*Math.cos(f*2+x)*f),r:w*.42,h:.5,light:mix(.98,1.2,f),hue:.1},2,mix(.62,.32,f),-.9)
      }
   }
   strand(-35.5,86,-30,30,2.3);strand(-31.6,85,-34,17,1.3);strand(-19.4,93,-46,12,1.2);strand(15.6,87,-43,17,1.4);strand(21.8,97,-50,11,1.4)
   strand(27.8,80,-32,12,1.3);strand(41.6,92,-34,31,2.5);strand(45,90,-31,13,1.2);strand(51.6,92,-22,17,1.6);strand(-52,88,-12,15,1.6)
   strand(-47,86,17,16,1.6);strand(48,87,20,19,1.7);strand(12,88,50,17,1.6);strand(-20,90,48,15,1.4)
   // Whoever is far off sees a coarser tree, and cannot tell.
   const paint=blossoms(u,6),skin=hide(u),quarter=(x:number,z:number)=>(z>0?'south':'north')+(x>0?' east':' west'),wood=pieces(bark,skin,'Bole and limbs',(x,y,z)=>{const r=Math.hypot(x,z);return y<57&&r>10.5?'root '+quarter(x,z):r>13&&y>70?'bough '+quarter(x,z):'bole'}),afar=trunk(rng(91),true,.52).bark.mesh(skin,'Bole and limbs afar'),shoots=twigs.mesh(skin,'Twigs')
   const amid=new T.Box3(new V(-12,43,-12),new V(12,94,12))
   for(const m of wood){m.userData.viewBox=amid;m.userData.viewDistance=28;shades?.register(m,STILL)}
   afar.userData.viewBox=amid;afar.userData.viewFrom=28;afar.userData.viewDistance=1e6
   afar.userData.noShade=shoots.userData.noShade=true
   root.add(...wood,afar,shoots)
   for(const m of pieces(mass,paint.mass,'Crown mass',(x,_,z)=>quarter(x,z))){m.userData.noClip=true;root.add(m);shades?.register(m,STILL)}
   flowers.forEach((f,i)=>{
      const m=f.mesh(paint.spray,'Crown flowers '+i)
      m.userData.cells={width:5,margin:1.2}
      m.userData.noShade=m.userData.noClip=true
      root.add(m)
   })
   return root
}
