import * as T from 'three'
import {V,TAU,mix,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {piping} from '../../src/cast/form'
import {STILL,type Shades,moving} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {cliff} from '../../src/render/soils'
import {shy} from '../../src/render/shy'
import {cap,heart,isleOf} from './isles'
import {hanging,line,poles,posts,stoneLanterns} from './lamps'

const iron=0x3c3540,gilt=0xc98a3f,rope=0xc9a878,oak=0x8f6544,dark=0x5d4335,vermilion=0xb8503f,slate=0x4f6076
export const at=(x:number,y:number,n:number)=>new V(x,y,-n)

// A six-sided lantern of dark metal and warm paper, hung by its ring.
export function lantern(metal:Draft,paper:Draft,p:V,size:number,chain:number,turn=0){
   const s=size,q=new T.Quaternion().setFromAxisAngle(up,turn),o={segments:6,steps:1,origin:p,rotation:q}
   loft(metal,[[.3*s,.4*s,.4*s],[.345*s,.42*s,.42*s],[.37*s,.36*s,.36*s],[.5*s,.2*s,.2*s],[.6*s,.09*s,.09*s],[.64*s,0,0]],iron,o)
   loft(metal,[[-.52*s,0,0],[-.5*s,.13*s,.13*s],[-.42*s,.24*s,.24*s],[-.37*s,.29*s,.29*s],[-.34*s,.27*s,.27*s]],iron,o)
   loft(paper,[[-.35*s,.235*s,.235*s],[-.1*s,.275*s,.275*s],[.14*s,.29*s,.29*s],[.31*s,.285*s,.285*s]],0xffc262,{...o,steps:2,pigment:(c,_a,y)=>c.multiplyScalar(1.25-Math.abs(y/s+.04)*1.1)})
   for(let i=0;i<6;i++){
      const a=i*TAU/6-Math.PI+turn,e=(y:number,w:number)=>new V(Math.sin(a)*w*s,y*s,Math.cos(a)*w*s).add(p)
      piping(metal,[e(-.36,.262),e(-.1,.292),e(.14,.308),e(.32,.302)],.022*s,iron,4,1)
   }
   for(const [y,w] of [[-.13,.296],[.12,.311]]){
      piping(metal,Array.from({length:7},(_,i)=>new V(Math.sin(i*TAU/6+turn)*w*s,y*s,Math.cos(i*TAU/6+turn)*w*s).add(p)),.012*s,iron,4,1)
   }
   piping(metal,Array.from({length:9},(_,i)=>new V(Math.sin(i*TAU/8)*.075*s,(.7+.075*Math.cos(i*TAU/8))*s,0).applyQuaternion(q).add(p)),.018*s,gilt,4,1)
   if(chain>0)piping(metal,[new V(0,.77*s,0).add(p),new V(0,.77*s+chain,0).add(p)],.017*s+.004,iron,4,1)
   // A tassel, because someone cared.
   piping(metal,[new V(0,-.52*s,0).add(p),new V(0,-.66*s,0).add(p)],.014*s,gilt,4,1)
   loft(metal,[[-.92*s,.05*s,.05*s],[-.72*s,.042*s,.042*s],[-.66*s,.02*s,.02*s]],vermilion,{segments:6,steps:1,origin:p})
}
export function glowing(u:Fields){
   return celPaint(u,shy+'float lamp=mix(1.75,.42,day)*(.94+.06*sin(t*2.3+P.x*3.+P.z*2.));add=C*vec3(1.,.72,.38)*lamp;rim=.12;spice=.5;')
}

function lampPost(wood:Carpenter,metal:Draft,paper:Draft,o:{x:number;n:number;y:number;turn:number}){
   const p=at(o.x,o.y,o.n),d=new V(Math.sin(o.turn),0,Math.cos(o.turn))
   wood.beam(p.clone().setY(o.y-.5),p.clone().setY(o.y+3.25),.17,.17,oak,0,.86)
   const tip=p.clone().addScaledVector(d,1.05).setY(o.y+3.12)
   wood.beam(p.clone().addScaledVector(d,-.34).setY(o.y+2.98),tip,.11,.12,oak)
   wood.beam(p.clone().addScaledVector(d,.05).setY(o.y+2.35),p.clone().addScaledVector(d,.62).setY(o.y+2.98),.075,.085,dark)
   wood.lash(p.clone().setY(o.y+2.96),.13,.022,3.4)
   lantern(metal,paper,p.clone().addScaledVector(d,.82).setY(o.y+2.32),.78,.24,o.turn)
}
// Carved granite, moss at its feet, a flame inside after dark.
export function stoneLantern(b:Draft,paper:Draft,o:{x:number;n:number;y:number;turn:number}){
   const origin=at(o.x,o.y-.12,o.n),rotation=new T.Quaternion().setFromAxisAngle(up,o.turn),r={segments:6,steps:1,origin,rotation}
   const grey=0xb7aca6,mask=(_a:number,_y:number,t:number):[number,number,number]=>[.8+.2*t,.4+o.turn,.5*(1-t)]
   loft(b,[[0,.44,.44],[.2,.44,.44],[.26,.36,.36],[.34,.2,.2],[.78,.165,.165],[.86,.2,.2],[.93,.33,.33],[1.05,.35,.35],[1.08,.3,.3]],grey,{...r,mask})
   loft(b,[[1.48,.29,.29],[1.5,.56,.56],[1.57,.55,.55],[1.7,.36,.36],[1.86,.2,.2],[1.9,.09,.09],[1.97,.12,.12],[2.07,.1,.1],[2.16,0,0]],grey,{...r,mask})
   for(let i=0;i<6;i++){
      const a=(i+.5)*TAU/6+o.turn,x=Math.sin(a)*.255,z=Math.cos(a)*.255
      sweep(b,[ring(new V(x,1.05,z).add(origin),.045),ring(new V(x,1.5,z).add(origin),.045)],new T.Color(grey),{sides:4})
   }
   loft(paper,[[1.08,.2,.2],[1.28,.23,.23],[1.49,.2,.2]],0xffc262,r)
}
export function lanterns(u:Fields,shades?:Shades){
   const root=new T.Group(),wood=new Carpenter(714),metal=new Draft(),paper=new Draft(),stone=new Draft()
   root.name='Lanterns'
   for(const o of hanging)lantern(metal,paper,at(o.x,o.y,o.n),o.size,o.chain,o.turn)
   for(const o of posts)lampPost(wood,metal,paper,o)
   for(const o of stoneLanterns)stoneLantern(stone,paper,o)
   for(const [x,n,y] of [line.a,line.b]){
      const g=cap(isleOf.get('east1')!,x,n)
      wood.beam(at(x,(Number.isFinite(g)?g:60.7)-.5,n),at(x+.06,y+.35,n),.13,.13,oak,0,.8)
   }
   piping(metal,Array.from({length:13},(_,i)=>{const f=i/12;return at(mix(line.a[0],line.b[0],f),mix(line.a[2],line.b[2],f)-3.6*f*(1-f),mix(line.a[1],line.b[1],f))}),.022,rope,5,1)
   root.add(wood.mesh(joinery(u),'Lamp posts'),metal.mesh(celPaint(u,shy+'rim=.16;'),'Lantern metal'),paper.mesh(glowing(u),'Lantern paper'),stone.mesh(cliff(u,{cracked:.35}),'Stone lanterns'))
   for(const m of root.children)if(m.name==='Lantern metal'||m.name==='Lantern paper')m.userData.noClip=true
   shades?.register(root,STILL)
   return root
}

// Hip roof with corners that turn up, laid with blue-grey tiles.
export function roof(b:Draft,ridge:Draft,p:V,w:number,d:number,rise:number,turn:number){
   const q=new T.Quaternion().setFromAxisAngle(up,turn),n=9,rows=6,c=new T.Color(),v=new V()
   for(let side=0;side<4;side++){
      const long=side%2?d:w,wide=side%2?w:d,k=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=n*2;i++){
         const f=j/rows,x=i/n-1,run=(1-f*.97),swell=Math.abs(x)**2.4*(1-f)**2*.3
         const y=rise*(1-(1-f)**.72)+swell*rise*.75
         const a=side*Math.PI/2,lx=x*long*mix(1,side%2?.03:.42,f),lz=wide*run
         v.set(lx*Math.cos(a)+lz*Math.sin(a),y,lz*Math.cos(a)-lx*Math.sin(a)).applyQuaternion(q).add(p)
         c.setHex(slate).multiplyScalar((i%2?.82:1.12)*(.9+.2*f))
         b.point(v,c,x,f,.75+.25*f,0,0)
      }
      b.join(k,n*2,rows)
   }
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
   for(const [x,z] of corners){
      const line=Array.from({length:7},(_,i)=>{const f=i/6;return new V(x*w*mix(1,.42,f),rise*(1-(1-f)**.72)+(1-f)**2*.3*rise*.75+.05,z*d*(1-f*.97)).applyQuaternion(q).add(p)})
      piping(ridge,line,.09,0x6d7d92,6,2)
   }
   piping(ridge,[new V(-w*.44,rise+.09,0).applyQuaternion(q).add(p),new V(w*.44,rise+.09,0).applyQuaternion(q).add(p)],.14,0x6d7d92,7,2)
}
function pavilion(wood:Carpenter,tiles:Draft,trim:Draft,stone:Draft,x:number,n:number,turn:number,size:number){
   const y=cap(heart,x,n),q=new T.Quaternion().setFromAxisAngle(up,turn),g=(a:number,h:number,b:number)=>new V(a*size,h*size,b*size).applyQuaternion(q).add(at(x,y,n))
   loft(stone,[[-.8,1.95,1.6],[.2,1.95,1.6],[.27,1.88,1.53],[.28,0,0]],0xb9aea6,{segments:4,steps:1,origin:at(x,y,n),rotation:q.clone().multiply(new T.Quaternion().setFromAxisAngle(up,Math.PI/4)),
      deform:p=>{p.x*=size*1.3;p.z*=size*1.3;p.y*=size},mask:(_a,_y,t)=>[.7+.3*t,.3,.3]})
   for(const a of [-1.35,0,1.35])for(const b of [-1,1])wood.beam(g(a,.2,b*1.02),g(a,2.7,b*1.02),.17*size,.17*size,vermilion,0,1)
   for(const b of [-1,1]){
      wood.beam(g(-1.75,2.62,b*1.02),g(1.75,2.62,b*1.02),.17*size,.15*size,vermilion,0,1)
      wood.beam(g(-1.6,2.2,b*1.02),g(1.6,2.2,b*1.02),.1*size,.09*size,0x8f3f36,0,1)
      wood.beam(g(-1.35,.92,b*1.02),g(1.35,.92,b*1.02),.08*size,.08*size,0x8f3f36,0,1)
   }
   for(const a of [-1.35,1.35])wood.beam(g(a,2.72,-1.4),g(a,2.72,1.4),.15*size,.15*size,vermilion,0,1)
   roof(tiles,trim,g(0,2.78,0),2.35*size,1.95*size,1.5*size,turn)
   loft(wood,[[0,0,0],[0,2.28,1.88],[.1,2.3,1.9],[.1,0,0]],0x6d4636,{segments:4,steps:1,origin:g(0,2.7,0),rotation:q.clone().multiply(new T.Quaternion().setFromAxisAngle(up,Math.PI/4)),deform:p=>{p.x*=size*1.2;p.z*=size*1.2}})
}
export function halls(u:Fields,shades?:Shades){
   const root=new T.Group(),wood=new Carpenter(2210),tiles=new Draft(),trim=new Draft(),stone=new Draft()
   root.name='Pavilions'
   pavilion(wood,tiles,trim,stone,-18.6,16.4,.5,1.5);pavilion(wood,tiles,trim,stone,18.4,15.6,-.42,1.5)
   root.add(wood.mesh(joinery(u),'Pavilion timber'),tiles.mesh(celPaint(u,'vec3 stroke=brush(P.xz*.3+P.y*.2);base*=.86+.5*stroke.r;rim=.2;'),'Blue tiles'),
      trim.mesh(celPaint(u,'rim=.2;'),'Ridge tiles'),stone.mesh(cliff(u,{cracked:.35}),'Pavilion plinths'))
   shades?.register(root,STILL)
   return root
}

// The windmill turns, so its sails are a node of their own.
export const millAt={x:62.4,n:-74.4}
export function windmill(u:Fields,shades?:Shades){
   const root=new T.Group(),wood=new Carpenter(55),metal=new Draft(),sails=new Carpenter(56),hub=new Draft()
   const y=cap(isleOf.get('mill')!,millAt.x,millAt.n),top=y+7.1
   root.name='Windmill'
   for(let i=0;i<4;i++){
      const a=(i+.5)*TAU/4,c=Math.cos(a),s=Math.sin(a)
      wood.beam(at(millAt.x+c*1.25,y-.4,millAt.n+s*1.25),at(millAt.x+c*.2,top-.3,millAt.n+s*.2),.17,.17,oak,0,.8)
      for(const f of [.24,.52,.76]){
         const b=(i+1.5)*TAU/4,w=mix(1.25,.2,f),h=mix(y,top,f)
         wood.beam(at(millAt.x+c*w,h,millAt.n+s*w),at(millAt.x+Math.cos(b)*w,h+(f<.6?.55:.2),millAt.n+Math.sin(b)*w),.075,.08,dark)
      }
   }
   wood.beam(at(millAt.x,top-.6,millAt.n),at(millAt.x,top+.24,millAt.n),.3,.3,dark)
   const front=new T.Group()
   front.position.copy(at(millAt.x-.18,top,millAt.n-.42));front.rotation.y=-.3
   for(let i=0;i<8;i++){
      const a=i*TAU/8,c=Math.cos(a),s=Math.sin(a),e=(l:number,w:number,z=0)=>new V(c*l-s*w,s*l+c*w,z)
      sails.beam(e(.1,0),e(2.75,0),.07,.075,dark)
      sails.beam(e(1.2,0,.03),e(2.72,0,.05),.03,.62,i%2?0xa9835c:0x9a7450,Math.PI/2,1.25)
   }
   loft(hub,[[-.12,.3,.3],[.1,.32,.32],[.2,.2,.2],[.26,0,0]],vermilion,{segments:12,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)})
   front.add(sails.mesh(joinery(u),'Sails'),hub.mesh(celPaint(u),'Hub'))
   piping(metal,[at(millAt.x-.18,top,millAt.n-.4),at(millAt.x+.1,top,millAt.n+.7)],.1,iron,7,1)
   root.add(wood.mesh(joinery(u),'Mill frame'),metal.mesh(celPaint(u),'Axle'),front)
   front.traverse(o=>{o.userData.noClip=true})
   root.userData.turn=moving(front)
   shades?.register(root,STILL)
   return root
}

// Cloth that the wind reaches. mask.y is how far a point is from its rope.
export function cloth(u:Fields,sewn=''){
   return celPaint(u,shy+'vec3 stroke=brush(P.xy*.4+P.z*.3);base*=.9+.35*stroke.r;'+sewn+'wrap=.3;add=base*.12*day;rim=.2;',{},`
      float fly=A.y,ph=t*(2.1+wind*3.)+P.x*1.7+P.y*1.3+A.z*7.;
      P+=vec3(sin(ph)*.35,.12*sin(ph*1.3),cos(ph*.83)*.5)*fly*(.35+wind*1.2);`)
}
// Folded over and sewn all round: a darker border with a seam. patchUV runs from edge to edge, and to 1 at the point of a small
// flag. On a pennant it starts at 2.
const hem=`
   float rim_=patchUV.y>1.5?.31*(1.-abs(patchUV.x)):.24*(1.-patchUV.y-abs(patchUV.x)),w_=fwidth(rim_)+.003,sewn_=1.-smoothstep(.034-w_,.034+w_,rim_);
   base*=1.-.26*sewn_-.30*smoothstep(.008+w_,.0,abs(rim_-.036));
`
export function flags(u:Fields,shades?:Shades){
   const root=new T.Group(),wood=new Carpenter(818),b=new Draft(),string=new Draft(),mill=isleOf.get('mill')!
   root.name='Bunting'
   const inks=[0xd65f4c,0xf0c56a,0x6fa3a8,0xe98b95,0xf6ead2,0x7d86b8]
   const pole=(x:number,n:number,tall:number,s=mill)=>{const y=cap(s,x,n);wood.beam(at(x,y-.5,n),at(x+.05,y+tall,n),.12,.12,oak,0,.78);wood.lash(at(x+.04,y+tall-.42,n),.085,.016,4);oval(string,at(x+.05,y+tall+.05,n),.115,.125,.115,gilt,{segments:16,steps:10});return at(x+.05,y+tall-.3,n)}
   const hang=(a:V,c:V,sag:number,count:number)=>{
      const pt=(f:number)=>a.clone().lerp(c,f).add(new V(0,-sag*4*f*(1-f),0))
      piping(string,Array.from({length:17},(_,i)=>pt(i/16)),.018,rope,4,1)
      for(let i=0;i<count;i++){
         // A scrap of cloth between two knots: it bellies out, and never hangs quite straight.
         const p=pt((i+.35)/count),q=pt((i+1)/count),k=b.count,ink=new T.Color(inks[i%inks.length]),out=new V(p.z-q.z,0,q.x-p.x).normalize(),lean=.05*Math.sin(i*2.4)
         for(let j=0;j<=4;j++)for(const s of [-1,0,1]){
            const v=j/4,x=s*(1-.98*v),m=p.clone().lerp(q,.5+.5*x);m.y-=.52*v+.02*(1-x*x)*(1-v)
            m.addScaledVector(out,(1-x*x)*(.055*Math.sin(v*2.6)+.02)+lean*v);b.point(m,ink,x,v,1,.5*v,i*.13)
         }
         b.join(k,2,4)
      }
   }
   // Long pennants, red as the ones in the painting. The wind lays them in folds, and they end like a swallow's tail.
   const pennant=(p:V,dir:V,long:number,wide:number)=>{
      const k=b.count,rows=24,cols=6,c=new T.Color(),side=new V(-dir.z,0,dir.x)
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const s=i/cols,g=j/rows,f=g*(1-.19*(1-Math.abs(2*s-1))*smooth(.45,1,g)),fold=Math.sin(f*9.2+s*1.7+p.x),small=Math.sin(f*19+s*3.1)
         const v=p.clone().addScaledVector(dir,f*long).addScaledVector(side,(.105*fold+.032*small)*Math.min(1,f*3.4)*wide/.62)
         v.y+=-s*wide*(1-.30*f)-.32*f*f*long+.06*Math.sin(f*8)
         b.point(v,c.setHex(0xc9543f).multiplyScalar(1.08-.2*f),s*2-1,f+2,1,f*.8,p.x)
      }
      b.join(k,cols,rows)
   }
   const [a,c,e]=poles.map(o=>pole(o.x,o.n,o.tall))
   hang(a,c,.6,7);hang(c,at(millAt.x-.6,c.y+.7,millAt.n+.4),.9,12);hang(at(millAt.x+.6,c.y+.5,millAt.n+.4),e,.5,6)
   pennant(a.clone().add(new V(0,.25,0)),new V(-.95,0,.2).normalize(),2.5,.62);pennant(e.clone().add(new V(0,.3,0)),new V(-.9,0,.35).normalize(),2.7,.66)
   const w=pole(-92.4,-18.8,4.2,isleOf.get('west2')!);pennant(w.clone().add(new V(0,.2,0)),new V(-.9,0,.3).normalize(),2.6,.6)
   root.add(wood.mesh(joinery(u),'Flag poles'),string.mesh(celPaint(u),'Bunting line'),b.mesh(cloth(u,hem),'Bunting'))
   root.children[1].userData.noClip=root.children[2].userData.noClip=true
   shades?.register(root,STILL)
   return root
}
