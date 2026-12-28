import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {barleyOf,flavours,flossOf,heap,stick} from '../../src/environment/floss'
import type {Site} from '../../src/gameplay/site'
import {V,TAU,mix,noise,rng,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {material} from '../../src/render/surface'
import type {Place,Roamer} from '../game/places'
import type {Flora} from './flora'
import {ground,meadow,nod} from './land'

// Nod: five houses that wear their nightcaps, all windows lit, and between them a bed that everybody has tried. The walls
// stand in pleated paper, as cakes do, and the caps are knitted.
export const houses=[
   {x:55.8,n:12.4,r:1.0,wall:0xe2bfae,cap:0xc26a92,paper:0x9d86c4,lean:1},
   {x:63.8,n:13.2,r:1.1,wall:0xd9b6c6,cap:0x7a8fc8,paper:0xd98aa2,lean:-1},
   {x:69.0,n:7.0,r:.92,wall:0xb9d2c4,cap:0xd39a55,paper:0xb06f9d,lean:1},
   {x:69.4,n:-4.6,r:.98,wall:0xdcc3a0,cap:0x8a6fb8,paper:0x7fb7a6,lean:-1},
   {x:56.4,n:-3.6,r:.94,wall:0xcfb6dc,cap:0x5fa394,paper:0xd58f6d,lean:1}
] as const
export const bed={x:61.6,n:5.6,yaw:.5,wide:1.55,long:2.25,high:.86}
export const fold={x:66.4,n:31.2,r:3.5,gate:-2.36,half:.34}
/** Which way out of the middle of the fold its gate lies, on the plan. */
export const gate={x:fold.x+Math.sin(fold.gate)*fold.r,n:fold.n+Math.cos(fold.gate)*fold.r}
export const stool={x:gate.x+1.7,n:gate.n-2.0,y:.46}
const gold=0xc9953c
export interface Village{lit:{value:number}}
export function village(u:Fields,site:Site<Place,Roamer>,flora:Flora):Village{
   const lit={value:1},many:Record<string,T.BufferGeometry[]>={walls:[],knit:[],panes:[],floss:[],cane:[],flags:[]},m=new T.Matrix4(),put=(id:string,d:Draft,at:T.Matrix4)=>{if(d.count){const g=d.geometry();g.applyMatrix4(at);many[id].push(g)}}
   houses.forEach((h,i)=>{
      const w=rng(700+i*37),wall=new Draft(),knit=new Draft(),pane=new Draft(),pom=new Draft(),p=new V(),c=new T.Color(),paper=new T.Color(h.paper),lime=new T.Color(h.wall),cream=new T.Color(0xead8c8)
      // Pleated paper up to the hip, but not before the door, and above it a wall that bulges a little.
      const first=wall.count,round=132,rows:[number,number,number][]=[[-.35,1.62,1],[.0,1.70,1],[.35,1.80,1],[.7,1.91,1],[.98,2.0,1],[1.02,1.93,.3],[1.05,1.84,0],[1.5,1.90,0],[2.0,1.86,0],[2.5,1.70,0],[2.8,1.45,0]]
      rows.forEach(([y,r,f],j)=>{for(let k=0;k<=round;k++){const a=k%round/round*TAU,q0=r*(1+f*.030*Math.cos(a*22)+(1-f)*.014*(noise(Math.cos(a)*2+i*5,Math.sin(a)*2+y)-.5)),q=mix(q0,Math.min(q0,1.80),smooth(.36,.27,Math.min(a,TAU-a)));c.copy(f>.5?paper:lime).lerp(cream,f>.5?.35*(.5+.5*Math.cos(a*22)):.35*smooth(1.0,2.4,y));wall.point(p.set(Math.sin(a)*q,y,Math.cos(a)*q),c,k/round,y,f>.5?mix(.62,1,smooth(-.1,.5,y)):mix(.80,1,smooth(1.0,1.4,y))*mix(1,.72,smooth(2.2,2.7,y)),f,0)}void j});wall.join(first,round,rows.length-1)
      // Round door, with a frame, a step and a knob.
      const at=(a:number,y:number,r:number)=>new V(Math.sin(a)*r,y,Math.cos(a)*r),wood=new T.Color(0x8a5560),door=new T.Color(h.cap).lerp(new T.Color(0x5a3a50),.35)
      {const a0=0,arch:V[]=[];for(let k=0;k<=18;k++){const f=k/18,b=mix(-.22*Math.PI,1.22*Math.PI,f),x=-Math.cos(b)*.58,y=.98+Math.sin(b)*.60+(b<0||b>Math.PI?Math.min(0,Math.sin(b)*.9):0);arch.push(at(a0+x/1.95,Math.max(.02,y),2.0))}
       sweep(wall,arch.map(q=>ring(q,.085,.10)),wood,{sides:12,divisions:40})
       oval(wall,at(a0,.82,1.90),.56,.80,.11,door,{segments:32,steps:18,pigment:(k,_a,y)=>k.multiplyScalar(.86+.2*Math.max(0,Math.sin(y*9)))})
       oval(wall,at(a0+.17,.80,2.05),.050,.050,.050,gold,{segments:14,steps:10})
       oval(wall,at(a0,.03,2.28),.62,.10,.36,0xb99a92,{segments:28,steps:10})}
      // Round windows. Somebody walks up and down behind every one of them.
      for(const [a,y,r] of [[-.72,1.72,.33],[.76,1.76,.30],[Math.PI-.5,1.7,.33],[Math.PI+.75,1.75,.28]] as const){
         const o=at(a,y,1.93),x=new V(Math.cos(a),0,-Math.sin(a)),on=(b:number,s:number)=>o.clone().addScaledVector(x,Math.sin(b)*s).add(new V(0,Math.cos(b)*s,0))
         sweep(wall,Array.from({length:25},(_,k)=>ring(on(k/24*TAU,r),.055)),wood,{sides:10,divisions:44})
         for(const b of [0,Math.PI/2])sweep(wall,[ring(on(b,r),.022),ring(on(b,-r),.022)],wood,{sides:7,divisions:4})
         const f=pane.count,mid=at(a,y,1.90);c.setRGB(1,1,1);pane.point(mid,c,0,0,1,i,0);for(let k=0;k<=28;k++){const b=k/28*TAU;pane.point(mid.clone().addScaledVector(x,Math.sin(b)*r).add(new V(0,Math.cos(b)*r,0)),c,Math.sin(b),Math.cos(b),1,i,0)}
         for(let k=0;k<28;k++)pane.triangle(f,f+2+k,f+1+k)
      }
      // The nightcap: a cuff, the cap itself, and a tuft that hangs over.
      sweep(knit,Array.from({length:33},(_,k)=>{const a=k/32*TAU;return ring(new V(Math.sin(a)*1.98,2.50+.05*Math.sin(a*3+i),Math.cos(a)*1.98),.25,.22)}),cream,{sides:16,divisions:90})
      const s=h.lean,cap=[[0,2.50,0,2.02],[0,2.95,0,1.92],[.05*s,3.55,0,1.50],[.24*s,4.10,.04,1.02],[.66*s,4.52,.08,.64],[1.22*s,4.62,.10,.42],[1.70*s,4.30,.12,.29],[1.92*s,3.78,.14,.19],[1.96*s,3.42,.14,.10]] as const
      sweep(knit,cap.map(([x,y,z,r])=>ring(new V(x,y,z),r)),new T.Color(h.cap),{sides:56,divisions:64})
      heap(pom,[{x:1.96*s,y:3.22,z:.14,r:.30},{x:1.86*s,y:3.12,z:.24,r:.18},{x:2.06*s,y:3.10,z:.04,r:.18}],flavours.cream,{seed:i+2,from:2})
      m.compose(new V(h.x,ground(h.x,h.n)-.04,-h.n),new T.Quaternion().setFromAxisAngle(new V(0,1,0),Math.atan2(nod.x-h.x,h.n-nod.n)+w(-.2,.2)),new V(h.r,h.r,h.r))
      put('walls',wall,m);put('knit',knit,m);put('panes',pane,m);put('floss',pom,m)
      const g=new V(0,1.5,2.4).applyMatrix4(m);flora.lights.push({x:g.x,n:-g.z,y:g.y,hue:'honey',size:.9} as never)
   })
   const one=new T.Matrix4(),free=new Draft(),cane=new Draft(),w=rng(9)
   // The bed. A frame of cane, a mattress, a pillow, and a blanket that has slipped.
   {const b=bed,y=ground(b.x,b.n),q=new T.Matrix4().compose(new V(b.x,y,-b.n),new T.Quaternion().setFromAxisAngle(new V(0,1,0),b.yaw),new V(1,1,1)),frame=new Draft(),soft=new Draft(),tuft=new Draft(),W=b.wide,L=b.long
    for(const x of [-W,W])for(const z of [-L,L])stick(frame,[new V(x,-.2,z),new V(x,.6,z),new V(x,z<0?1.75:1.2,z)],[.10,.10,.09],0xd0506e,16)
    for(const z of [-L,L])stick(frame,[-1,-.5,0,.5,1].map(f=>new V(f*W,(z<0?1.55:1.0)+.32*(1-f*f),z)),[.07,.075,.08,.075,.07],0xd0506e,14)
    const box=(d:Draft,y0:number,y1:number,wx:number,wz:number,ink:number,round=.16,seed=1)=>{const first=d.count,n=72,c=new T.Color(ink),p=new V(),lines=[[0,y0+.05],[.96,y0],[1,y0+round],[1,y1-round],[.97,y1-.03],[.80,y1+.03],[.4,y1+.06],[0,y1+.07]] as const;for(const [f,y] of lines)for(let k=0;k<=n;k++){const a=k%n/n*TAU,e=.24,cx=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**e,cz=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**e;d.point(p.set(cx*wx*f,y+(f<.95?.05*(noise(cx*f*3+seed,cz*f*3)-.5):0),cz*wz*f),c,k/n,y,y<y1-round?.74:1,0,0)}d.join(first,n,lines.length-1)}
    box(soft,.36,b.high,W-.06,L-.08,0xead8cb);box(soft,b.high-.30,b.high+.055,W+.05,L*.60,0x9d7fc6,.12,5)
    heap(tuft,[{x:-.55,y:b.high+.18,z:-L+.62,r:.40},{x:.05,y:b.high+.22,z:-L+.60,r:.44},{x:.62,y:b.high+.18,z:-L+.64,r:.38}],flavours.cream,{seed:71,from:2})
    // The blanket belongs to the foot of it.
    put('cane',frame,q);put('walls',soft,q);put('floss',tuft,q)}
   // Bunting from cuff to cuff, in all the colours they had wool for.
   {const flags=new Draft(),inks=[0xc26a92,0xd39a55,0x5fa394,0x7a8fc8,0x9d7fc6,0xd98aa2].map(c=>new T.Color(c)),line=new T.Color(0xe6cdbb),k=new T.Color(),v=new V(),up=new V(0,1,0)
    for(const [i,o] of [[0,1],[1,2],[2,3],[4,0]] as const){
      const a=houses[i],b=houses[o],way=new V(b.x-a.x,0,a.n-b.n).normalize(),far=(h:typeof a|typeof b,side:number)=>new V(h.x,ground(h.x,h.n)+2.66*h.r,-h.n).addScaledVector(way,side*2.10*h.r),from=far(a,1),to=far(b,-1),long=from.distanceTo(to),on=(f:number)=>new V().lerpVectors(from,to,f).add(new V(0,-.085*long*4*f*(1-f),0)),n=Math.floor(long/.52)
      sweep(flags,Array.from({length:17},(_,j)=>ring(on(j/16),.020)),line,{sides:8,divisions:40})
      for(let j=0;j<n;j++){
         const f=(j+.5)/n,q=on(f),t=on(f+.01).sub(q).normalize(),out=new V().crossVectors(t,up).normalize(),drop=w(.40,.50),turn=w(-.22,.22),first=flags.count,rows=6,cols=4;k.copy(inks[(j*5+i)%6]).multiplyScalar(w(.9,1.08))
         // A cloth with a point below, that hangs a little askew and is not quite flat.
         for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){const e=y/rows,c=x/cols*2-1,half=.205*(1-e**1.25);v.copy(q).addScaledVector(t,c*half).addScaledVector(up,-e*drop+.012).addScaledVector(out,turn*e*drop+.035*Math.sin(c*2.4+j)*e);flags.point(v,k,c,e,mix(.86,1,e),0,0)}
         flags.join(first,cols,rows)
      }
    }
    put('flags',flags,new T.Matrix4())}
   // The fold, and a gate one has to jump over.
   {const {x,n,r,gate:g,half}=fold,posts:V[]=[];for(let k=0;k<=15;k++){const a=g+half+k/15*(TAU-2*half),px=x+Math.sin(a)*r,pn=n+Math.cos(a)*r;posts.push(new V(px,ground(px,pn),-pn))}
    posts.forEach((q,k)=>{const end=k===0||k===15;stick(cane,[q.clone().add(new V(0,-.3,0)),q.clone().add(new V(0,.5,0)),q.clone().add(new V(0,end?1.35:.94,0))],[.07,.07,end?.085:.06],end?0x9d7fc6:0xd0506e,14);oval(free,q.clone().add(new V(0,end?1.42:.98,0)),end?.13:.085,end?.13:.085,end?.13:.085,gold,{segments:18,steps:12})})
    for(const y of [.40,.74])for(let k=0;k<15;k++)sweep(free,[0,.5,1].map(f=>ring(posts[k].clone().lerp(posts[k+1],f).add(new V(0,y-.05*4*f*(1-f)*(.5+w()*.6),0)),.036)),new T.Color(0xc79a86),{sides:9,divisions:8})
    const a=posts[0],b=posts[15];for(const y of [.24,.42])sweep(free,[ring(a.clone().add(new V(0,y,0)),.040),ring(b.clone().add(new V(0,y,0)),.040)],new T.Color(0xe2c3a6),{sides:10,divisions:6})}
   // A stool for somebody who counts.
   {const y=ground(stool.x,stool.n);oval(free,new V(stool.x,y+stool.y-.10,-stool.n),.46,.12,.46,0x9d7fc6,{segments:30,steps:12});for(let k=0;k<3;k++){const a=k*TAU/3+.4;stick(cane,[new V(stool.x+Math.sin(a)*.34,y-.1,-stool.n+Math.cos(a)*.34),new V(stool.x+Math.sin(a)*.2,y+.36,-stool.n+Math.cos(a)*.2)],[.05,.045],0xd0506e,12)}}
   put('walls',free,one);put('cane',cane,one);void meadow
   const plaster=material(u,'vec4 g_=texture(randomField,vec2(atan(P.x,P.z)*.6,P.y*.45)),h_=texture(randomField,P.xy*.9+P.z*.7);base=C*(.60+.42*g_.r+.22*h_.g);n=normalize(n+(h_.gbr-.5)*.22*detail);ao=A.x;rough=.92;rim=.2;',{},T.DoubleSide)
   const knit=material(u,/*glsl*/`
      // Rows of stitches, and every few rows the other wool.
      vec4 g_=texture(randomField,P.xz*.35+P.y*.2);float row_=patchUV.y*46.,col_=patchUV.x*64.+.5*floor(row_),w_=sin(col_*6.2831853),v_=sin(row_*6.2831853);
      float band_=smoothstep(.02,.10,sin(patchUV.y*30.));base=mix(C,mix(C,dye(vec3(.86,.76,.72)),.62),band_);
      base*=(.70+.30*g_.r)*(.90+.10*w_*v_+.06*w_);n=normalize(n+vec3(.0,.16*v_,.0)*detail+w_*.12*detail*normalize(vec3(-n.z,0.,n.x)+.0001));ao=A.x;rough=1.;rim=.34;thin=.12;`,{},T.DoubleSide)
   const glass=material(u,/*glsl*/`
      float bar_=smoothstep(.55,.0,abs(patchUV.x-1.5*sin(t*.31+A.y*2.1+P.y*.0)))*smoothstep(.75,.35,patchUV.y+.15);
      base=mix(dye(vec3(.16,.12,.22)),dye(vec3(1.,.74,.40)),lit);add=vec3(1.,.62,.26)*lit*(1.15-.35*length(patchUV))*(1.-.45*bar_)*mix(1.,.72,day);rough=.6;ao=1.;`,{lit},T.DoubleSide);glass.fragmentShader='uniform float lit;\n'+glass.fragmentShader
   const show=(id:string,m:T.Material,name:string,solid:boolean)=>{const o=new T.Mesh(mergeGeometries(many[id]),m);o.name=name;solid?site.set(o):site.show(o)}
   show('walls',plaster,'Houses of Nod',true);show('knit',knit,'Nightcaps',true);show('panes',glass,'Windows of Nod',false);show('floss',flossOf(u),'Tufts of the caps',false);show('flags',plaster,'Bunting of Nod',false);show('cane',barleyOf(u,.42),'Cane in Nod',true)
   return {lit}
}
