import * as T from 'three'
import type {Sfx} from '../../../src/audio/audio'
import {loft} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {plate,unseen} from '../environment/plate'
import {V,TAU,clamp,damp,mix,noise,rng,smooth} from '../math'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Orders,Player} from './player'
import type {Site} from './site'

// A vat full of fruit, and two feet. A ring of light closes round the middle in
// time; when it turns gold it is time to jump, and when it has closed he ought
// to land. Every landing in time treads out a little more, and nothing is lost
// by one that is not: it only does not help.
export interface Vat{
   id:string
   /** On the ground, in the middle. */
   at:V
   radius?:number
   /** So many landings in time fill the barrel. */
   need:number
   /** Seconds from one landing to the next. */
   beat?:number
   /** Where the juice runs to, from the middle. */
   spout:V
   /** The song in it, note by note. */
   tune?:readonly number[]
   fruit?:number;juice?:number;wood?:number
   full(first:boolean):void
   /** Something to say about how it goes. */
   word?(kind:'first'|'early'|'late'|'half'):void
}
interface Host{t:number;dirty:boolean;readonly hero:Player;readonly journal:{flags:Set<string>};cue(kind:Sfx,at:V,tone?:number,phrase?:number):void;readonly trail:{scene?:unknown}}
const high=.78,floor=.30
/** How long before he has to land he has to jump. */
export const jumpTime=.66
export class Treading<P extends Placed=Placed,F=never> implements Part<P>{
   readonly root=new T.Group()
   /** How full it is, and when the next landing is due. */
   level=0;due=0
   on=false
   private got=0;private last=-9;private was=true;private inside=0;private hint=0
   private readonly beat:number;private readonly radius:number
   private readonly look={ringShut:{value:1},ringGold:{value:0},ringKick:{value:0},ringLit:{value:0}}
   private readonly stream:T.Mesh
   private readonly pool:T.Mesh
   private readonly fruit:T.InstancedMesh
   private readonly seats:{x:number;z:number;s:number;q:number}[]=[]
   private readonly pose=new T.Object3D()
   private readonly foot:V
   constructor(readonly r:Host,site:Site<P,F>,wood:T.Material,readonly o:Vat){
      const {at,radius:R=1.75,beat=1.2,spout,fruit=0x7a3f8f,juice=0x8a2f6a,wood:tone=0x9a7350}=o,{u}=site;this.radius=R;this.beat=beat;this.foot=at.clone().add(new V(0,floor,0))
      // Staves, two hoops, and a lip one steps over.
      const b=new Draft(),iron=new Draft(),n=26,c=new T.Color()
      for(let i=0;i<n;i++){const a0=i/n*TAU+.012,a1=(i+1)/n*TAU-.012,shade=.84+.3*noise(i*3.7,2.1),top=high+.03*Math.sin(i*2.3);
         const rows=[[R-.10,floor-.2],[R-.10,top-.02],[R-.07,top],[R+.01,top],[R+.04,top-.02],[R+.10,.38],[R+.05,-.1]] as const,first=b.count
         for(const [d,y] of rows)for(let k=0;k<=4;k++){const a=mix(a0,a1,k/4),w=d+.012*Math.sin(k/4*Math.PI);c.set(tone).multiplyScalar(shade*(y>top-.03?1.12:1));b.point(new V(Math.sin(a)*w,y,Math.cos(a)*w),c,a*3,y*1.3,y<.0?.6:1,0,i*.13)}
         b.join(first,4,rows.length-1,true)}
      for(const [y,d] of [[.24,R+.098],[.60,R+.072]] as const)sweep(iron,Array.from({length:49},(_,i)=>{const a=i/48*TAU;return ring(new V(Math.sin(a)*d,y,Math.cos(a)*d),.030)}),new T.Color(0x6a5f6c),{sides:7,divisions:96})
      const side=spout.clone().setY(0).normalize(),lip=side.clone().multiplyScalar(R-.05),end=spout.clone()
      // The gutter to the barrel, and the barrel.
      const chute=new Draft(),along=new V().subVectors(end,lip).setY(0),across=new V(side.z,0,-side.x),far=along.length()-.16;
      for(let j=0;j<=6;j++)for(let i=0;i<=8;i++){const f=j/6,a=Math.PI*(1+i/8);chute.point(lip.clone().addScaledVector(side,far*f).addScaledVector(across,Math.cos(a)*.17).add(new V(0,mix(.56,.44,f)+Math.sin(a)*.12+.05,0)),new T.Color(tone).multiplyScalar(.9),i/8,f,1,0,.4)}
      chute.join(0,8,6)
      loft(b,[[-.05,.0,.0],[-.05,.30,.30],[.10,.345,.345],[.26,.36,.36],[.42,.335,.335],[.46,.32,.32],[.46,.275,.275],[.20,.30,.30],[.06,.28,.28],[.05,0,0]],tone,{origin:end.clone().setY(0),segments:30,steps:2,pigment:(k,a)=>{k.multiplyScalar(.86+.22*noise(Math.floor(a/TAU*13)*3.1,5))}})
      for(const y of [.10,.38])sweep(iron,Array.from({length:33},(_,i)=>{const a=i/32*TAU;return ring(new V(end.x+Math.cos(a)*.352,y,end.z+Math.sin(a)*.352),.020)}),new T.Color(0x6a5f6c),{sides:6,divisions:48})
      const solid=new T.Group(),stave=b.mesh(wood,'Vat'),gutter=chute.mesh(wood,'Gutter');(gutter.material as T.Material).side=T.DoubleSide;solid.add(stave,iron.mesh(celPaint(u,'base*=.8+.4*texture(randomField,P.xz*4.+P.y).g;rim=.3;'),'Hoops'),gutter);solid.position.copy(at);site.set(solid)
      const bottom=plate(0,R-.08);bottom.position.copy(this.foot);site.set(bottom);void unseen
      // What he treads on, and the light on it.
      const mash=new Draft(),m=36,rings=14
      for(let j=0;j<=rings;j++)for(let i=0;i<=m;i++){const d=(R-.09)*j/rings,a=i%m/m*TAU;c.set(juice).multiplyScalar(.62+.5*noise(Math.cos(a)*d*3+9,Math.sin(a)*d*3));mash.point(new V(Math.sin(a)*d,.05*(noise(Math.cos(a)*d*4,Math.sin(a)*d*4+3)-.5),Math.cos(a)*d),c,Math.sin(a)*d,Math.cos(a)*d,.9,0,0)}
      mash.join(0,m,rings,true)
      const paint=celPaint(u,`float d_=length(patchUV),w_=mix(.055,.035,ringShut);float g_=texture(randomField,patchUV*.8+t*.01).g;
         float s_=texture(randomField,patchUV*1.9+.3).r,e_=texture(randomField,patchUV*4.7).b;
         base*=.62+.7*g_;base=mix(base,base*vec3(.42,.36,.55),.8*smoothstep(.46,.60,s_));base=mix(base,base*1.5+vec3(.05,.02,.03),.6*smoothstep(.58,.74,e_));float at_=mix(.34,${(R-.16).toFixed(2)},ringShut),q_=smoothstep(w_,w_*.35,abs(d_-at_))*ringLit;float in_=smoothstep(.05,.02,abs(d_-.34))*ringLit;
         vec3 hue_=mix(vec3(.92,.80,1.),vec3(1.6,.95,.22),ringGold);add=hue_*(q_*(.55+.7*ringGold)+in_*(.30+.8*ringKick)+.25*ringKick*smoothstep(.9,.0,d_)*ringLit);rim=.12;wrap=.25;`,this.look)
      paint.fragmentShader='uniform float ringShut,ringGold,ringKick,ringLit;\n'+paint.fragmentShader
      this.pool=mash.mesh(paint,'Mash');this.pool.userData.noClip=this.pool.userData.loose=true;this.root.add(this.pool)
      const r_=rng(77),ball=new Draft();loft(ball,[[-.09,0,0],[-.078,.050,.050],[-.03,.088,.088],[.03,.088,.088],[.078,.050,.050],[.09,0,0]],fruit,{segments:14,steps:3})
      while(this.seats.length<138){const a=r_(0,TAU),d=(R-.24)*Math.sqrt(r_());if(d<.44&&r_()<.8)continue;this.seats.push({x:Math.sin(a)*d,z:Math.cos(a)*d,s:r_(.72,1.12),q:r_(0,6)})}
      const skin=celPaint(u,'base*=.72+.5*sat(n.y*.5+.5);rim=.45;wrap=.2;')
      this.fruit=new T.InstancedMesh(ball.geometry(),skin,this.seats.length);this.fruit.name='Grapes in the vat';this.fruit.frustumCulled=false;this.fruit.userData.loose=this.fruit.userData.noClip=true;this.root.add(this.fruit)
      const flow=new Draft();for(let j=0;j<=16;j++)for(let i=0;i<=6;i++){const f=j/16,s=i/6*2-1,run=f<.62,p=run?lip.clone().addScaledVector(side,far*f/.62).add(new V(0,mix(.56,.44,f/.62)-.035,0)):lip.clone().addScaledVector(side,far+.10*(f-.62)/.38).add(new V(0,.405-.9*((f-.62)/.38)**2*.42,0));p.addScaledVector(across,s*(run?.10:.065));flow.point(p,new T.Color(juice).multiplyScalar(1.15),i/6,f*3,1,0,.2)}
      flow.join(0,6,16)
      const wet=celPaint(u,'float v_=texture(randomField,vec2(patchUV.x*.7,patchUV.y*.5-t*1.1)).g;base*=.75+.7*v_;add=base*.12;rim=.3;wrap=.3;');wet.side=T.DoubleSide
      this.stream=flow.mesh(wet,'Juice');this.stream.userData.noClip=this.stream.userData.loose=this.stream.userData.noShade=true;this.root.add(this.stream)
      this.full_=new T.Mesh(new T.CircleGeometry(.29,28).rotateX(-Math.PI/2),celPaint(u,'base*=.8+.4*texture(randomField,P.xz*2.+t*.05).g;add=base*.10;rim=.2;'));this.full_.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(30*3).map((_,i)=>new T.Color(juice).toArray()[i%3]),3));this.full_.geometry.setAttribute('mask',new T.BufferAttribute(new Float32Array(30*3).fill(.8),3))
      this.full_.position.set(end.x,.1,end.z);this.full_.userData.noClip=this.full_.userData.loose=true;this.root.add(this.full_)
      this.root.name='Treading';this.root.position.copy(at);site.show(this.root,true);this.reset()
   }
   private readonly full_:T.Mesh
   /** Seconds until the ring has closed again. */
   get soon(){const {beat}=this;return ((this.due-this.r.t)%beat+beat)%beat}
   get done(){return this.r.journal.flags.has(this.o.id)}
   within(p:V){return Math.hypot(p.x-this.o.at.x,p.z-this.o.at.z)<this.radius+.06&&p.y>this.o.at.y+.05&&p.y<this.o.at.y+3.4}
   reset(){this.on=false;this.level=this.done?1:0;this.got=0}
   step(_dt:number,_input?:Orders){
      const {r,o,beat}=this,h=r.hero,{t}=r,inn=this.within(h.p)
      this.inside=inn?0:this.inside+_dt
      if(this.on&&this.inside>1.2){this.on=false;if(!this.done){this.level=0;this.got=0}return}
      const down=h.grounded&&!this.was;this.was=h.grounded
      if(!inn||r.trail.scene)return
      if(!this.on){
         if(!down)return
         // He is in, and the ring begins to close.
         this.on=true;this.due=t+beat;this.last=t;if(this.done){this.level=0;this.got=0}
         r.cue('step',h.p);o.word?.('first');return
      }
      while(t>this.due+beat*.5){this.due+=beat;}
      if(t>=this.due&&this.last<this.due){r.cue('heartbeat',this.foot);this.last=this.due+1e-6}
      if(!down)return
      const late=t-this.due,off=Math.abs(late)
      this.look.ringKick.value=1
      if(off<.19){
         const tune=o.tune??[60,62,64,65,67];r.cue('coin',this.foot,tune[this.got%tune.length],this.got%tune.length);r.cue('thud',this.foot)
         this.got++;this.level=clamp(this.got/o.need);this.hint=0
         if(this.got===Math.ceil(o.need/2))o.word?.('half')
         if(this.got>=o.need){const first=!this.done;r.journal.flags.add(o.id);r.dirty=true;this.on=false;this.inside=9;o.full(first)}
      }else{r.cue('step',h.p);if(++this.hint%3===0)o.word?.(late<0?'early':'late')}
   }
   private poured=0;private shown=0;private push=0
   draw(t:number,dt:number,eye:V){
      const {look,on,beat,r,seats,pose,fruit}=this,soon=this.soon,near=this.root.position.distanceToSquared(eye)<50*50
      this.root.visible=near;if(!near)return
      look.ringLit.value=damp(look.ringLit.value,on?1:0,6,dt);look.ringShut.value=clamp(soon/beat);look.ringGold.value=on&&soon<jumpTime+.16&&soon>.05?1:0
      look.ringKick.value=damp(look.ringKick.value,0,5,dt);this.push=damp(this.push,look.ringKick.value,18,dt)
      this.poured=damp(this.poured,on&&this.level>0||this.push>.1&&this.level>0?1:0,on?4:.8,dt);this.stream.visible=this.poured>.05;this.stream.scale.set(1,1,1);this.shown=damp(this.shown,this.level,2,dt)
      this.full_.position.y=mix(.07,.43,this.shown);this.full_.visible=this.shown>.01
      const h=r.hero.p,at=this.o.at,x=h.x-at.x,z=h.z-at.z,inn=this.within(h)
      this.pool.position.y=floor+.02
      seats.forEach((s,i)=>{const d=Math.hypot(s.x-x,s.z-z),w=inn?smooth(.75,.15,d):0,jolt=this.push*.10*Math.sin(d*5.5-t*16)*smooth(2,.3,d);pose.position.set(s.x,floor+.045-w*.07+jolt+.012*Math.sin(t*1.7+s.q),s.z);pose.rotation.set(s.q+jolt*4,s.q*2,.3);pose.scale.setScalar(s.s*(1-.45*w)*mix(1,.80,this.shown));pose.updateMatrix();fruit.setMatrixAt(i,pose.matrix)})
      fruit.instanceMatrix.needsUpdate=true
   }
}
