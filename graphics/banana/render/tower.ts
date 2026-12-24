import * as T from 'three'
import {V,TAU,clamp,damp,rng,smooth} from '../../src/math'
import {Carpenter} from '../../src/art/joinery'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {LIVE} from '../../src/render/shadow'
import {lit} from '../../berry/render/glow'
import {courses,type Course} from '../game/tubes'
import {packed} from '../stage/tower'
import {travel} from '../game/stamps'
import {unfold} from '../game/parcels'
import type {Run} from '../game/run'
import {flatOn,inkOf,mark} from '../stage/labels'
import {paper,rose,teal,type Mailroom} from '../stage/mailroom'
import {Smith,at,brass,dark,iron,steel} from '../stage/smith'
import {drip,ring,spine,stamps,street,tower,upDoor,upY,type Label} from '../stage/tower'
import type {Foundry} from './foundry'
import type {Realm} from './realm'
import {steam} from './steam'

// Everything in the sorting tower that moves.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),o=(x:number,y:number,z:number)=>new V(x,y,z)
const many_=2.6
interface Present{root:T.Group;sides:T.Group[];lid:T.Group;bow:T.Group;ropes:T.Group;string:T.Mesh;top:number;knot:number}
export class TowerArt{
   readonly root=new T.Group()
   // What is worn on his back.
   readonly tag=new T.Group()
   private room:Mailroom
   private heads:{node:T.Group;low:number}[];private doors:{node:T.Group;hinges:T.Group[];shake:number}[]
   private trays:T.InstancedMesh;private links:T.InstancedMesh;private letters:T.InstancedMesh;private drops:T.InstancedMesh
   private gifts:Present[];private leaves:T.Group[]=[];private bulbs:{value:number}[]=[{value:0},{value:0},{value:0}]
   private faces:T.Mesh[];private air={value:new Float32Array(7)}
   private pose=new T.Object3D();private p=new V();private d=new V();private was=0
   private mail:{c:Course;at:number;v:number;spin:number}[]=[]
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,room=this.room=realm.mailroom,{paper:sheet,leaf:enamel,enamel:plain,grain,brass:metal}=room.paints
      this.root.name='The sorting tower'
      const add=<O extends T.Object3D>(q:O,live=true)=>{this.root.add(q);if(live)shades.register(q,LIVE);return q}
      const many=(geo:T.BufferGeometry,m:T.Material,n:number,name:string,live=false)=>{const i=new T.InstancedMesh(geo,m,n);i.name=name;i.frustumCulled=false;i.instanceMatrix.setUsage(T.DynamicDrawUsage);return add(i,live)}
      // ---------------------------------------------------------- the stamps
      const head=(m:Label,wide:number,deep:number)=>{
         const g_=new T.Group(),s=new Smith(900+m),w=new Carpenter(910+m,9),e=new Smith(920+m),k=Math.min(wide,deep)
         // A pad of rubber, a block of painted wood, a brass ring, and a handle
         // that was turned on a lathe.
         e.solid(o(0,.07,0),X,Y,Z,wide,.07,deep,0x5b2d2a);e.solid(o(0,.30,0),X,Y,Z,wide+.05,.17,deep+.05,inkOf[m][0]);e.solid(o(0,.485,0),X,Y,Z,wide-.03,.03,deep-.03,inkOf[m][1])
         mark(e,m,flatOn(o(0,.0,0),X,Z,o(0,-1,0)),k*.66,0x9a4a40,0x6a322c)
         for(const q of [1,-1])mark(e,m,flatOn(o(0,.30,q*(deep+.05)),o(q,0,0),Y,o(0,0,q)),.135,0xf6ecd2,0xe0c890)
         s.lathe(0,0,[[k*.62,.50],[k*.64,.55],[k*.60,.62],[k*.40,.66],[k*.38,.72]],brass,26)
         w.lash(o(0,.78,0),k*.3,.02,1)
         const turned:[number,number][]=[[k*.34,.70],[k*.26,.95],[k*.22,1.15],[k*.26,1.38],[k*.40,1.62],[k*.46,1.88],[k*.42,2.12],[k*.26,2.30],[.09,2.40]]

         sweep(w,turned.map(([r,y])=>hoop(o(0,y,0),r)),new T.Color(0xb4743a),{sides:20,divisions:22,length:.7,bend:0})
         // The rod that lifts it, up into the dark.
         s.drum(o(0,2.3,0),o(0,2.3+many_+2.2,0),.075,steel,{sides:10,caps:''});s.drum(o(0,2.36,0),o(0,2.52,0),.15,brass,{sides:14})
         g_.add(e.mesh(enamel,'Stamp block'),w.mesh(grain,'Stamp handle'),s.mesh(metal,'Stamp rod'))
         return g_
      }
      this.heads=run.trail.tower.stamps.heads.map(({o:q})=>{
         const node=head(q.mark,q.along*.86,Math.min(q.aside*.9,q.aside-.12))
         node.position.copy(at(q.x,q.n,q.y));node.name='Stamp · '+q.id
         return {node:add(node),low:q.y}
      })
      // What each of them hangs from.
      const hang=new Smith(930)
      for(const q of stamps){
         const h=q.y+travel+2.9
         if(q.id.startsWith('street')){hang.girder(at(q.x,street.n0,street.roof+.25),at(q.x,street.n1,street.roof+.25),.2,.3,brass);hang.drum(at(q.x,q.n,street.roof-.05),at(q.x,q.n,street.roof+.6),.2,dark,{sides:14});continue}
         hang.lathe(q.x,q.n,[[.18,h-.2],[.34,h-.1],[.36,h+.5],[.24,h+.62],[.12,h+.7]],brass,18)
         if(q.id.startsWith('ring')){const c=at(ring.x,ring.n,h+.3),a=at(q.x,q.n,h+.3),out=a.clone().sub(c).setY(0).normalize();hang.beam(a,a.clone().addScaledVector(out,8.2),.18,.26,iron);hang.beam(a.clone().addScaledVector(out,3).setY(h+.2),a.clone().addScaledVector(out,8.2).setY(h-2.6),.12,.16,iron)}
         else{const e=q.id==='stampStar'?at(tower.x1,q.n,h+.3):at(q.x,tower.n1,h+.3),a=at(q.x,q.n,h+.3);hang.beam(a,e,.18,.26,iron);hang.beam(a.clone().lerp(e,.3),e.clone().setY(h-1.6),.1,.14,iron)}
      }
      this.root.add(hang.mesh(metal,'What the stamps hang from'))
      // ----------------------------------------------------------- the flaps
      this.doors=run.trail.tower.stamps.doors.map(({o:q})=>{
         const node=new T.Group(),big=q.half>2,hinges=(big?[-1,1]:[0]).map(side=>{
            const h=new T.Group(),s=new Smith(940),e=new Smith(941),[c]=inkOf[q.mark],w=big?q.half/2-.06:q.half-.07,hh=big?1.5:(q.high-.14)/2
            // Two leaves for a gate, and one that swings up like a cat's door.
            const cx=big?side*-w:0,cy=big?hh+.16:-hh
            e.solid(o(cx,cy,0),X,Y,Z,w,hh,.045,q.mark?c:0xc9a878)
            for(const y of [cy-hh+.07,cy+hh-.07])s.solid(o(cx,y,0),X,Y,Z,w+.02,.06,.075,brass);for(const x of [cx-w+.05,cx+w-.05])s.solid(o(x,cy,0),X,Y,Z,.05,hh,.075,brass)
            for(const k of [1,-1]){const f=flatOn(o(cx,cy,k*.05),o(k,0,0),Y,o(0,0,k)),z=Math.min(w,hh)*.62;mark(e,q.mark,f,z,q.mark?0xfbeec6:0x8a6238,q.mark?inkOf[q.mark][1]:0x6a4a2a)}
            if(big)for(let i=0;i<5;i++)s.tube([o(cx-w+.1+(2*w-.2)*i/4,cy+hh,0),o(cx-w+.1+(2*w-.2)*i/4,cy+hh+1.05-.12*Math.abs(i-2),0)],.03,brass,{sides:6})
            h.position.set(big?side*(q.half-.02):0,big?0:q.high-.04,0)
            h.add(e.mesh(enamel,'Flap'),s.mesh(metal,'Flap frame'));node.add(h)
            return h
         })
         node.position.copy(at(q.x,q.n,q.y));node.rotation.y=Math.atan2(-q.way[0],q.way[1]);node.name='Flap · '+q.id
         return {node:add(node),hinges,shake:0}
      })
      // ----------------------------------------------------------- the trays
      {
         const s=new Smith(950),h=spine.half
         s.solid(o(0,-.06,0),X,Y,Z,h-.03,.05,h-.03,0x8a6a3a)
         for(let i=0;i<5;i++)s.solid(o(0,-.012,-h+.24+i*(2*h-.48)/4),X,Y,Z,h-.10,.012,.13,i%2?0xb98a4a:0xa87a3e)
         s.tube([o(-h,.0,-h),o(h,0,-h),o(h,0,h),o(-h,0,h),o(-h,0,-h)],.055,brass,{turn:.24,sides:8})
         s.tube([o(-h+.04,-.17,-h+.04),o(h-.04,-.17,-h+.04),o(h-.04,-.17,h-.04),o(-h+.04,-.17,h-.04),o(-h+.04,-.17,-h+.04)],.03,brass,{turn:.24,sides:6})
         for(const z of [-1,1]){s.tube([o(-h+.1,-.1,z*h*.98),o(0,-.62,z*1.31),o(h-.1,-.1,z*h*.98)],.04,brass,{turn:.3,sides:7});s.drum(o(0,-.62,z*1.2),o(0,-.62,z*1.44),.13,dark,{sides:12})}
         this.trays=many(s.geometry(),metal,spine.trays,'Trays',true)
         const l=new Smith(951);for(const z of [-1.32,1.32]){l.solid(o(0,0,z),X,Y,Z,.055,.235,.035,0x8a6f3a);for(const y of [-.2,.2])l.drum(o(0,y,z-.07),o(0,y,z+.07),.07,dark,{sides:8})}
         this.links=many(l.geometry(),metal,200,'Chain of the trays')
      }
      // ---------------------------------------------------------- the presents
      this.gifts=run.trail.tower.parcels.list.map((q,i)=>{
         const root=new T.Group(),{ink:c,ribbon}=q.o,s=packed,t=.05
         const wall=(skip:boolean)=>{const p=new Smith(960+i),e=new Smith(965+i);p.solid(o(0,-t,0),X,Y,Z,s-.02,t,s-.02,new T.Color(c));if(!skip){e.solid(o(0,-t,0),X,Y,Z,.16,t+.014,s-.01,ribbon)}else{e.solid(o(0,-t,0),X,Y,Z,.16,t+.014,s,ribbon);e.solid(o(0,-t,0),X,Y,Z,s,t+.014,.16,ribbon)}const g_=new T.Group();g_.add(p.mesh(sheet,'Side of a present'),e.mesh(enamel,'Ribbon'));return g_}
         const base=wall(true);root.add(base)
         const sides=[0,1,2,3].map(k=>{const hinge=new T.Group(),turn=new T.Group(),w=wall(false);w.position.set(0,0,s);turn.add(w);turn.position.set(0,0,s);hinge.add(turn);hinge.rotation.y=[Math.PI/2,Math.PI,-Math.PI/2,0][k];root.add(hinge);return turn})
         const lid=new T.Group();lid.add(wall(true));lid.position.y=2*s;root.add(lid)
         // A bow as big as Vooo's head, and long ends that flutter.
         const b=new Smith(970+i),bow=new T.Group()
         for(const [g0,l] of [[.5,1],[.5+Math.PI,1],[2.1,.8],[2.1+Math.PI,.8]] as const){const d=o(Math.cos(g0),0,Math.sin(g0));sweep(b,[hoop(o(0,.05,0),.05),hoop(d.clone().multiplyScalar(.32*l).setY(.34*l),.15*l,.05),hoop(d.clone().multiplyScalar(.62*l).setY(.32*l),.17*l,.05),hoop(d.clone().multiplyScalar(.50*l).setY(.05),.12*l,.04),hoop(o(0,.04,0),.05)],new T.Color(ribbon),{sides:8,divisions:16})}
         b.lathe(0,0,[[0,.0],[.13,.02],[.17,.1],[.13,.2],[0,.23]],ribbon,14)
         bow.add(b.mesh(enamel,'Bow'));lid.add(bow)
         const r=new Carpenter(980+i,8),ropes=new T.Group(),top=q.o.id==='gift2'?51.3:q.o.id==='gift3'?57.2:tower.ceil-.45,high=Math.min(6.2,top-q.o.y-.9),knot=o(0,high,0)
         for(const x of [-1,1])for(const z of [-1,1])r.cord(o(x*s*.94,.0,z*s*.94),knot,.032,0xc9a468,0)
         r.lash(knot.clone().add(o(0,-.1,0)),.07,.03,3)
         ropes.add(r.mesh(grain,'Ropes of a present'));root.add(ropes)
         const l=new Carpenter(990+i,8);l.cord(o(0,0,0),o(0,1,0),.045,0xc9a468,0);const string=add(l.mesh(grain,'What a present hangs from'))
         root.name='Present · '+q.o.id;add(root)
         return {root,sides,lid,bow,ropes,string,top,knot:high}
      })
      // ------------------------------------------------------- letters on air
      const env=new Smith(990);env.solid(o(0,0,0),X,Y,Z,.21,.145,.012,paper);this.letters=many(env.geometry(),sheet,70,'Letters on their way')
      const r=rng(616);courses.forEach(c=>{const n=Math.max(2,Math.round(c.long/8));for(let i=0;i<n;i++)this.mail.push({c,at:r(0,c.long),v:r(5,8),spin:r(0,6)})})
      // -------------------------------------------------------- the two doors
      run.trail.tower.doors.forEach((d,i)=>{
         for(const s of [-1,1]){
            const leaf=new T.Group(),f=new Smith(995),e=new Smith(996),w=(upDoor.x1-upDoor.x0)/4,h=(upDoor.y1-upDoor.y0)/2
            e.solid(o(0,h,0),X,Y,Z,w-.02,h,.07,teal);for(const x of [-w+.09,w-.09])f.solid(o(x,h,0),X,Y,Z,.08,h,.10,brass);for(const y of [.1,h*.9,2*h-.1])f.solid(o(0,y,0),X,Y,Z,w-.02,.08,.10,brass)
            for(const z of [-1,1]){mark(e,1,flatOn(o(0,h*1.45,z*.075),o(z,0,0),Y,o(0,0,z)),.42);f.drum(o(-s*(w-.3),h*.82,z*.10),o(-s*(w-.3),h*.82,z*.19),.09,brass,{sides:12})}
            leaf.add(e.mesh(enamel,'Door of the bridge'),f.mesh(metal,'Door frame'));leaf.position.copy(at(50+s*w,d.n,upY));leaf.userData={i,s,w};add(leaf);this.leaves.push(leaf)
         }
      })
      // ---------------------------------- three lamps over the mouth of the tubes
      {
         const b=new Smith(1001),c=at(60.4,-46.6,46.4)
         b.solid(c,X,Y,Z,1.7,.46,.10,0x35564a);b.tube([o(-1.7,-.46,-.1),o(1.7,-.46,-.1),o(1.7,.46,-.1),o(-1.7,.46,-.1),o(-1.7,-.46,-.1)].map(q=>q.multiply(o(1,1,-1)).add(c)),.06,brass,{turn:.2,sides:8})
         this.bulbs.forEach((h,i)=>{const l=new Smith(1002),x=c.x+(i-1)*1.05;b.lathe(0,0,[[0,0]],brass,3);b.drum(o(x,c.y,c.z+.08),o(x,c.y,c.z+.16),.33,brass,{sides:20});const n=20,k=l.count;for(let j=0;j<=5;j++)for(let q=0;q<=n;q++){const g_=j/5*Math.PI/2,a=q/n*TAU;l.point(o(x+Math.cos(a)*.26*Math.cos(g_),c.y+Math.sin(a)*.26*Math.cos(g_),c.z+.16+.17*Math.sin(g_)),new T.Color(0xffc65a),0,0,1)}l.join(k,n,5)
            const m=l.mesh(lit(u,h),'Lamp of a valve');m.userData.noShade=true;this.root.add(m)})
         this.root.add(b.mesh(metal,'Board with three lamps'))
      }
      // ------------------------------------------------------------- the drip
      const drop=new Smith(1010);drop.lathe(0,0,[[0,-.07],[.045,-.05],[.055,-.01],[.03,.05],[0,.10]],0xa9d6da,10);this.drops=many(drop.geometry(),enamel,4,'Drips')
      // Air that leaks from the mouths which are awake.
      const seen=new Set<string>(),mouth=courses.filter(c=>{const k=c.o.mouth.join();if(seen.has(k))return false;seen.add(k);return true})
      this.root.add(steam(u,[...mouth.map(c=>({at:at(c.o.mouth[0],c.o.mouth[1],c.o.mouth[2]+.1),rise:2.6,size:.55,puffs:7,pace:.7,power:.30,ink:0xfff6e4})),...Array.from({length:7-mouth.length},()=>({at:at(50,-62,-90),rise:1,size:.1,puffs:1}))].slice(0,7),'Air of the tubes',this.air))
      // -------------------------------------------------------- what he wears
      {
         const w=.105,h=.135,f=flatOn(o(0,0,0),o(-1,0,0),Y,o(0,0,-1))
         this.faces=([0,1,2,3] as const).map(m=>{const q=new Smith(1021);q.solid(o(0,0,0),X,Y,Z,w,h,.010,m?0xf6ecd2:0xe9dcb8);if(m){const e=new Smith(1022);mark(e,m,(a,b,c)=>f(a,b,c+.010),.078);const k=q.mesh(plain,'Label');k.add(e.mesh(plain,'Its picture'));this.tag.add(k);return k}const k=q.mesh(plain,'Empty label');this.tag.add(k);return k})
         const s=new Carpenter(1023,6);s.cord(o(0,h*.8,-.012),o(.03,h+.13,.03),.007,rose,.01);this.tag.add(s.mesh(plain,'Its string'))
         this.tag.name='Label on his back'
      }
   }
   private set(m:T.InstancedMesh,i:number){this.pose.updateMatrix();m.setMatrixAt(i,this.pose.matrix)}
   render(t:number){
      const {run,pose,p,d}=this,w=run.trail.tower,dt=clamp(t-this.was,0,.05);this.was=t
      const {sees}=this.g
      // The tag shows what is written on him, as long as that matters.
      const worn=w.label>0||w.labelled<.7
      this.tag.visible=worn
      if(worn){this.faces.forEach((m,i)=>{m.visible=i===w.label});const k=w.label?1+.75*Math.exp(-w.labelled*7)*Math.cos(w.labelled*20):Math.max(.01,1-w.labelled/.6);this.tag.scale.setScalar(Math.max(.01,k));this.tag.rotation.z=.10*Math.sin(t*2.3)+.05*Math.sin(run.hero.stride*6)}
      for(const l of this.leaves){const {i,s,w:wide}=l.userData as {i:number;s:number;w:number};l.position.x=50+s*(wide+wide*1.86*smooth(0,1,w.doors[i].open));l.visible=sees.tower||sees.inner||sees.outer}
      this.root.visible=sees.tower||w.doors.some(q=>q.open>0)||sees.outer&&this.g.camera.position.y>34&&this.g.camera.position.z>18||sees.inner
      const on=sees.tower
      for(const c of this.root.children)if(!this.leaves.includes(c as T.Group))c.visible=on
      this.room.ring.visible=on
      if(!on)return
      // ------------------------------------------------- the ring and its kin
      this.room.ring.rotation.y=-w.turned
      for(const q of this.room.spinners)q.node.rotation.z=-w.trays.run*q.speed
      w.stamps.heads.forEach((e,i)=>{const {node,low}=this.heads[i],shake=e.struck<.3?.04*Math.sin(e.struck*70)*(1-e.struck/.3):0,ready=w.stamps.live(e.o);node.position.y=low+travel*e.high+Math.max(0,shake)+(e.high>.98&&ready&&e.o.beat===undefined?.05*Math.sin(t*2.6+i):0)
         const s=e.struck<.18?1-.10*Math.sin(e.struck/.18*Math.PI):1;node.scale.set(1/Math.sqrt(s),s,1/Math.sqrt(s))})
      w.stamps.doors.forEach((e,i)=>{
         const {hinges}=this.doors[i],f=smooth(0,1,e.open),no=e.shake<.6?.10*Math.sin(e.shake*34)*(1-e.shake/.6):0
         if(hinges.length>1)hinges.forEach((h,k)=>{h.rotation.y=(k?1:-1)*(1.72*f+no*.4)})
         // It lifts the way he goes, and claps to behind him.
         else hinges[0].rotation.x=-1.72*f+no
      })
      // ----------------------------------------------------------- the trays
      w.trays.list.forEach((b,i)=>{pose.position.set((b.x0+b.x1)/2,b.y1,-(b.n0+b.n1)/2);pose.rotation.set(0,0,0);pose.scale.setScalar(1);this.set(this.trays,i)})
      this.trays.instanceMatrix.needsUpdate=true
      {
         const {off:R,low,high,x,n}=spine,rise=high-low,whole=2*rise+TAU*R,k=this.links.count,step=whole/k
         for(let i=0;i<k;i++){
            let s=(w.trays.run+i*step)%whole
            pose.scale.setScalar(1)
            if(s<rise){pose.position.set(x+R,low+s,-n);pose.rotation.set(0,0,0)}
            else if((s-=rise)<Math.PI*R){const a=s/R;pose.position.set(x+R*Math.cos(a),high+R*Math.sin(a),-n);pose.rotation.set(0,0,a)}
            else if((s-=Math.PI*R)<rise){pose.position.set(x-R,high-s,-n);pose.rotation.set(0,0,Math.PI)}
            else{const a=(s-rise)/R;pose.position.set(x-R*Math.cos(a),low-R*Math.sin(a),-n);pose.rotation.set(0,0,Math.PI+a)}
            this.set(this.links,i)
         }
         this.links.instanceMatrix.needsUpdate=true
      }
      // -------------------------------------------------------- the presents
      w.parcels.list.forEach((q,i)=>{
         const {root,sides,lid,bow,string,top,knot}=this.gifts[i],a=q.age,open=a>=0
         root.position.set(q.x,q.y,-q.n);root.rotation.set(open?0:.03*Math.sin(t*1.3+i),0,open?0:.03*Math.cos(t*1.1+i*2))
         sides.forEach((s,k)=>{const f=open?clamp((a-.06-k*.05)/(unfold-.2)):0,b=f>=1?1+.10*Math.exp(-(a-unfold)*5)*Math.sin((a-unfold)*18):f*f;s.rotation.x=-Math.PI/2*(1-b)})
         // The lid goes up in the air, turns over twice and sails away.
         lid.visible=!open||a<2.4
         if(open){lid.position.set(a*2.2,2*packed+a*7.5-5.4*a*a,-a*1.4);lid.rotation.set(a*4.2,a*2.6,a*1.9);lid.scale.setScalar(smooth(2.4,1.6,a))}else{lid.position.set(0,2*packed,0);lid.rotation.set(0,0,0);lid.scale.setScalar(1)}
         bow.rotation.y=.12*Math.sin(t*1.9+i);const near=run.hero.p.distanceToSquared(root.position)<60;bow.scale.setScalar(1+.07*Math.sin(t*4+i)*Number(near&&!open))
         // From the knot up to where it has always been tied.
         p.set(0,knot,0).applyEuler(root.rotation).add(root.position);d.set(q.o.x,top,-q.o.n).sub(p);string.position.copy(p);string.scale.set(1,d.length(),1);string.quaternion.setFromUnitVectors(Y,d.normalize())
      })
      // ---------------------------------------------- letters that still travel
      for(const o of this.room.round)o.render(this.g.camera.position,run.hero.p,!!w.tubes.ride,dt)
      let k=0
      for(const m of this.mail){
         const live=w.tubes.live(m.c.o)&&(m.c.o.id!=='returns');if(!live)continue
         m.at+=m.v*dt;if(m.at>m.c.long)m.at-=m.c.long
         m.c.point(m.at,p);m.c.along(m.at,d)
         pose.position.copy(p).addScaledVector(Y,.24*Math.sin(m.spin+t*1.7));pose.rotation.set(m.spin+t*2.2,Math.atan2(d.x,d.z)+.8*Math.sin(t*1.9+m.spin),.6*Math.sin(t*2.7+m.spin));pose.scale.setScalar(smooth(0,1.2,m.at)*smooth(m.c.long,m.c.long-1.2,m.at)*.9+.01)
         this.set(this.letters,k++)
      }
      this.letters.count=k;this.letters.instanceMatrix.needsUpdate=true
      for(let i=0;i<4;i++){const f=((t*.55+i/4)%1),y=drip.from-.5-9.8*1.1*f*f*1.25;pose.position.copy(at(drip.x,drip.n,Math.max(drip.y,y)));pose.rotation.set(0,0,0);pose.scale.setScalar(y<drip.y?.001:Math.min(1,f*9)*1.3);this.set(this.drops,i)}
      this.drops.instanceMatrix.needsUpdate=true
      ;(['airA','airB','airC'] as const).forEach((q,i)=>{const {value:v}=this.bulbs[i],age=w.age(q);this.bulbs[i].value=damp(v,age>=0?1.35+.9*Math.exp(-age*1.2)+.12*Math.sin(t*2+i):.05,5,dt)})
      const seen=new Set<string>();let j=0;for(const c of courses){const key=c.o.mouth.join();if(seen.has(key))continue;seen.add(key);this.air.value[j++]=courses.some(q=>q.o.mouth.join()===key&&w.tubes.live(q.o))?.55:0}
   }
}

