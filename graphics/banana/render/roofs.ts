import * as T from 'three'
import {V,TAU,clamp,damp,mix,rng,smooth} from '../../src/math'
import {sheet} from '../../src/art/cloth'
import {Draft} from '../../src/art/mesh'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {blade} from '../../src/art/petals'
import {Perched,glide as over} from '../../src/art/flock'
import {material} from '../../src/render/surface'
import {LIVE} from '../../src/render/shadow'
import {lit} from '../../berry/render/glow'
import {gapOf} from '../game/cable'
import type {Run} from '../game/run'
import {ropeAt,rope} from '../stage/aloft'
import {arm,backAt,backWide,banana} from '../stage/emblem'
import {Kit,patina,swaying,zincPale,type Stuffs} from '../stage/kit'
import {flatOn,mark} from '../stage/labels'
import {dial,glassOf} from '../stage/mailroom'
import {Smith,at,brass,cream,dark,gear,ink,iron} from '../stage/smith'
import {balcony,boards,car,doorway,dovecote,flues,glass,hub,moonflowers,palms,pendulum,roofY,skylight,starDeck,stays,tank,ties,wagon} from '../stage/roofs'
import type {Foundry} from './foundry'
import type {Realm} from './realm'
import {pipesOf} from './aloft'
import {steam} from './steam'
// The bearing on the gallery at which the whistle stands.
const whistleOn=.05

// Everything on the roofs that moves: the hands of the clock and what drives
// them, the banana in the wind, baskets on their ropes, flowers that only wake
// at night, and warm air by day.
const o=(x:number,y:number,z:number)=>new V(x,y,z),X=o(1,0,0),Y=o(0,1,0),Z=o(0,0,1)
const honey=0xa8743c,walnut=0x6f4a2c,red=0xb5452f,sun=0xe3b04b,teal=0x3f7f78
const moon=/*glsl*/`
   float vein=smoothstep(.16,.0,abs(patchUV.x)),far_=patchUV.y;vec4 g=texture(randomField,P.xz*.7+P.y*.4);
   base=C*(.80+.3*g.r)*(1.+.14*vein);thin=.8;rim=.3;rough=.92;ao=A.x;
   // By night they give back what they have kept of the day.
   add+=C*mix(vec3(.26,.36,.62),vec3(.9,.62,.30),smoothstep(.5,.0,far_))*(1.-day)*(.10+.26*vein+.34*smoothstep(.45,.0,far_));
`
export const draught=/*glsl*/`
   vec3 v=normalize(cameraPosition-P);float i_=A.z*8.,h=patchUV.y,on_=0.;
   for(int i=0;i<6;i++)if(abs(float(i)-i_)<.5)on_=blow[i];
   float s1=texture(randomField,vec2(patchUV.x*1.7+h*.035,h*.045-t*.34)).g,s2=texture(randomField,vec2(patchUV.x*3.1-h*.05,h*.021-t*.52)).r;
   float lines=smoothstep(.47,.74,s1)*.7+smoothstep(.52,.76,s2)*.5,edge=pow(1.-abs(dot(n,v)),1.4);
   base=vec3(0.);rim=0.;add=mix(vec3(.45,.5,.7),mix(vec3(1.10,.96,.66),vec3(1.3,.82,.42),gold),day);
   glassy=(.025*edge+.15*lines*(.30+.70*edge))*on_*smoothstep(0.,.05,A.y)*smoothstep(1.,.72,A.y)*parting()*smoothstep(1.,4.,distance(cameraPosition,P));
`
// Where pigeons sit: before their holes, on the hat, in the nest boxes, along
// the ridge, on the rim of the tank and on the rail of the clock.
const ringed=(c:{x:number;n:number},r:number,y:number,...list:number[])=>list.map((g,i)=>({at:at(c.x+Math.sin(g)*r,c.n+Math.cos(g)*r,y),yaw:Math.PI-g+(i%3-1)*.5}))
const perches=[...ringed(dovecote,dovecote.r+.42,dovecote.y+1.12,.35,2.1,3.35,5.1),...ringed(dovecote,dovecote.r+.36,dovecote.y+2.0,1.0,4.4),...ringed(dovecote,2.7,dovecote.y+.02,.5,1.5,3.6,4.3,5.6).map(o=>({...o,under:{x:dovecote.x,y:dovecote.y+3.15,z:-dovecote.n,r:2.2}})),...ringed(tank,tank.r-.12,tank.y+.03,.6,1.0,4.4),
   ...[20.4,21.1,33,66.4,67.2,79].map((x,i)=>({at:at(x,(i%2?-.7:.75),boards.y+.02),yaw:i*1.9})),...ringed(balcony,balcony.r-.12,balcony.y+1.1,-.8,-.62,.9),...ringed(starDeck,3.8,starDeck.y+.22,-1.72,-1.9)]
interface Rope{node:T.Group;id:string;rest:T.Quaternion;hang:T.Quaternion;swing:V}
export class RoofArt{
   readonly root=new T.Group()
   // Seen from outside, from inside the hall, and from inside the tower.
   private out=new T.Group();private tower=new T.Group()
   private m:Stuffs
   private vane=new T.Group();private hands:T.Group[][]=[];private wheels:{node:T.Object3D;speed:number}[]=[];private pendulum=new T.Group()
   private ropes:Rope[]=[]
   private cars:T.InstancedMesh[]=[];private arms:{arm:T.Group;heat:{value:number}}[]=[]
   private petals:T.InstancedMesh;private hearts:T.InstancedMesh;private bloom=[-1,-1,-1,-1]
   private wings:T.Group[]=[];private flaps:T.InstancedMesh;private flapped=-1
   private doors:{clock:T.Group[];wagon:T.Group[]}={clock:[],wagon:[]}
   private air={value:new Float32Array(6)};private puffs={value:new Float32Array(6)}
   private lamps={value:0}
   private blast={value:new Float32Array(5)}
   private pose=new T.Object3D();private q={x:0,n:0,y:0};private c={x:0,n:0,y:0};private was=0
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,m=this.m=realm.stuffs,{root}=this
      root.name='Over the roofs';root.add(this.out,this.tower)
      const live=<O extends T.Object3D>(q:O,to=this.out)=>{to.add(q);shades.register(q,LIVE);return q}
      const many=(d:Draft,p:T.Material,n:number,name:string,shade=true)=>{const i=new T.InstancedMesh(d.geometry(),p,n);i.name=name;i.frustumCulled=false;i.instanceMatrix.setUsage(T.DynamicDrawUsage);if(shade)live(i);else{i.userData.noShade=true;this.out.add(i)}return i}
      this.fruit();live(this.vane)
      // -------------------------------------------------------------- the clock
      for(const side of [1,-1] as const){
         // A pair of hands before the dial, and the same pair behind it.
         const pair=[[.74,.16],[.50,.24]].map(([l,w],i)=>{
            const h=new T.Group(),s=new Smith(1200+i),L=dial.r*l
            sweep(s,[hoop(o(0,-L*.2,0),w*.9,.05),hoop(o(0,0,0),w*.8,.05),hoop(o(0,L*.55,0),w*.62,.05),hoop(o(0,L*.74,0),w*1.35,.05),hoop(o(0,L*.88,0),w*.9,.05),hoop(o(0,L,0),.03,.03)],new T.Color(side>0?0x3a2620:0x241a18),{sides:10,divisions:24,length:1})
            s.drum(o(0,0,-.10-i*.05),o(0,0,.10+i*.05),.42-.08*i,brass,{sides:20});if(side>0)mark(s,3,flatOn(o(0,L*.62,-.07),o(-1,0,0),Y,o(0,0,-1)),w*1.5,0xc39a3f,0x8f7030)
            h.add(s.mesh(m.iron,i?'Hour hand':'Minute hand'));h.position.copy(at(50,-46+(side>0?1.32:.34)+(side>0?.10*i:-.08*i),dial.y));(side>0?this.out:this.tower).add(h);return h
         })
         this.hands.push(pair)
      }
      this.clockwork(live)
      // ------------------------------------------------------- ropes that are cut
      const tie=(id:string,from:V,to:V,g:T.Group,inner:boolean)=>{
         // It is made fast at `from`, and falls down there when it is cut.
         const node=new T.Group(),k=new Kit(1300,'rope'),d=to.clone().sub(from),l=d.length();k.log([o(0,0,0),o(0,-l*.5,.05),o(0,-l,0)],.055,.05,0xc3a16a,8);k.wood.lash(o(0,-.25,0),.09,.035,4);k.wood.lash(o(0,-l+.35,0),.10,.04,5)
         node.add(k.wood.mesh(m.wood,'Rope · '+id));node.position.copy(from);const rest=new T.Quaternion().setFromUnitVectors(o(0,-1,0),d.clone().normalize());node.quaternion.copy(rest);g.add(node);shades.register(node,LIVE)
         this.ropes.push({node,id,rest,hang:new T.Quaternion(),swing:o(d.z,0,-d.x).normalize()});void inner
      }
      for(const s of stays)tie(s.id,at(hub.x+s.u,hub.n,backAt(s.u)-.9),at(s.x,s.n,s.y-.1),this.out,false)
      for(const s of ties)tie(s.id,at(pendulum.x+(s.id==='tieLow'?-1.2:0),pendulum.n-(s.id==='tieLow'?0:.25),pendulum.bob),at(s.x,s.n,s.y),this.tower,true)
      this.pegs(m)
      this.baskets(many);this.signals(u,live)
      // -------------------------------------------------------- the moonflowers
      {
         const b=new Draft(),c0=new T.Color(0xcfd6f2),c1=new T.Color(0x9fb0ee);blade(b,o(.10,0,0),o(1.04,.10,0),o(0,.12,0),o(0,0,.34),new T.Color(0xf6ecd0),c1,{rows:9,cols:6,taper:.58,crease:-.16,curl:.10});void c0
         this.petals=many(b,material(u,moon),4*18,'Petals of the moonflowers')
         const h=new Smith(1410);h.lathe(0,0,[[0,-.10],[.20,-.06],[.27,.02],[.22,.09],[.10,.12],[0,.13]],0xffd98a,18);for(let i=0;i<14;i++){const g=i/14*TAU;h.tube([o(Math.sin(g)*.12,.08,Math.cos(g)*.12),o(Math.sin(g)*.24,.26,Math.cos(g)*.24),o(Math.sin(g)*.36,.30,Math.cos(g)*.36)],.013,0xffe6a8,{sides:5})}
         this.hearts=many(h,lit(u,this.lamps),4,'Hearts of the moonflowers',false)
         // Stalks that lean out from the old vine, with a leaf or two.
         const k=new Kit(1420,'moonflowers')
         for(const [i,f] of moonflowers.entries()){const a=at(palms.x+Math.sin(f.g)*.35,palms.n+Math.cos(f.g)*.35,f.y-2.1),e=at(f.x,f.n,f.y-.16),mid=at(mix(palms.x,f.x,.72),mix(palms.n,f.n,.72),f.y-1.5);k.vines.stem([a,mid,at(mix(palms.x,f.x,.98),mix(palms.n,f.n,.98),f.y-.8),e],{r0:.15,r1:.10,sides:8,steps:6,ink:0x6f8a4a,leaves:9,leafSize:1.6,seed:60+i});for(let j=0;j<6;j++)k.leaf(e.clone().add(o(0,-.10,0)),j/6*TAU+i,.62,.10,.20,0x4f7f45,{rows:6,droop:.8})}
         live(k.build(m))
      }
      this.skylight(live)
      // ---------------------------------------------------------- the big flues
      {const s=new Smith(1430);sweep(s,[hoop(o(0,0,0),.09,.50),hoop(o(0,.02,.75),.05,.42),hoop(o(0,.05,1.5),.04,.22),hoop(o(0,.06,1.94),.03,.05)],new T.Color(patina),{sides:10,divisions:10,initial:Y});s.drum(o(-.44,0,.02),o(.44,0,.02),.06,brass,{sides:8});this.flaps=many(s,m.zinc,36,'Leaves of the flues')}
      this.warm(u,run)
      this.gates(live,m)
      this.flock(u)
   }
   // The banana, with two bands of iron round it and a stair of cleats on its
   // back for whoever has to oil it.
   private fruit(){
      const {vane,m}=this,d=new Draft(),s=new Smith(1101),k=new Kit(1102,'banana'),p=(x:number,n:number,y:number)=>o(x-hub.x,y,-(n-hub.n))
      vane.position.copy(at(hub.x,hub.n,0));banana(d,p)
      const skin=material(this.g.u,/*glsl*/`
         vec4 a=texture(randomField,P.xz*.07+P.y*.05),b=texture(randomField,P.xz*.31+P.y*.23),f=texture(randomField,patchUV*vec2(5.6,.33));vec3 stroke=brush(vec2(P.x*.10+P.z*.31,P.y*.27+P.z*.12)+a.gb*.05)*detail;
         base=C*(.80+.24*a.r+.30*stroke.x-.10*stroke.z);
         // Paint in many coats, freckles, and a little green near the stalk.
         base=mix(base,base*vec3(1.10,.94,.62),smoothstep(.48,.66,b.g)*.5);base=mix(base,vec3(.30,.15,.045),smoothstep(.645,.70,f.g*.62+f.b*.20+b.r*.18)*.55);
         base*=1.-.13*smoothstep(.30,.5,abs(fract(patchUV.x*5.)-.5));base=mix(base,dye(vec3(.30,.34,.10)),smoothstep(.60,.72,a.b*.6+b.b*.4)*smoothstep(.2,.9,n.y)*.5);
         ao=A.x;rough=.86;rim=.16;`)
      vane.add(d.mesh(skin,'The banana on the roof'))
      for(const u of [-4.6,4.6]){
         const w=backWide(u)/.62*1.02,y=backAt(u)-w,line=Array.from({length:23},(_,i)=>{const g=i/22*TAU;return hoop(o(u+.02*Math.sin(g*3),y+Math.cos(g)*(w+.05),Math.sin(g)*(w+.05)),.06,.17)})
         sweep(s,line,new T.Color(0x5d4a40),{sides:8,divisions:46,length:1});for(let i=0;i<8;i++){const g=(i+.5)/8*TAU;s.drum(o(u,y+Math.cos(g)*(w+.08),Math.sin(g)*(w+.08)),o(u,y+Math.cos(g)*(w+.16),Math.sin(g)*(w+.16)),.07,brass,{sides:8})}
         k.log([o(u*.16,backAt(0)-5.2,0),o(u*.62,y-w*1.05,0),o(u,y-w-.04,0)],.22,.15,0x7a5636,10)
      }
      for(let u=-10.4;u<=10.5;u+=.92){if(Math.abs(u)<2.2)continue;const w=Math.min(.62,backWide(u)*.62),line=[-1,-.5,0,.5,1].map(f=>o(u,backAt(u)-.10*f*f*w-.005,f*w));k.log(line,.055,.055,0x8a5f38,7)}
      // A lamp at the tip, so that no ship runs into it.
      const e=arm-.15,y=backAt(e);k.brass.lathe(e,0,[[.12,y-.05],[.16,y+.06],[.10,y+.14]],brass,12);k.iron.lathe(e,0,[[.17,y+.44],[.12,y+.52],[0,y+.60]],teal,12);k.bulb.lathe(e,0,[[.10,y+.14],[.14,y+.26],[.12,y+.44]],0xff8a4a,12)
      vane.add(s.mesh(m.iron,'Bands round the banana'));k.build(m,vane)
   }
   private clockwork(live:<O extends T.Object3D>(q:O,to?:T.Group)=>O){
      const {m,tower}=this,put=(g:Smith,p:V,turn:'x'|'z',speed:number)=>{const n=new T.Group(),k=g.mesh(m.iron,'Clock wheel');n.add(k);n.position.copy(p);if(turn==='x')n.rotation.y=Math.PI/2;live(n,tower);this.wheels.push({node:k,speed})},N=-49.2
      put(gear(34,.5,brass,{spokes:8,rim:.13},.66),at(50,N,dial.y),'z',.18);put(gear(20,.5,0x9a4f35,{spokes:6,rim:.15},.66),at(55.95,N,dial.y-1.2),'z',-.18*34/20);put(gear(14,.5,0x7d8f86,{spokes:5},.66),at(44.9,N,dial.y-1.8),'z',-.18*34/14)
      put(gear(26,.6,0x9a7a3a,{spokes:7,rim:.14},.8),at(40.5,-60,86.6),'x',.22);put(gear(16,.6,0x9a4f35,{spokes:5},.8),at(40.5,-54.4,86),'x',-.22*26/16)
      // The pendulum: a rod of ash, and a sun as wide as a table.
      const {pendulum:g}=this,s=new Smith(1111),k=new Kit(1112,'pendulum'),long=pendulum.pivot-pendulum.bob,r=pendulum.r
      k.log([o(0,.5,0),o(0,-long*.5,0),o(0,-long+r*.8,0)],.13,.11,honey,10);for(const f of [.12,.5,.86])s.lathe(0,0,[[.13,-long*f-.12],[.19,-long*f],[.13,-long*f+.12]],brass,12)
      const face=(z:number,rr:number,c:number,h:number)=>s.drum(o(0,-long,-z),o(0,-long,z),rr,c,{sides:40,top:rr-h});face(.10,r,0xc39a3f,0);face(.15,r*.86,0xb5452f,0);face(.19,r*.62,0xe3b04b,0)
      for(const z of [.17,-.17])for(let i=0;i<16;i++){const a=i/16*TAU,q=o(Math.sin(a)*r*.75,-long+Math.cos(a)*r*.75,z),d=o(Math.sin(a),Math.cos(a),0);sweep(s,[hoop(q.clone().addScaledVector(d,-.12),.07,.03),hoop(q.clone().addScaledVector(d,i%2?.10:.20),.01)],new T.Color(sun),{sides:6,divisions:4})}
      for(const z of [1,-1]){for(const x of [-.3,.3])s.drum(o(x,-long+.16,z*.18),o(x,-long+.16,z*.22),.07,dark,{sides:10});s.tube([-.34,-.2,0,.2,.34].map(x=>o(x,-long-.10-.22*(1-(x/.34)**2),z*.21)),.03,dark,{turn:.1,sides:6});for(const x of [-.5,.5])s.drum(o(x,-long-.06,z*.17),o(x,-long-.06,z*.205),.11,0xe0795a,{sides:12})}
      g.add(s.mesh(m.iron,'The sun on the pendulum'));k.build(m,g);g.position.copy(at(pendulum.x,pendulum.n,pendulum.pivot));live(g,tower)
      const h=new Kit(1113,'hanger');h.log([at(43,-66,94.6),at(50,-66,94.9),at(57,-66,94.6)],.24,.24,walnut);h.log([at(43,-66,94.6),at(37,-66,95.2)],.2,.2,walnut);h.log([at(57,-66,94.6),at(63,-66,95.2)],.2,.2,walnut);h.brass.drum(at(50,-65.7,94.1),at(50,-66.3,94.1),.24,brass,{sides:16});tower.add(h.build(m))
   }
   // What the ropes are made fast to, down on the roofs and in the chamber.
   private pegs(m:Stuffs){
      const k=new Kit(1310,'cleats'),t=new Kit(1311,'cleats of the clock')
      for(const s of stays){
         const p=at(s.x,s.n,s.y);if(s.id==='stayC'){k.brass.lathe(s.x,s.n,[[.08,s.y-.5],[.12,s.y-.3],[.07,s.y-.1],[.12,s.y],[.07,s.y+.12]],brass,10);continue}
         const f=s.id==='stayA'?roofY(s.n):p.y-1.1;k.log([p.clone().setY(f-.1),p.clone().setY(f+.5),p.clone().setY(s.y+.10)],.24,.19,0x7a5636,12);k.brass.lathe(s.x,s.n,[[.20,s.y+.05],[.27,s.y+.10],[.25,s.y+.2],[0,s.y+.28]],brass,14);k.wood.lash(p.clone().setY(s.y-.22),.20,.045,5)
         if(s.id==='stayA')k.brick.lathe(s.x,s.n,[[.72,f-.35],[.68,f+.08],[.5,f+.2],[.3,f+.24]],0xb9a88c,18)
      }
      for(const s of ties){const p=at(s.x,s.n,s.y),w=s.id==='tieLow'?o(-1,0,0):o(0,0,1);t.brass.drum(p.clone().addScaledVector(w,.42),p.clone().addScaledVector(w,.30),.34,brass,{sides:18});t.brass.tube(Array.from({length:15},(_,i)=>{const g=i/14*TAU;return p.clone().add(w.x?o(-.10,Math.cos(g)*.22,Math.sin(g)*.22):o(Math.sin(g)*.22,Math.cos(g)*.22,.10))}),.045,dark,{turn:.05,sides:7});t.wood.lash(p.clone().add(o(0,-.1,0)),.09,.035,4)}
      this.out.add(k.build(m));this.tower.add(t.build(m))
   }
   // A basket as wide as a table, woven of osiers, with a lantern on its hook.
   private baskets(many:(d:Draft,p:T.Material,n:number,name:string,shade?:boolean)=>T.InstancedMesh){
      const k=new Kit(1120,'basket'),{m}=this,n=car.east+car.west
      const weave=(rings:[number,number][],tone:number)=>{k.arc(k.wicker,0,0,rings,0,TAU,tone,30);return rings}
      weave([[0,-.50],[.7,-.52],[1.02,-.44],[1.22,-.24],[1.33,0],[1.40,.22],[1.43,.36]],0xb98a50);weave([[1.36,.36],[1.32,.16],[1.28,.0]],0x9a6f3e);weave([[0,.0],[1.30,.0]],0xc79a5c)
      k.round(k.wicker,0,0,.36,1.40,.085,0x8a5a30);k.round(k.wicker,0,0,.02,1.38,.05,0x9c6a38);k.round(k.wicker,0,0,-.46,.95,.05,0x8a5a30)
      // A skirt of cloth in two colours, with a hem in points.
      for(let i=0;i<16;i++){const g0=i/16*TAU,g1=(i+1)/16*TAU;sheet(k.cloth,(u,v)=>{const g=mix(g0,g1,u),r=1.42-.10*v+.03;return o(Math.sin(g)*r,.20-v*(.20+.18*Math.sin(u*Math.PI)),Math.cos(g)*r)},()=>new T.Color(i%2?0xd9553c:0xf3e2ba),(_,v)=>v*.5,{across:4,down:3,piece:i/16})}
      // The hook goes round the outside and over his head.
      const line=[o(1.32,-.30,0),o(1.56,.2,0),o(1.66,1.4,0),o(1.70,2.9,0),o(rope.side,rope.up-.18,0)];k.log(line,.085,.05,0x7a5030,9);for(const s of [-1,1])k.log([o(1.12,.10,s*.86),o(1.44,.9,s*.46),o(1.62,1.7,s*.05)],.05,.045,0x7a5030,8)
      k.wood.lash(o(1.63,1.72,0),.09,.03,4);for(const z of [-.2,.2]){k.brass.drum(o(rope.side-.06,rope.up+.13,z),o(rope.side+.06,rope.up+.13,z),.15,brass,{sides:14});k.brass.drum(o(rope.side-.1,rope.up+.13,z),o(rope.side+.1,rope.up+.13,z),.05,dark,{sides:8})}k.brass.solid(o(rope.side-.10,rope.up,0),X,Y,Z,.02,.18,.30,dark)
      // The lantern, a paper moon.
      k.wood.cord(o(1.70,2.9,0),o(1.36,2.86,0),.02,0x7a5030,-.06);k.wood.cord(o(1.36,2.86,0),o(1.36,2.62,0),.012,0x7a5030,0);k.iron.lathe(1.36,0,[[.07,2.62],[.10,2.60],[.07,2.56]],dark,10);k.iron.lathe(1.36,0,[[.07,2.06],[.09,2.02],[.05,1.98]],dark,10);k.bulb.lathe(1.36,0,[[.07,2.58],[.2,2.5],[.27,2.32],[.2,2.14],[.07,2.05]],0xffc76a,14)
      for(const [d,p,name,shade] of [[k.wicker,m.wicker,'Baskets',1],[k.wood,m.wood,'Hooks of the baskets',1],[k.brass,m.iron,'Rollers of the baskets',0],[k.iron,m.iron,'Lantern caps',0],[k.cloth,m.cloth,'Skirts of the baskets',0],[k.bulb,m.bulb,'Lanterns of the baskets',0]] as const)this.cars.push(many(d,p,n,name,!!shade))
   }
   private signals(u:Foundry['u'],live:<O extends T.Object3D>(q:O,to?:T.Group)=>O){
      const {m}=this
      for(const a of this.run.trail.roofs.cable.arms){
         const g=new T.Group(),k=new Kit(1130,'signal'),s=k.iron,arm=new T.Group(),e=new Kit(1131,'arm'),glow=new Smith(1132),heat={value:0},w=-1
         // Local x runs across the line, outwards. The rope is on the other side.
         k.log([o(-rope.side,rope.up+.10,0),o(-rope.side+.2,rope.up+.7,0),o(0,rope.up+.95,0),o(1.7,rope.up+.6,0),o(2.1,rope.up-.1,0),o(2.1,2.5,0),o(2.1,.55,0)],.085,.075,0x7a5636,9)
         k.brass.drum(o(-rope.side,rope.up-.02,-.16),o(-rope.side,rope.up-.02,.16),.12,brass,{sides:12});s.lathe(2.1,0,[[0,.30],[.10,.34],[.14,.46],[.09,.58]],dark,12)
         for(const [r,z,c] of [[.60,.07,0x59605a],[.53,.09,cream],[.38,.105,red],[.20,.12,cream]] as const)k.enamel.drum(o(2.1,2.5,-z),o(2.1,2.5,z),r,c,{sides:28});for(const z of [-.12,.12])for(let i=0;i<10;i++){const q=(i+.5)/10*TAU;glow.drum(o(2.1+Math.cos(q)*.455,2.5+Math.sin(q)*.455,z*.8),o(2.1+Math.cos(q)*.455,2.5+Math.sin(q)*.455,z),.034,0xffdf96,{sides:7})}
         // The arm: a paddle in red and white, round at its end.
         e.log([o(.18,0,0),o(-1.6,0,0),o(-3.4,0,0)],.07,.05,0x7a5636,8);for(let i=0;i<7;i++){const x=-.35-i*.44;e.enamel.solid(o(x-.22,0,0),X,Y,Z,.215,i===6?.26:.30,.035,i%2?cream:red)}e.enamel.drum(o(-3.42,0,-.035),o(-3.42,0,.035),.30,red,{sides:20});e.brass.drum(o(0,0,-.12),o(0,0,.12),.16,brass,{sides:14});e.brass.lathe(.34,0,[[0,-.2],[.18,-.12],[.2,.05],[.1,.2],[0,.22]],dark,12)
         e.build(m,arm);arm.position.set(2.1,.80,0);g.add(arm);k.build(m,g);g.add(glow.mesh(lit(u,heat),'Lights of a signal'))
         g.position.copy(at(a.at.x,a.at.n,a.at.y));const ox=a.dir[1]*a.out,on=-a.dir[0]*a.out;g.rotation.y=Math.atan2(on,ox);live(g);this.arms.push({arm,heat});void w
      }
   }
   // Two wings of glass in the ridge. They stand up like the hands of somebody
   // who opens a book.
   private skylight(live:<O extends T.Object3D>(q:O,to?:T.Group)=>O){
      const {m}=this,p=this.realm.paint
      for(const s of [1,-1]){
         const g=new T.Group(),z=new Draft(),b=new Smith(1150),panes=new Smith(1151),w=skylight.x1-skylight.x0,q=(x:number,f:number,h=0)=>{const n=glass*(1-f);return o(x,roofY(n)-roofY(glass)+h,s*(glass-n))}
         for(let i=0;i<=9;i++){const x=.05+(w-.1)*i/9;sweep(z,[0,.33,.66,1].map(f=>hoop(q(x,f*.985,.03),i%9?.034:.075)),new T.Color(0x55665f),{sides:7,divisions:5,length:1})}
         for(const f of [.01,.34,.66,.985])sweep(z,[0,.33,.66,1].map(k=>hoop(q(k*w,f,.03),f<.1||f>.9?.075:.032)),new T.Color(0x55665f),{sides:7,divisions:14,level:true,length:1})
         for(let i=0;i<9;i++)for(let j=0;j<3;j++){const id=panes.dice(),c=panes.count;for(const [a,f] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]] as const)panes.point(q(.05+(w-.1)*a/9,f/3*.985,-.01),ink(0xffffff),a,f,id,2,0);panes.quad(c,c+1,c+2,c+3)}
         for(const x of [1.2,6,10.8]){b.drum(q(x-.3,0,.02),q(x+.3,0,.02),.13,brass,{sides:12})}
         const pane=panes.mesh(p.pane,'Glass of the skylight');pane.userData.noShade=true;g.add(z.mesh(m.zinc,'Bars of the skylight'),b.mesh(m.iron,'Hinges of the skylight'),pane)
         g.position.copy(at(skylight.x0,s*glass,roofY(glass)));live(g,this.root);this.wings.push(g)
      }
   }
   // By day the air over the flues can be seen: warm streaks, and leaves in it.
   private warm(u:Foundry['u'],run_:Run){
      const d=new Draft(),white=new T.Color(0xffffff)
      flues.forEach((f,i)=>{for(const [k,rr] of [.42,.74,1].entries()){const first=d.count,m=20,rows=14,h=f.top+1.5-f.y;for(let j=0;j<=rows;j++)for(let a=0;a<=m;a++){const g=a/m*TAU,v=j/rows,r=f.r*rr*(1+.10*Math.sin(v*5+k*2+i))*(1+.16*v);d.point(at(f.x+Math.sin(g+v*1.6)*r,f.n+Math.cos(g+v*1.6)*r,f.y+v*h),white,a/m+k*.31,v*h,1,v,i/8)}d.join(first,m,rows)}})
      const m=glassOf(u);m.fragmentShader=m.fragmentShader.replace(/float edge=pow\([\s\S]*?distance\(cameraPosition,P\)\);\n/,'').replace('vec3 v=normalize(cameraPosition-P);',draught).replace('float glassy=0.;','float glassy=0.;\nuniform float blow[6];')
      m.uniforms.blow=this.air;const mesh=d.mesh(m,'Warm air');mesh.userData.noShade=true;mesh.renderOrder=19;this.out.add(mesh)
      {const w=run_.book.get('whistle').at,out=o(Math.sin(whistleOn),0,-Math.cos(whistleOn));this.out.add(steam(u,[...pipesOf.map(p=>({at:w.clone().add(o(p.x*Math.cos(whistleOn),p.top+.1,p.x*Math.sin(whistleOn))).addScaledVector(out,p.z),rise:7,size:1.0,puffs:9,pace:.42,power:.62,ink:0xfffaf0}))],'Steam of the whistle',this.blast))}
      this.out.add(steam(u,flues.map(f=>({at:at(f.x,f.n,f.y+.3),rise:f.top-f.y,size:f.r*.62,puffs:11,pace:.30,power:.20,ink:0xfff2da})),'Breath of the flues',this.puffs))
   }
   private gates(live:<O extends T.Object3D>(q:O,to?:T.Group)=>O,m:Stuffs){
      const make=(w:number,h:number,tone:number,trim:number,label:1|2|3)=>{
         // A leaf that hangs on its left side: boards, a frame, a round window.
         const g=new T.Group(),k=new Kit(1160,'door'),b=5
         for(let i=0;i<b;i++)k.wood.beam(o((i+.5)*w/b,.04,0),o((i+.5)*w/b,h-.05-(i===0||i===b-1?.12:0),0),w/b*.49,.045,i%2?tone:new T.Color(tone).multiplyScalar(.88).getHex(),0,1)
         for(const y of [.30,h*.55,h-.42])k.log([o(.04,y,.07),o(w-.04,y,.07)],.05,.05,trim,7);for(const y of [.30,h-.42])k.log([o(.04,y,-.07),o(w-.04,y,-.07)],.05,.05,trim,7)
         for(const z of [-.12,.12]){k.brass.drum(o(w-.14,h*.46,z*.6),o(w-.14,h*.46,z*1.4),.055,brass,{sides:12})}
         mark(k.enamel,label,flatOn(o(w*.5,h*.76,-.10),o(-1,0,0),Y,o(0,0,-1)),.22);mark(k.enamel,label,flatOn(o(w*.5,h*.76,.10),X,Y,Z),.22)
         return k.build(m,g)
      }
      const w=(doorway.x1-doorway.x0)/2,a=make(w,doorway.y1-80,teal,0xc39a3f,2),b=make(w,doorway.y1-80,teal,0xc39a3f,1);a.position.copy(at(doorway.x0,-45.9,80));b.position.copy(at(doorway.x1,-45.9,80));b.rotation.y=Math.PI
      this.doors.clock=[a,b];live(a,this.root);live(b,this.root)
      const f=new Kit(1161,'frame');sweep(f.wood,[at(doorway.x0-.08,-45.1,80),at(doorway.x0-.08,-45.1,82.2),at(58,-45.1,83),at(59,-45.1,83),at(doorway.x1+.08,-45.1,82.2),at(doorway.x1+.08,-45.1,80)].map(p=>hoop(p,.15)),new T.Color(honey),{sides:9,divisions:30,length:1});sweep(f.wood,[at(doorway.x0-.08,-46.05,80),at(doorway.x0-.08,-46.05,82.2),at(58,-46.05,83),at(59,-46.05,83),at(doorway.x1+.08,-46.05,82.2),at(doorway.x1+.08,-46.05,80)].map(p=>hoop(p,.15)),new T.Color(honey),{sides:9,divisions:30,length:1});this.root.add(f.build(m))
      const c=make(1.72,2.0,0xb5452f,sun,3);c.position.copy(at(73.14,wagon.n0+.05,wagon.y));this.doors.wagon=[c];live(c)
   }
   // Pigeons, always the same ones, round and round.
   private birds?:ReturnType<typeof over>
   private pigeons?:Perched
   private flock(u:Foundry['u']){
      const r=rng(77);this.birds=over(u,Array.from({length:22},(_,i)=>i<12?{x:58+r(-3,3),y:r(76,92),z:r(6,14),rx:r(26,44),rz:r(20,34),pace:r(.10,.16),phase:i*.30+r(-.1,.1),size:r(.42,.52)}:{x:70+r(-8,8),y:r(60,72),z:-r(40,60),rx:r(20,34),rz:r(12,22),pace:-r(.10,.15),phase:i*.4,size:r(.42,.5)}))
      this.out.add(this.birds.mesh)
      this.pigeons=new Perched(u,perches);this.out.add(this.pigeons.mesh)
   }
   private set(m:T.InstancedMesh,i:number){this.pose.updateMatrix();m.setMatrixAt(i,this.pose.matrix)}
   render(t:number){
      const {run,pose,g}=this,r=run.trail.roofs,{sees}=g,dt=clamp(t-this.was,0,.05);this.was=t
      const outside=sees.outer,tower=sees.tower
      this.out.visible=outside;this.tower.visible=tower
      this.root.visible=outside||tower||sees.inner
      for(const w of this.wings)w.visible=outside||sees.inner
      for(const d of this.doors.clock)d.visible=outside||tower
      if(!this.root.visible)return
      // ------------------------------------------------------------- the clock
      const {shift}=r,hour=shift.on?g.state.hour:19.34,turn=[(hour%1)*TAU,(hour%12)/12*TAU]
      for(const pair of this.hands)pair.forEach((h,i)=>{h.rotation.z=turn[i]})
      const step=r.beat/Math.PI,tick=(Math.floor(step)+smooth(.0,.22,step%1))*.5
      for(const w of this.wheels)w.node.rotation.z=(tick+(shift.racing?shift.since*9:0))*w.speed
      this.pendulum.rotation.z=.15*Math.sin(r.beat)*r.swing
      for(const [i,q] of this.ropes.entries()){
         const age=r.age(q.id),on=age>=0
         if(!on){q.node.quaternion.copy(q.rest);if(i<3&&r.vane.tug>.01)q.node.quaternion.premultiply(this.shiver.setFromAxisAngle(q.swing,.02*r.vane.tug*Math.sin(t*31+i)));continue}
         // It falls, swings to and fro, and hangs. On the banana it hangs from it.
         if(i<3){const s=stays[i],p=r.vane.at(s.u);q.node.position.copy(at(p.x,p.n,p.y-.9))}
         else{const s=ties[i-3],x=s.id==='tieLow'?-1.2:0,l=pendulum.pivot-pendulum.bob,a=this.pendulum.rotation.z;q.node.position.copy(at(pendulum.x+x*Math.cos(a)+l*Math.sin(a),pendulum.n-(s.id==='tieLow'?0:.25),pendulum.pivot-l*Math.cos(a)))}
         const f=smooth(0,.62,age);q.node.quaternion.slerpQuaternions(q.rest,q.hang,f).premultiply(this.shiver.setFromAxisAngle(q.swing,.5*Math.sin((age-.5)*4.2)*Math.exp(-Math.max(0,age-.5)*.9)*f+.03*Math.sin(t*1.3+i)))
         q.node.scale.y=mix(1,i<3?.42:.5,f)
      }
      if(outside||sees.inner)for(const [i,w] of this.wings.entries()){const s=i?-1:1,f=r.wings,e=smooth(0,1,f)+.03*Math.sin(f*9)*(1-f);w.rotation.x=s*e*-1.52*-1}
      const swing=(l:T.Group[],f:number,way:number[],much:number)=>l.forEach((d,i)=>{d.rotation.y=(i?Math.PI:0)+way[i]*much*smooth(0,1,f)})
      swing(this.doors.clock,r.doors.clock.open,[-1,1],1.75);swing(this.doors.wagon,r.doors.wagon.open,[1],-2.92)
      if(!outside)return
      this.vane.rotation.y=r.vane.angle+.012*r.vane.tug*Math.sin(t*27);this.vane.rotation.x=.006*Math.sin(t*.9)*(r.vane.free?1:.2)
      // --------------------------------------------------------- baskets, arms
      const {cable}=r
      cable.cars.forEach((c,i)=>{
         const s=(cable.run+cable.phaseOf(c.line)+c.i)*gapOf(c.line);ropeAt(c.line,s,this.q);this.c.x=this.q.x-c.x;this.c.n=this.q.n-c.n
         pose.position.copy(at(c.x,c.n,c.y));pose.rotation.set(0,Math.atan2(this.c.n,this.c.x),.012*Math.sin(t*1.1+i*1.7)*(.4+cable.speed*.3),'YXZ');pose.scale.setScalar(1)
         for(const m of this.cars)this.set(m,i)
      })
      for(const m of this.cars)m.instanceMatrix.needsUpdate=true
      cable.arms.forEach((a,i)=>{const {arm,heat}=this.arms[i],late=a.since>7&&a.since<9;arm.rotation.z=-1.32*smooth(0,1,a.up)+.05*Math.sin(a.since*13)*Math.exp(-a.since*2.4)+(late?.05*Math.sin(t*26):0);heat.value=run.trail.aim?.at&&Math.hypot(run.trail.aim.at.x-a.at.x,run.trail.aim.at.z+a.at.n)<2.6?1.6+.6*Math.sin(t*9):a.up>.5?.2:.5+.25*Math.sin(t*2.4)})
      // ----------------------------------------------------------- the flowers
      const {blooms}=r;this.lamps.value=.25+.9*smooth(.7,.1,g.u.day.value)
      let moved=false
      blooms.forEach((b,i)=>{
         if(Math.abs(this.bloom[i]-b.open)<.002)return;this.bloom[i]=b.open;moved=true
         const f=smooth(0,1,b.open),wide=b.r1/.96
         for(let k=0;k<18;k++){const outer=k<9,a=(k+(outer?0:.5))/9*TAU+i,up=mix(outer?1.38:1.52,outer?.02:.40,clamp(f*1.25-(outer?0:.2)));pose.position.copy(at(b.x,b.n,b.y-.06));pose.rotation.set(0,a,up,'YXZ');pose.scale.setScalar(wide*(outer?1:.74)*mix(.72,1,f));this.set(this.petals,i*18+k)}
         pose.position.copy(at(b.x,b.n,b.y+.02));pose.rotation.set(0,0,0);pose.scale.setScalar(mix(.35,1,f));this.set(this.hearts,i)
      })
      if(moved)this.petals.instanceMatrix.needsUpdate=this.hearts.instanceMatrix.needsUpdate=true
      // ------------------------------------------------------------- the flues
      const age=r.age('draft'),open=age<0?0:smooth(.3,2.2,age)
      if(Math.abs(open-this.flapped)>.001){
         this.flapped=open
         flues.slice(3).forEach((f,i)=>{for(let k=0;k<12;k++){const a=k/12*TAU,small=i===2?.74:1,R=2.0*small,y=i===2?62.05:roofY(f.n+Math.cos(a)*R)+.16;pose.position.copy(at(f.x+Math.sin(a)*R,f.n+Math.cos(a)*R,y));pose.rotation.set(-1.9*smooth(0,1,clamp(open*1.5-k*.04)),Math.atan2(-Math.sin(a),Math.cos(a)),0,'YXZ');pose.scale.setScalar(small);this.set(this.flaps,i*12+k)}})
         this.flaps.instanceMatrix.needsUpdate=true
      }
      r.breath.high.forEach((h,i)=>{this.air.value[i]=h;this.puffs.value[i]=h})
      this.birds?.move(t,g.u.day.value);this.pigeons?.move(t,dt,run.hero.p)
      // The whistle: all five voices, one after the other, and then together.
      const blown=r.age('whistle')
      for(let i=0;i<5;i++)this.blast.value[i]=blown<0?0:blown<7?Math.max(smooth(.25*i,.25*i+.1,blown)*smooth(.25*i+.5,.25*i+.3,blown),smooth(1.8,2,blown)*smooth(6.6,5.2,blown)):.10+.08*Math.sin(t*.7+i*2)
      void dt
   }
   private readonly shiver=new T.Quaternion()
}
void damp;void iron;void zincPale;void swaying
