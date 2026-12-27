import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {key} from '../../src/camera/scenes'
import {crescent} from '../../src/cast/moonrang'
import {flavours,flossOf,heap,stick,type Ball} from '../../src/environment/floss'
import type {Cut} from '../../src/gameplay/blade'
import type {Mover} from '../../src/gameplay/matter'
import type {Mark,Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,rng,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {bale,ground} from '../stage/land'

// Something fell out of the sky once, and floss has wound itself round it ever since: a bale as high as a barn. A sword
// sticks to it, stones stay in it, and there is a fork in there that somebody never got out again. Rain it cannot bear.
const melts=5.2,reachOf=17
export class Bale implements Part<Place>{
   private readonly heap:T.Group
   private readonly mover:Mover
   private readonly prize:T.Group
   private readonly fork:T.Group
   private readonly puddle:T.Mesh
   private readonly shine={value:1}
   private readonly place:Place
   private age=-1
   private nudge=0
   private told=false
   private readonly mid:V
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,d=new Draft(),w=rng(77),y=ground(bale.x,bale.n),root=new T.Group();this.place=site.book.get('moon');this.mid=new V(bale.x,y+1.5,-bale.n)
      const balls:Ball[]=[{x:0,y:1.55,z:0,r:2.0},{x:.5,y:2.75,z:-.2,r:1.25}]
      for(let i=0;i<9;i++){const a=i/9*TAU+w(-.2,.2);balls.push({x:Math.cos(a)*w(1.5,1.9),y:w(.5,1.0),z:Math.sin(a)*w(1.5,1.9),r:w(.85,1.2)})}
      for(let i=0;i<5;i++){const a=i*2.4+.5;balls.push({x:Math.cos(a)*1.2,y:w(1.9,2.5),z:Math.sin(a)*1.2,r:w(.75,1.0)})}
      heap(d,balls,flavours.rose,{seed:8,flat:-.25})
      // Whatever lies in it shines through, more where there is less of it.
      const skin=flossOf(u,'float lit_=pow(1.-abs(dot(n,normalize(cameraPosition-P))),.7);add+=vec3(1.,.74,.36)*shine*(.20+.24*sin(t*1.2))*(.35+.65*h_.r)*(1.-.6*lit_)*smoothstep(2.9,.6,abs(patchUV.y*4.-1.9)+.6);',{shine:this.shine});skin.fragmentShader='uniform float shine;\n'+skin.fragmentShader
      root.name='The bale';root.position.set(bale.x,y,-bale.n);root.add(d.mesh(skin,'Floss of the bale'));this.heap=root;this.mover=site.mover(root)
      const f=this.fork=new T.Group(),wood=new Draft(),iron=new Draft(),grey=new T.Color(0x8d8794)
      stick(wood,[new V(0,.5,0),new V(.04,1.6,0),new V(0,2.7,0)],[.05,.055,.05],0xb0743f,14)
      sweep(iron,[-.26,-.22,0,.22,.26].map((x,i)=>ring(new V(x,i%4?i===2?.42:.40:.28,0),.028)),grey,{sides:10,divisions:18});for(const x of [-.26,0,.26])sweep(iron,[ring(new V(x,.40,0),.026),ring(new V(x,.1,.02),.022),ring(new V(x,-.34,.06),.006)],grey,{sides:10,divisions:8})
      const plain=material(u,'vec4 g_=texture(randomField,vec2(patchUV.x*2.,P.y*3.));base=C*(.72+.46*g_.r);ao=A.x;rough=.9;rim=.24;',{},T.DoubleSide);f.name='A fork somebody lost';f.add(wood.mesh(plain,'Handle'),iron.mesh(plain,'Tines'));site.show(f,true)
      const prize=this.prize=crescent(u,2.1);prize.traverse(o=>{o.userData.noClip=true});site.show(prize,true)
      const p=new T.CircleGeometry(1,64).rotateX(-Math.PI/2);p.setAttribute('color',new T.BufferAttribute(new Float32Array(p.attributes.position.count*3).fill(1),3))
      this.puddle=new T.Mesh(p,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
         fragmentShader:'uniform sampler2D randomField;uniform float day;varying vec2 q;void main(){float r=length(q)+.30*(texture(randomField,q*.21+.3).r-.5)+.10*(texture(randomField,q*.9).g-.5);float a=smoothstep(.86,.80,r);if(a<.01)discard;float e=smoothstep(.62,.82,r);float w=texture(randomField,q*.55+.02).b;gl_FragColor=vec4(mix(vec3(.62,.24,.42),vec3(.95,.66,.76),e*.8+.3*smoothstep(.55,.62,w))*(.35+.65*day),a*mix(.78,.5,e));}'}))
      this.puddle.name='What is left of the bale';this.puddle.position.set(bale.x,y+.045,-bale.n);this.puddle.userData.noShade=this.puddle.userData.noClip=true;this.puddle.renderOrder=20;site.show(this.puddle,true)
      this.reset()
   }
   get gone(){return this.r.journal.flags.has('bale')}
   get taken(){return this.r.journal.flags.has('moon')}
   get by(){const {p}=this.r.hero;return Math.hypot(p.x-bale.x,p.z+bale.n)}
   reset(){this.age=this.gone?99:-1;this.nudge=0;this.shape(0)}
   private melt(){
      const {r,mid}=this;this.age=0;r.journal.flags.add('bale');r.dirty=true;r.cue('slip',mid)
      const {p}=r.hero,a=Math.atan2(p.x-mid.x,p.z-mid.z),e=(turn:number,far:number,y:number)=>new V(mid.x+Math.sin(a+turn)*far,mid.y+y,mid.z+Math.cos(a+turn)*far)
      r.trail.show({id:'bale',span:melts+2.6,glide:true,keys:[key(0,e(.35,8.4,1.9),mid,50,true),key(3.4,e(.1,6.6,1.2),mid.clone().setY(mid.y-.3),47),key(melts+2.6,e(-.2,3.6,.35),mid.clone().setY(mid.y-.62),42)],
         says:[{t:.6,time:3.2,text:'It is getting smaller! Floss cannot bear the rain.'},{t:melts,time:3.6,text:'And there is something in it. It shines like …'}]},()=>{this.age=Math.max(this.age,melts)})
   }
   step(dt:number){
      const {r}=this;this.nudge=Math.max(0,this.nudge-dt*2.2)
      if(this.age>=0)this.age+=dt
      else if(r.weather.fall>.35&&this.by<reachOf&&!r.trail.busy&&r.hero.grounded)this.melt()
      if(this.by<9&&!r.journal.flags.has('saw:bale')){r.journal.flags.add('saw:bale');r.dirty=true;if(!this.gone)r.speak('What a bale! And deep inside there is something that shines.',4.2)}
   }
   private stuck(at:V){
      const {r}=this;this.nudge=1;r.cue('slip',at)
      if(!this.told){this.told=true;r.speak('It sticks, and it is full again at once. Cutting does not help at all.',4)}
   }
   cuts(list:Cut[]){if(this.age<0)list.push({id:'bale',at:this.mid,far:4.2,tall:2.6,cut:()=>this.stuck(this.mid)})}
   marks(list:Mark[]){if(this.age<0)list.push({id:'bale',at:this.mid,hit:at=>this.stuck(at)})}
   prompt(o:Place){return o!==this.place?undefined:this.age>melts&&!this.taken?'Take it':''}
   use(o:Place){
      if(o!==this.place||this.age<=melts||this.taken)return false
      const {trail}=this.r;trail.receive(o);return true
   }
   private shape(t:number){
      const {heap,mover,fork,prize,puddle,mid}=this,f=this.age<0?0:clamp(this.age/melts),n=smooth(0,1,f),y=mid.y-1.5,wob=this.nudge*Math.sin(t*22)*.02
      heap.visible=f<1;mover.on=f<.55
      heap.scale.set(1-.42*n+wob,1-.62*n-wob,1-.42*n+wob);heap.position.y=y-1.9*n*n;this.shine.value=1+1.6*n
      fork.position.set(bale.x+1.5+.5*n,y+(1-n)*2.0+.05*n,-bale.n+1.1+.5*n);fork.rotation.set(.35+(Math.PI/2-.42)*smooth(.35,.95,f),.8,-.42*(1-n))
      const s=2.3*smooth(.15,1,f);puddle.visible=s>.05;puddle.scale.set(Math.max(.01,s),1,Math.max(.01,s))
      prize.visible=f>.25&&!this.taken&&this.r.trail.prize!==this.place
      prize.position.set(bale.x,y+.72+.07*Math.sin(t*1.4)*n,-bale.n);prize.rotation.set(.10*Math.sin(t*.9),t*.7,.35)
   }
   // It is the body as well as the picture, so it shrinks with the rules and not with the drawing.
   before(){this.shape(this.r.t);this.mover.place()}
}
