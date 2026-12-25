import * as T from 'three'
import {V,TAU,clamp,damp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import {sheer} from '../../src/render/shy'
import {lit} from '../../src/render/glow'
import {thornSword} from '../../src/cast/blade'
import {alley,anchors,cave,cellarY,chamber,cradle,gantryY,knot,lobby,plateHalf,plateRod,plates,raftHalf,raftHigh,side,sluice,tide,tunnel} from '../stage/plan'
import {Smith,at,brass,bronze,cream,dark,iron,rust,steel} from '../stage/smith'
import {barkOf,earthPaint,leafOf,thicket,undergrowth,Vines} from '../stage/vines'
import {teeth} from '../stage/wheels'
import {hung,vatR} from '../game/swings'
import {tetherAt} from '../game/tide'
import {bulbs,thorn} from '../game/spots'
import type {Run} from '../game/run'
import type {Foundry} from './foundry'
import {boardGear,inks} from './mill'
import type {Realm} from './realm'
import {embers,steam} from '../../src/render/steam'
import {Syrup} from './syrup'

// The lake under the hall, and everything over it that moves: the gate and
// the rafts, the basket, what swings, and above all the roots.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),hemp=0xc9a468,yellow=0xc8892b,red=0xa33a22,o=(x:number,y:number,z:number)=>new V(x,y,z)
const DOOR=0,CAGE=1,GATE=2
// How big a bud of roots is: round the thorn, and round the wheel.
const budR=1.42,fingers=12
export class DeepArt{
   readonly root=new T.Group()
   readonly syrup:Syrup
   private was=0
   private pose=new T.Object3D()
   private ropes:T.InstancedMesh;private strings=0
   private gate=new T.Group();private rafts:T.Group[];private basket=new T.Group();private plates:T.Group[];private vats:T.InstancedMesh;private jets:T.InstancedMesh
   private bridge=new T.Group();private sword:T.Group;private wheel=new T.Group()
   private pulse={value:1}
   private briars:Vines;private thick:Vines
   private hands:T.InstancedMesh[];private handLeaves:T.InstancedMesh[]
   private bulbs:{node:T.Group;leaves:T.Group[];heat:{value:number}}[]
   private flowers:T.InstancedMesh;private buds:ReturnType<typeof undergrowth>['buds']
   private shown=-1
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u}=g,{iron:metal,board}=realm.paint
      this.root.name='The Underworks'
      const add=<O extends T.Object3D>(q:O)=>{this.root.add(q);return q}
      const many=(geo:T.BufferGeometry,m:T.Material,n:number,name:string)=>{const i=new T.InstancedMesh(geo,m,n);i.name=name;i.frustumCulled=false;i.instanceMatrix.setUsage(T.DynamicDrawUsage);return add(i)}
      this.syrup=new Syrup(u,g.bank.lake as T.IUniform<T.Vector4>,g.bank.grate as T.IUniform)
      add(this.syrup.root)
      const cord=new Smith(2);cord.drum(o(0,0,0),o(0,1,0),1,0xffffff,{sides:6,caps:''})
      const twist=material(u,'float lay=fract((P.y+P.x*.6+P.z*.6)*9.);base=C*(.72+.42*smoothstep(.0,.5,lay)*smoothstep(1.,.5,lay));rough=.95;rim=.12;')
      twist.vertexShader=twist.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n')
      this.ropes=many(cord.geometry(),twist,56,'Ropes');this.ropes.instanceColor=new T.InstancedBufferAttribute(new Float32Array(56*3).fill(1),3)
      // ---------------------------------------------------- the sluice gate
      {
         const s=new Smith(801),b=new Smith(802),w=(sluice.n1-sluice.n0)/2+.1,h=9.2
         for(let i=0;i<9;i++)b.solid(o(0,(i+.5)*h/9,0),X,Y,Z,.11,h/18-.015,w,i%2?0x8a6a4a:0x7c5c40)
         for(const y of [.18,2.3,4.6,6.9,h-.18])s.solid(o(0,y,0),X,Y,Z,.17,.16,w+.03,steel);for(const z of [-w+.12,0,w-.12])s.solid(o(0,h/2,z),X,Y,Z,.15,h/2,.12,iron)
         s.solid(o(0,h+.12,0),X,Y,Z,.10,.16,.34,brass);s.drum(o(-.14,h+.26,0),o(.14,h+.26,0),.12,dark,{sides:10})
         this.gate.add(b.mesh(board,'Boards of the gate'),s.mesh(metal,'Iron of the gate'));this.gate.position.copy(at(cave.x0+.6,(sluice.n0+sluice.n1)/2,sluice.foot));add(this.gate)
      }
      // ------------------------------------------------------------- the rafts
      this.rafts=run.trail.deep.tide.rafts.map((q,i)=>{
         const node=new T.Group(),s=new Smith(810+i),b=new Smith(815+i),w=raftHalf
         for(let k=0;k<9;k++)b.solid(o(0,-.05,-w+(k+.5)*2*w/9),X,Y,Z,w-(k%3?0:.06),.05,w/9-.018,[0xb08650,0x9c7443,0xbb9159][(k+i)%3])
         for(const x of [-w+.5,w-.5])b.solid(o(x,-.17,0),X,Y,Z,.11,.075,w-.04,0x7c5c40)
         // Four casks under it, on their sides.
         for(const x of [-1.02,1.02])for(const z of [-1.05,1.05]){
            const c=o(x,-.55,z)
            b.drum(o(x-.86,-.55,z),o(x,-.55,z),.31,0xa8703a,{sides:14,top:.40});b.drum(o(x,-.55,z),o(x+.86,-.55,z),.40,0xa8703a,{sides:14,top:.31})
            for(const [d,r] of [[-.66,.345],[-.24,.392],[.24,.392],[.66,.345]] as const)s.drum(c.clone().add(o(d-.045,0,0)),c.clone().add(o(d+.045,0,0)),r+.012,dark,{sides:14,caps:''})
         }
         for(const x of [-1,1])for(const z of [-1,1]){s.solid(o(x*(w-.10),-.02,z*(w-.10)),X,Y,Z,.12,.055,.12,iron);s.drum(o(x*(w-.10),.03,z*(w-.10)),o(x*(w-.10),.12,z*(w-.10)),.045,brass,{sides:8})}
         node.add(b.mesh(board,'Raft'),s.mesh(metal,'Iron of the raft'));node.userData.home=q
         return add(node)
      })
      {
         // What they are tied to.
         const s=new Smith(820);{const x=(cradle.x0+cradle.x1)/2,n=cradle.n1+.45,y=cradle.low-.12;s.drum(at(x,n,y),at(x,n,y+.05),.20,steel,{sides:14});for(let k=0;k<10;k++){const a=k/10*TAU,e=(k+1)/10*TAU;s.beam(at(x+Math.cos(a)*.09,n,y+.13+Math.sin(a)*.09),at(x+Math.cos(e)*.09,n,y+.13+Math.sin(e)*.09),.03,.03,dark)}}for(const id of ['raftA','raftB','raftC']){const p=tetherAt(id);s.lathe(p.x,-p.z,[[.22,tide.causeway],[.22,tide.causeway+.06],[.08,tide.causeway+.12],[.07,tide.causeway+.46],[.12,tide.causeway+.50],[0,tide.causeway+.56]],steel,10)}
         for(const q of run.trail.deep.swings.spouts){s.lathe(q.x,q.n,[[.74,tide.causeway],[.74,tide.causeway+.07],[.60,tide.causeway+.10],[.56,tide.causeway+.03],[.1,tide.causeway+.02]],rust,18);for(let i=0;i<5;i++)s.box(q.x-.5+i*.25-.03,q.x-.5+i*.25+.03,q.n-.52,q.n+.52,tide.causeway+.03,tide.causeway+.07,dark)}
         add(s.mesh(metal,'Stakes and drains'))
      }
      // ------------------------------------------------------------ the basket
      {
         const s=new Smith(830),b=new Smith(831),w=(cradle.x1-cradle.x0)/2
         for(let k=0;k<7;k++)b.solid(o(-w+(k+.5)*2*w/7,-.06,0),X,Y,Z,w/7-.014,.06,w-.02,k%2?0xa67c49:0x8f6a40)
         for(const z of [-1,1])b.solid(o(0,-.17,z*(w-.3)),X,Y,Z,w-.05,.06,.10,0x6b4f38)
         // Willow, woven round three posts on either side.
         for(const x of [-1,1]){for(let j=0;j<4;j++)for(let k=0;k<6;k++){const z0=-w+.12+k*(2*w-.24)/6,z1=z0+(2*w-.24)/6,d=(k+j)%2?.045:-.045;b.beam(o(x*(w-.08)+d,.10+j*.17,z0-.03),o(x*(w-.08)-d,.10+j*.17,z1+.03),.05,.15,j%2?0xc39a5c:0xb0864a)}s.tube([o(x*(w-.08),.80,-w+.1),o(x*(w-.08),.80,w-.1)],.055,0x7a4a2c,{sides:8,caps:true})
            for(const z of [-1,0,1])s.drum(o(x*(w-.08),-.05,z*(w-.12)),o(x*(w-.08),z?2.3:.82,z*(w-.12)),.05,0x7a4a2c,{sides:8})}
         for(const z of [-1,1])s.tube([o(-w+.08,2.3,z*(w-.12)),o(0,2.62,z*(w-.12)*.4),o(w-.08,2.3,z*(w-.12))],.04,0x7a4a2c,{sides:7,turn:.5})
         s.drum(o(0,2.55,-.62),o(0,2.55,.62),.05,brass,{sides:10});s.drum(o(-.12,2.62,0),o(.12,2.62,0),.13,dark,{sides:12})
         this.basket.add(b.mesh(board,'Basket'),s.mesh(metal,'Frame of the basket'));add(this.basket)
      }
      // ------------------------------------------- vats, plates and hot syrup
      {
         const s=new Smith(840),r=vatR
         s.lathe(0,0,[[0,-.72],[r*.62,-.70],[r*.86,-.52],[r*.97,-.18],[r,.2],[r*.95,.58],[r*1.04,.60],[r*1.04,.74],[r*.90,.74],[r*.88,.56],[0,.54]],0x6b5a4c,24,y=>y>.57&&y<.76?bronze:y>.5?0xe2a030:0x6b5a4c)
         for(const y of [-.36,.24])s.lathe(0,0,[[r*(y<0?.93:1),y-.06],[r*1.04,y-.05],[r*1.04,y+.05],[r*(y<0?.97:1),y+.06]],bronze,24)
         for(const k of [-1,1]){s.drum(o(k*r*.98,.30,0),o(k*r*1.16,.30,0),.10,dark,{sides:10});s.beam(o(k*r*1.12,.30,0),o(0,1.42,0),.07,.07,iron)}
         s.drum(o(-.10,1.44,0),o(.10,1.44,0),.12,brass,{sides:12})
         // Over the rim it has run down, and set.
         const drip=rng(41);for(let i=0;i<7;i++){const a=i/7*TAU+drip(0,.7),l=drip(.18,.62),w=drip(.05,.10),x=Math.cos(a)*r*1.045,z=Math.sin(a)*r*1.045,line=[o(x*.94,.76,z*.94),o(x,.74,z),o(x*1.0,.74-l*.5,z*1.0),o(x*.975,.74-l,z*.975)];s.tube(line,w,0xc98a24,{sides:7,turn:.05,caps:true});s.lathe(x*.975,-z*.975,[[0,.74-l-w*1.5],[w*.9,.74-l-w*.9],[w*1.15,.74-l],[w*.8,.74-l+w]],0xd49a30,8)}
         this.vats=many(s.geometry(),metal,4,'Vats')
         const j=new Smith(841);j.lathe(0,0,[[.46,0],[.34,.04],[.27,.12],[.23,.3],[.215,.5],[.23,.66],[.28,.79],[.35,.88],[.40,.935],[.39,.965],[.32,.985],[.18,1],[0,1.005]],0xffffff,22)
         this.jets=many(j.geometry(),this.syrup.pour,3,'Hot syrup')
         this.plates=plates.map((q,i)=>{
            const node=new T.Group(),k=new Smith(850+i),w=plateHalf
            k.solid(o(0,-.06,0),X,Y,Z,w,.06,w,0x6d6a60);k.solid(o(0,-.17,0),X,Y,Z,w-.12,.06,w-.12,iron)
            for(const s of [-1,1]){k.solid(o(s*(w-.09),.004,0),X,Y,Z,.09,.008,w,yellow);k.solid(o(0,.004,s*(w-.09)),X,Y,Z,w-.18,.008,.09,yellow);for(const z of [-1,1])k.drum(o(s*(w-.12),0,z*(w-.12)),o(s*(w-.12),.16,z*(w-.12)),.07,brass,{sides:10})}
            // The post on the first one, where the second one is tied up.
            if(!i)k.lathe(-.9,-.9,[[.13,0],[.13,.05],[.07,.09],[.06,.92],[.12,.97],[0,1.02]],steel,10)
            node.add(k.mesh(metal,q.id==='swingA'?'First plate':'Second plate'))
            return add(node)
         })
      }
      // ------------------------------------------------------- the drawbridge
      {
         const s=new Smith(860),b=new Smith(861),l=chamber.x1-chamber.brink+.1,w=(tunnel.n1-tunnel.n0)/2-.32
         for(let k=0;k<13;k++)b.solid(o(-(k+.5)*l/13,.10,0),X,Y,Z,l/26-.014,.055,w,k%2?0x9a7446:0x84623d)
         for(const z of [-1,1]){s.solid(o(-l/2,.02,z*(w-.12)),X,Y,Z,l/2,.13,.10,steel);s.solid(o(-l/2,.165,z*(w-.05)),X,Y,Z,l/2,.012,.05,yellow)}
         for(const x of [.4,l*.5,l-.3])s.solid(o(-x,-.02,0),X,Y,Z,.09,.10,w,iron)
         s.drum(o(0,0,-w-.2),o(0,0,w+.2),.13,bronze,{sides:12});for(const z of [-1,1])s.drum(o(-l+.5,.16,z*(w-.4)),o(-l+.5,.26,z*(w-.4)),.09,brass,{sides:10})
         this.bridge.add(b.mesh(board,'Bridge'),s.mesh(metal,'Iron of the bridge'));this.bridge.position.copy(at(chamber.x1-.08,(tunnel.n0+tunnel.n1)/2,cellarY-.13));add(this.bridge)
      }
      // ------------------------------------------------------------- the roots
      const bark=barkOf(u,this.pulse),leaf=leafOf(u),dead=barkOf(u,{value:.12}),slack=barkOf(u,this.pulse,sheer),frond=leafOf(u,sheer)
      const {vines,buds}=undergrowth();this.buds=buds;add(vines.build(slack,frond).root)
      const b=this.briars=new Vines('Briars')
      thicket(b,at(60.9,side.n0-.35,cellarY),at(60.9,side.n1+.35,cellarY),3.5,DOOR,1)
      thicket(b,at(47.15,lobby.n1+.5,cellarY),at(52.85,lobby.n1+.5,cellarY),4.0,GATE,2,{many:19})
      for(const [i,[a,e]] of ([[at(64.1,-14.1,0),at(66.7,-14.1,0)],[at(64.1,-11.5,0),at(66.7,-11.5,0)],[at(64.2,-14,0),at(64.2,-11.6,0)],[at(66.6,-14,0),at(66.6,-11.6,0)]] as const).entries())thicket(b,a.clone().setY(cellarY),e.clone().setY(cellarY),1.9,CAGE,3+i,{many:7,deep:.16,thick:.055})
      add(b.build(dead,leaf).root)
      // Three roots as thick as an arm, of three strands each, from the knot to
      // where they have caught hold.
      const thick=this.thick=new Vines('Three thick roots'),ways:V[][]=[
         [at(84,5.3,7.4),at(82,7.4,9),at(76,11.4,9.7),at(68,16,9.7),at(59,19.6,9.5),at(50,20.6,9.4),at(42.4,22.2,9.2),at(38.4,24,8.4)],
         [at(84,5.3,7.4),at(86,7.6,9),at(91,12.4,9.7),at(97,17.4,9.4),at(102,21.4,8.6)],
         [at(84,5.3,7.4),at(81,3.6,9),at(75,0,9.4),at(68,-2.4,8.8),at(62.6,-3.7,8.2),at(60.4,-4,7.8)]
      ]
      anchors.forEach((q,i)=>{
         const way=ways[i],end=way[way.length-1],from=Math.atan2(end.z+q.n,end.x-q.x)
         // Twice round the bollard, and then it is stuck to the floor.
         const line=[...way];for(let k=1;k<=13;k++){const a=from+k/13*TAU*1.9,r=.44-.04*k/13;line.push(new V(q.x+Math.cos(a)*r,mix(7.75,gantryY+.42,k/13),-q.n+Math.sin(a)*r))}
         const curve=new T.CatmullRomCurve3(line,false,'centripetal'),n=line.length*3,tan=new V(),nor=new V(),bi=new V()
         for(let s=0;s<3;s++){
            const strand:V[]=[]
            for(let k=0;k<=n;k++){const f=k/n,c=curve.getPoint(f);curve.getTangent(f,tan);nor.crossVectors(tan,up).normalize();bi.crossVectors(tan,nor);const a=s/3*TAU+f*(i===0?34:22),w=mix(.17,.085,f);strand.push(c.addScaledVector(nor,Math.cos(a)*w).addScaledVector(bi,Math.sin(a)*w))}
            thick.stem(strand,{r0:.165,r1:.085,sides:6,steps:2,ink:s===1?0x6f7440:0x6b5138,leaves:i===0?16:10,thorns:i===0?16:11,split:'end',group:i*3+s,seed:300+i*10+s})
         }
      })
      add(thick.build(slack,frond).root)
      // A finger of a bud. It begins at the origin, goes round a ball, and its
      // tip is over the middle again.
      {
         // One goes round to the left and one to the right, and so they hold on to
         // each other like a basket.
         const made=[-1,1].map(way=>{
         const d=new Draft(),l=new Draft(),line:V[]=[],r=rng(77+way)
         for(let k=0;k<=10;k++){const a=k/10*2.86,b=way*(1.15*(k/10)**1.3+.10*Math.sin(k*1.7)),w=Math.sin(a)*budR*(1+.07*Math.sin(k*2.1+way)+(way>0?.05:-.05));line.push(o(w*Math.cos(b),budR*(1-Math.cos(a)),w*Math.sin(b)))}
         const curve=new T.CatmullRomCurve3(line)
         sweep(d,line.map((p,k)=>ring(p,mix(way>0?.19:.14,.03,(k/10)**.8))),new T.Color(way>0?0x6b5138:0x66683a),{sides:7,divisions:30,bend:1,offset:.3,ribs:(a,v)=>1+.14*Math.sin(3*a+v*13)})
         for(let k=0;k<7;k++){const f=.12+k*.12,c=curve.getPoint(f),t=curve.getTangent(f),q=new V().crossVectors(t,Z).normalize().multiplyScalar(k%2?1:-1).addScaledVector(Z,r(-.8,.8)).normalize(),w=mix(.20,.035,f**.8);sweep(d,[ring(c.clone().addScaledVector(q,w*.7),w*.42),ring(c.clone().addScaledVector(q,w+.13).addScaledVector(t,.07),.004)],new T.Color(0xb98a5a),{sides:5,divisions:2})}
         for(let k=0;k<5;k++){const f=.2+k*.16,c=curve.getPoint(f),t=curve.getTangent(f),e=k%2?1:-1;petal(l,c,c.clone().addScaledVector(Z,.34*e).addScaledVector(t,.12),t.clone().multiplyScalar(.085),k%2?0x79a552:0x5f8f45,o(0,.05,0))}
         return [many(d.geometry(),bark,fingers,'Fingers of the roots'),many(l.geometry(),leaf,fingers,'Their leaves')] as const
         })
         this.hands=made.map(m=>m[0]);this.handLeaves=made.map(m=>m[1])
         // What holds the knot up.
         const stem=new Vines('Stem of the knot');for(let s=0;s<4;s++){const q:V[]=[];for(let k=0;k<=8;k++){const f=k/8,a=s/4*TAU+f*5.4,w=mix(.12,.62,f**2.2);q.push(o(Math.cos(a)*w,f*4.4,Math.sin(a)*w))}stem.stem(q,{r0:.17,r1:.24,sides:7,steps:4,ink:s%2?0x66603a:0x6b5138,leaves:4,seed:400+s})}
         stem.build(bark,leaf);this.wheel.add(stem.root);stem.root.name='Stem of the knot'
      }
      const cog=boardGear(teeth.F,inks.F).mesh(metal,'The fourth wheel');cog.name='The fourth wheel';this.wheel.userData.cog=cog;add(cog);add(this.wheel)
      // Three buds of glass on the walls of the chamber.
      this.bulbs=bulbs.map((_,i)=>{
         const node=new T.Group(),heat={value:0},s=new Smith(870+i),d=new Draft(),leaves:T.Group[]=[]
         s.lathe(0,0,[[0,-.40],[.17,-.36],[.32,-.20],[.38,.02],[.32,.24],[.18,.38],[0,.42]],0xe9e27a,20)
         node.add(s.mesh(lit(u,heat,'base=C*mix(.34,.8,min(1.,heat));add=C*vec3(1.,.95,.62)*heat;rim=.5;spice=0.;'),'Glowing bud'))
         for(let k=0;k<6;k++){const a=k/6*TAU,q=o(Math.cos(a),0,Math.sin(a));petal(d,q.clone().multiplyScalar(.10).setY(.44),q.clone().multiplyScalar(.42).setY(-.02),o(-q.z,0,q.x).multiplyScalar(.13),k%2?0x5b8a3c:0x7aa24a,q.clone().multiplyScalar(.12))}
         sweep(d,[ring(o(0,.36,0),.09),ring(o(0,.55,0),.06),ring(o(.05,.9,0),.05)],new T.Color(0x5d6b3a),{sides:7,divisions:4})
         node.add(d.mesh(leaf,'Cup of the bud'))
         if(i===2)for(let k=0;k<5;k++){
            const g2=new T.Group(),p=new Draft(),a=k/5*TAU
            petal(p,o(0,0,0),o(0,1.02,.06),o(.36,0,0),k%2?0xd2824a:0xc56a3e,o(0,0,.36));g2.add(p.mesh(leaf,'Petal'));g2.rotation.order='YXZ';g2.rotation.y=a;g2.position.y=-.46;node.add(g2);leaves.push(g2)
         }
         node.position.copy(bulbs[i]);add(node)
         return {node,leaves,heat}
      })
      {
         const d=new Draft(),rings=7,sides=40,p=new V()
         for(let j=0;j<=rings;j++)for(let i=0;i<=sides;i++){const g2=i/sides*TAU,q=j/rings,w=2.3*q*(1+.12*Math.sin(g2*3+1)+.06*Math.sin(g2*7)+.03*Math.sin(g2*13));d.point(p.set(thorn.x+Math.cos(g2)*w,cellarY+.006+.26*(1-q*q)*(1+.25*Math.sin(g2*5+q*6)*q),thorn.z+Math.sin(g2)*w),new T.Color(0x7a5c3f),i/sides,q,1-q**6,0,0)}
         d.join(0,sides,rings,true);add(d.mesh(material(u,earthPaint),'Earth round the thorn'))
      }
      // The thorn, head down in the earth.
      this.sword=thornSword(u);this.sword.name='Thorn in the ground';this.sword.scale.setScalar(1.75);this.sword.rotation.set(Math.PI-.10,.5,.08);this.sword.position.copy(thorn).add(o(.02,1.36,0));add(this.sword)
      // ------------------------------------------- flowers, where it hurt before
      {
         const d=new Draft()
         for(let k=0;k<5;k++){const a=k/5*TAU,q=o(Math.cos(a),0,Math.sin(a));petal(d,q.clone().multiplyScalar(.02).setY(.02),q.clone().multiplyScalar(.27).setY(.10),o(-q.z,0,q.x).multiplyScalar(.10),0xf6c6cf,o(0,.05,0))}
         const c=new Smith(3);c.lathe(0,0,[[0,.09],[.045,.08],[.05,.05],[.02,.02]],0xf4c648,8)
         for(let i=0;i<c.count;i++)d.point(new V().fromArray(c.p,i*3),new T.Color().fromArray(c.c,i*3),0,.5,1);for(let i=0;i<c.faces.length;i+=3)d.triangle(c.faces[i]+d.count-c.count,c.faces[i+1]+d.count-c.count,c.faces[i+2]+d.count-c.count)
         const m=material(u,'thin=.5;rim=.3;rough=.9;ao=1.;base*=.92+.2*texture(randomField,P.xz*.7).r;add=base*.16;')
         this.flowers=many(d.geometry(),m,buds.length+fingers*2,'Blossom')
      }
      // Warm air over the lake, and sparks of light in it.
      add(steam(u,[[34,2,3],[48,9,3.4],[66,11,3.6],[72,20,3],[96,18,3.4],[40,18,3],[60,1,2.8]].map(([x,n,s])=>({at:at(x,n,.2),rise:5,size:s,drift:o(1.4,0,.8),puffs:7,pace:.045,power:.17,ink:0xe9b965})),'Mist over the lake'))
      add(embers(u,[[34,4],[50,8],[64,12],[78,14],[98,18]].map(([x,n])=>({at:at(x,n,.1),wide:9,high:5,many:12}))))
      for(const q of this.root.children)q.userData.noShade=true
      void cream;void red;void damp
   }
   // A rope from here to there. Whoever draws none hides it.
   private line(a:V,b:V,r=.05,ink=hemp){
      const {pose,ropes}=this,i=this.strings++
      if(i>=ropes.instanceMatrix.count)return
      pose.position.copy(a);this.d.subVectors(b,a);const l=this.d.length();pose.quaternion.setFromUnitVectors(Y,this.d.multiplyScalar(1/Math.max(.001,l)));pose.scale.set(r,Math.max(.001,l),r);pose.updateMatrix();ropes.setMatrixAt(i,pose.matrix);ropes.setColorAt(i,this.c.set(ink))
   }
   // One that hangs through.
   private slack(a:V,b:V,drop:number,r=.05,ink=hemp){let last=a;for(let k=1;k<=5;k++){const f=k/5,p=this.s[k-1].lerpVectors(a,b,f);p.y-=4*drop*f*(1-f);this.line(last,p,r,ink);last=p}}
   private d=new V();private c=new T.Color();private s=Array.from({length:6},()=>new V())
   render(t:number){
      const {run,g,pose}=this,{deep}=run.trail,{roots,swings,cradle:lift,tide:sea}=deep,dt=clamp(t-this.was,0,.05);this.was=t
      const lake=g.bank.lake.value as T.Vector4
      lake.x=sea.level;lake.y=1+.10*Math.sin(t*.7);lake.z=roots.bloom
      this.root.visible=g.sees.deep
      if(!this.root.visible)return
      this.syrup.render(sea.level,sea.gate,dt)
      this.strings=0
      // ------------------------------------------------------------- the gate
      const gate=this.gate.position;gate.y=sluice.foot+sea.gate*7+(sea.gate>0&&sea.gate<1&&sea.up?.02*Math.sin(t*50):0)
      const top=gate.y+9.46,q=(sluice.n0+sluice.n1)/2,x=cave.x0+.6,wheel=at(x,q,8.6),turn=at(x+.1,-.6,8.52),tie=at(sluice.rope.x,sluice.rope.n,cellarY+.56)
      if(top<8.5)this.line(at(x,q,top),wheel,.055)
      if(sea.up){this.line(wheel,turn,.055);this.line(turn,tie,.055)}
      else{
         const c=sea.cut;this.line(wheel,turn,.055)
         // Cut through, its end flies up and dangles.
         if(c<9){const l=mix(6,1.6,smooth(0,.35,c));this.slack(turn,at(x+.3+.9*Math.sin(c*7)*Math.exp(-c*1.4),-.6+.5*Math.cos(c*6)*Math.exp(-c*1.3),8.4-l),0,.05)}
         else this.line(turn,at(x+.2,-.6,6.9),.05)
      }
      // ------------------------------------------------------------- the rafts
      this.rafts.forEach((node,i)=>{
         const b=sea.rafts[i],free=deep.has(b.id),swim=free?clamp((b.y1-tide.low-.5)*2):0,h=run.hero.p,on=sea.on(b)
         node.position.set((b.x0+b.x1)/2,b.y1,-(b.n0+b.n1)/2)
         node.rotation.z=damp(node.rotation.z,swim*(.012*Math.sin(b.bob*1.1+i)-(on?(h.x-node.position.x)*.018:0)),5,dt);node.rotation.x=damp(node.rotation.x,swim*(.012*Math.cos(b.bob*.9+i)+(on?(h.z-node.position.z)*.018:0)),5,dt)
         if(!free){const p=tetherAt(b.id,this.p1);this.slack(this.p2.set(b.x1-.1,b.y1-.02,p.z),this.p3.copy(p).setY(tide.causeway+.48),.05,.05)}
      })
      // ------------------------------------------- the basket and its vat
      {
         const cx=(cradle.x0+cradle.x1)/2,cn=(cradle.n0+cradle.n1)/2,y=lift.y1,roof=cave.top-1.15,v=cradle.vat,loose=deep.has('basket')
         this.basket.position.copy(at(cx,cn,y))
         const shake=lift.shot<9&&!loose?0:Math.exp(-Math.max(0,lift.shot-1)*2)*Math.sin(t*24)*.012;this.basket.rotation.z=shake
         const dir=this.d2.set(v.x-cx,0,cn-v.n).normalize(),a=this.p1.set(cx,roof,-cn).addScaledVector(dir,-.43),e=this.p2.set(v.x,roof,-v.n).addScaledVector(dir,.43)
         this.line(this.p3.set(cx,y+2.62,-cn),a,.05);this.line(this.p4.copy(a).setY(roof+.42).addScaledVector(dir,.43),this.p5.copy(e).setY(roof+.42).addScaledVector(dir,-.43),.05);this.line(this.p6.set(v.x,lift.vat+1.44,-v.n),e,.05)
         // Until it is cut a second rope holds the basket to a ring.
         if(!loose)this.line(this.p3.set(cx,y+2.45,-(cn+.6)),this.p4.set(cx,cradle.low-.06,-(cradle.n1+.45)),.06)
         pose.rotation.set(0,.6,0);pose.position.set(v.x,lift.vat,-v.n);pose.scale.setScalar(1);pose.updateMatrix();this.vats.setMatrixAt(3,pose.matrix)
      }
      // ----------------------------------------------------- vats that swing
      const roof=cave.top-.5
      swings.vats.forEach((b,i)=>{
         const mid=(alley.n0+alley.n1)/2,lean=Math.atan2(b.n-mid,roof-b.y)
         pose.position.set(b.x,b.y,-b.n);pose.rotation.set(lean,Math.PI/2*0,0);pose.scale.setScalar(1);pose.updateMatrix();this.vats.setMatrixAt(i,pose.matrix)
         this.line(this.p1.set(b.x,b.y+Math.cos(lean)*1.44,-b.n+Math.sin(lean)*1.44),this.p2.set(b.x,roof+.2,-mid),.055,dark)
      })
      this.vats.instanceMatrix.needsUpdate=true
      swings.plates.forEach((b,i)=>{
         const node=this.plates[i],o_=plates[i],w=plateHalf-.12,pivot=this.p1.set(o_.x,deep.has(b.id)?gantryY+plateRod:hung+.62,-o_.n)
         node.position.set(b.x,b.y1,-b.n)
         for(const sx of [-1,1])for(const sz of [-1,1])this.line(this.p2.set(b.x+sx*w,b.y1+.1,-b.n+sz*w),pivot,.035,dark)
         if(!deep.has(b.id))this.line(this.p2.set(b.x+(i?-.4:.3),b.y1,-b.n-(i?.4:.9)),i?this.p3.set(swings.plates[0].x-.9,swings.plates[0].y1+.95,-(swings.plates[0].n-.9)):this.p3.copy(at(68.9,22.1,gantryY+.95)),.05)
      })
      let jets=0
      for(const s of swings.spouts)if(s.on>.01){pose.rotation.set(0,s.x,0);pose.position.copy(at(s.x,s.n,tide.causeway+.02));pose.scale.set(.6+.5*s.on,3.1*s.on*(1+.06*Math.sin(t*23+s.x)),.6+.5*s.on);pose.updateMatrix();this.jets.setMatrixAt(jets++,pose.matrix)}
      this.jets.count=jets;this.jets.instanceMatrix.needsUpdate=true
      // ------------------------------------------------------- the drawbridge
      {
         const k=deep.age('tunnel'),l=chamber.x1-chamber.brink
         const f=k<0?0:Math.min(1,(k/.95)**2.3),bounce=k>.95?.07*Math.abs(Math.sin((k-.95)*8))*Math.exp(-(k-.95)*3.6):0
         this.bridge.rotation.z=-(Math.PI/2)*(1-f)-bounce
         if(k<0)for(const z of [-1.2,1.2]){const c=this.bridge.position;this.line(this.p1.set(c.x+.12,cellarY+3.7,c.z+z),this.p2.set(chamber.x1+1.5,cellarY+.05,c.z+z),.06)}
         void l
      }
      // ------------------------------------------------------------- the roots
      this.pulse.value=mix(1,.35,roots.bloom)
      for(const [i,id] of [[DOOR,'doorCut'],[CAGE,'cageCut'],[GATE,'gateCut']] as const)this.briars.retreat(i,i===DOOR&&!deep.armed?1:deep.age(id)<0?0:smooth(0,.85,deep.age(id)))
      this.briars.root.visible=!this.briars.gone(DOOR,CAGE,GATE)
      anchors.forEach((_,i)=>{for(let s=0;s<3;s++)this.thick.retreat(i*3+s,roots.strands[i]>s?smooth(0,s===2?1.5:1.1,s===roots.strands[i]-1?roots.cutAge[i]:9):0)})
      this.thick.root.visible=!!roots.left||roots.cutAge.some(a=>a<2)
      // The knot hangs from its stem, and trembles whenever something is cut.
      const fresh=Math.min(...roots.cutAge),shiver=Math.exp(-fresh*2.2)*Math.sin(fresh*31)*.05,open=smooth(0,.62,roots.bloom),drop=.32*(3-roots.left),hinge=this.p1.set(knot.x+shiver,knot.y+budR-drop*(1-open*.6),-knot.n)
      this.wheel.position.copy(hinge)
      let n=0
      for(let k=0;k<fingers;k++){
         const a=k/fingers*TAU+.2,sway=.03*Math.sin(t*.9+k*2.3)
         // Down from the vault, and round the wheel.
         pose.position.copy(hinge);this.e.set(0,a,Math.PI-(1.36+.16*Math.sin(k*2.4))*open+sway+.10*(1-roots.left/3)*(1-open),'YXZ');pose.quaternion.setFromEuler(this.e);pose.scale.setScalar(1);pose.updateMatrix();this.put(n++)
      }
      const wide=roots.open
      for(let k=0;k<fingers;k++){
         const a=k/fingers*TAU+.5,sway=.02*Math.sin(t*1.1+k*1.9)
         pose.position.copy(thorn).y+=.05;this.e.set(0,a,-(1.30+.10*Math.sin(k*3.1))*wide+sway,'YXZ');pose.quaternion.setFromEuler(this.e);pose.scale.setScalar(.78);pose.updateMatrix();this.put(n++)
      }
      for(const m of [...this.hands,...this.handLeaves])m.instanceMatrix.needsUpdate=true
      const cog=this.wheel.userData.cog as T.Mesh;cog.visible=!deep.has('wheelF')
      if(cog.visible){
         const y=roots.height;cog.position.set(knot.x+shiver*.6,y,-knot.n);cog.scale.setScalar(1.7);cog.rotation.set(0,Math.PI/2+.4*Math.sin(t*.4)+t*.3*roots.bloom,t*.12)
         this.line(this.p2.set(hinge.x,hinge.y-.1,hinge.z),this.p3.set(cog.position.x,y+.80,cog.position.z),.045,0x66703a)
      }
      this.sword.visible=!deep.armed
      this.bulbs.forEach((b,i)=>{
         const p=roots.bulb(i,this.p2),k=roots.shaken[i],shake=Math.sin(k*22)*Math.exp(-k*4)*.3
         b.node.position.copy(p);b.node.rotation.set(i===1?0:shake*.6,0,shake+(i===1?.28*Math.sin(t*TAU/4.6+1.57):0))
         const last=roots.glow[i],warn=last>0&&last<1.8&&!deep.has('rootsOpen')?.55+.45*Math.sin(t*16):1,aimed=run.trail.aim?.bell===run.book.get('bulb'+i)
         b.heat.value=damp(b.heat.value,last>0?1.9*warn:aimed?.75+.35*Math.sin(t*9):.24+.10*Math.sin(t*1.7+i),12,dt)
         b.leaves.forEach(l=>l.rotation.x=mix(.02,1.15,roots.petals))
         // The one in the middle swings on a tendril from the vault.
         if(i===1){const c=this.p3.set(bulbs[1].x,8.15,bulbs[1].z);this.line(this.p4.copy(p).add(this.d2.set(.05,.86,0)),c,.05,0x5d6b3a)}
         else{const w=i?this.p3.set(p.x,p.y+.9,-chamber.n0+.1):this.p3.set(chamber.x0-.1,p.y+.9,p.z);this.line(this.p4.copy(p).add(this.d2.set(.05,.86,0)),w,.06,0x5d6b3a)}
      })
      // ----------------------------------------------------------- the blossom
      if(Math.abs(roots.bloom-this.shown)>1e-4){
         this.shown=roots.bloom
         let f=0
         const y=this.p2,flower=(p:V,out:V,late:number,size:number)=>{const s=smooth(late*.55+.10,late*.55+.45,roots.bloom)*size;if(s<.01)return;pose.position.copy(p);pose.quaternion.setFromUnitVectors(Y,out);pose.scale.setScalar(s);pose.updateMatrix();this.flowers.setMatrixAt(f++,pose.matrix)}
         this.buds.forEach((b,i)=>flower(b.at,b.out,b.late,1.3+.7*((i*.618)%1)))
         for(let k=0;k<fingers;k++){const a=k/fingers*TAU+.2,l=Math.PI-1.36-.16*Math.sin(k*2.4)
            for(const [s,r] of [[2.45,1.5],[1.5,1.1]] as const){y.set(Math.sin(s)*budR,budR*(1-Math.cos(s)),0).applyEuler(this.e.set(0,a,l,'YXZ')).add(hinge);flower(y.clone(),new V(Math.cos(a)*.5,-.8,-Math.sin(a)*.5).normalize(),.05,r)}}
         this.flowers.count=f;this.flowers.instanceMatrix.needsUpdate=true
      }
      this.ropes.count=Math.min(this.strings,this.ropes.instanceMatrix.count);this.ropes.instanceMatrix.needsUpdate=true;this.ropes.instanceColor!.needsUpdate=true
   }
   private put(i:number){this.hands[i%2].setMatrixAt(i>>1,this.pose.matrix);this.handLeaves[i%2].setMatrixAt(i>>1,this.pose.matrix)}
   private p1=new V();private p2=new V();private p3=new V();private p4=new V();private p5=new V();private p6=new V();private d2=new V();private e=new T.Euler()
}
void raftHigh
