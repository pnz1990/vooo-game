import {Color} from 'three'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {Bat} from '../../src/cast/bat'
import type {Person} from '../../src/gameplay/folk'
import type {Part} from '../../src/gameplay/parts'
import {RingFlight} from '../../src/gameplay/ringflight'
import {V,damp,smooth,wrap} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {giantBarkOf} from '../../src/render/wildwood'
import {decks,onDeck,toLake,zipAt} from '../stage/hearths'
import type {Isle} from '../stage/island'

// Zip, the fruit bat, hangs from the beam at the far end of the highest deck.
// Every evening he flies once round the temple and down to the landing, and
// nobody has ever kept up with him.
const at=(x:number,n:number,y:number)=>new V(x,y,-n),{c}=decks
const line=[onDeck(c,toLake,4.3,1.35),onDeck(c,toLake,9.5,1.75),at(54.5,42.6,12.6),at(43.5,34.5,11.9),at(33.5,25.5,12.2),at(29.4,12,14.2),at(29.8,-3,15.6),at(26.4,-17.5,15.2),at(16.5,-28.6,13.6),at(3.5,-33.2,11.6),at(-7.6,-35.6,9.4),at(-11.5,-42,6.6),at(-6.6,-47.6,3.9),at(0,-50.4,1.9)]
const zip=(text:string)=>({who:'grape' as const,name:'Zip',text}),pip=(text:string)=>({who:'pip' as const,text})
export const racer:Person<Run>={id:'zip',name:'Zip',tall:1.75,tone:74,
   away:r=>r.zip.flight.on||!r.zip.home,
   // From out over the lake: him the wrong way up, and Vooo the right way up beside him.
   shot:r=>{const h=r.hero.p,m=zipAt.clone().lerp(h.clone().add(new V(0,1.05,0)),.5);return {eye:m.clone().add(new V(Math.cos(toLake-.12)*3.3,.22,-Math.sin(toLake-.12)*3.3)),look:m,fov:42}},
   says:r=>{
      const f=r.journal.flags
      if(f.has('zip'))return [zip('Another round? I have not had a tie since I was a pup! Jump off after me!')]
      if(f.has('met:zip'))return [zip('Once more? Jump off after me, open the parasol, and stay in the wind behind me.')]
      return [zip('Psst! Up here! Why are you all standing on your heads?'),pip('I think it is him who is upside down.'),
         zip('I am Zip. Every evening I fly round the temple and down to the landing, and nobody has ever kept up with me.'),pip('We have a parasol!'),
         zip('A PARASOL? Ha! All right: jump off after me, open it, and stay in the wind behind me. That carries you. And through the rings, please!')]
   },
   then:r=>{r.journal.flags.add('met:zip');r.dirty=true;r.zip.flight.ready();r.cue('swing',zipAt)}}
export class Zip implements Part<Place>{
   readonly flight:RingFlight<Place>
   private readonly bat:Bat
   private readonly p=zipAt.clone()
   private yaw=0;private hang=1;private bank=0;private tell?:{all:boolean;first:boolean};private glad=0
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,wood=new Draft(),ink=new Color(0x7a5a4e),y=c.y
      // The beam over the way out, a little longer than it need be: that is where he hangs.
      const l=onDeck(c,toLake-.33,3.72),m=onDeck(c,toLake+.33,3.72),e=zipAt.clone().setY(y+2.36),far=e.clone().sub(m).setY(0).normalize()
      for(const p of [l,m])sweep(wood,[ring(p.clone().setY(y-.5),.13),ring(p.clone().setY(y+1.2),.10),ring(p.clone().setY(y+2.50),.085)],ink,{sides:9,divisions:8,length:1,ribs:a=>1+.07*Math.sin(3*a)})
      sweep(wood,[ring(l.clone().setY(y+2.42).addScaledVector(new V().subVectors(l,m).normalize(),.5),.06),ring(l.clone().setY(y+2.38),.085),ring(m.clone().setY(y+2.40),.085),ring(e.clone().setY(y+2.33),.062),ring(e.clone().addScaledVector(far,.55).setY(y+2.42),.03)],ink,{sides:9,divisions:22,length:1,ribs:a=>1+.07*Math.sin(3*a)})
      site.set(wood.mesh(giantBarkOf(u),'The beam he hangs from'))
      const flight=this.flight=r.trail.add(new RingFlight<Place>(u,r,{line,rings:12,enough:9,from:onDeck(c,toLake,2.5,.04),yaw:Math.atan2(Math.cos(toLake),-Math.sin(toLake)),
         won:(all,first)=>{this.tell={all,first};r.cue('levelComplete',r.hero.p)},
         lost:n=>r.speak(n>5?`${n} rings! He says that nine would do. Once more!`:'He carries us back up. Stay close behind him!',3.6)}))
      site.show(flight.root,true);r.air.push(flight.lift)
      this.bat=new Bat(u,{fur:0x7d5570,chest:0xf0d9b4,skin:0xe6a48c,wing:0x5d3f63,scarf:0xd9533b,goggles:0xe8b94a});site.show(this.bat.root,true)
   }
   get home(){return this.p.distanceTo(zipAt)<.6}
   reset(){this.p.copy(zipAt);this.hang=1;this.tell=undefined}
   step(){
      const {r,tell,flight}=this
      if(flight.state==='ready'&&r.hero.p.distanceTo(flight.o.from)>24)flight.reset()
      if(!tell||!r.hero.grounded||r.trail.scene||r.chat)return
      this.tell=undefined
      const f=r.journal.flags,first=!f.has('zip')
      r.chat={p:this.p.clone().add(new V(0,-1.1,0)),tall:1.5,tone:74,age:0,saying:0,
         lines:[zip(tell.all?'All twelve! A tie! I… I have to sit down. Hang down, I mean.':'You are still there? You are STILL THERE? A tie!'),
            ...first?[zip('My grandfather won this once, in a race against a falling star. The star lost. It is yours now!')]:[zip('Tomorrow again, same time, same wind!')]],
         then:()=>{f.add('zip');r.dirty=true}}
      r.sayFor=0
   }
   draw(t:number,dt:number){
      const {flight,r,p,bat}=this,h=r.hero.p,on=flight.on||flight.state==='back'||!!this.tell||r.chat?.lines[0]?.name==='Zip'&&!this.home,to=new V()
      let yaw=this.yaw,beat=0,rate=5
      if(flight.state==='back'){to.copy(h).add(new V(0,1.75,0));yaw=Math.atan2(h.x-p.x,h.z-p.z);beat=1;rate=r.trail.ride?16:5}
      else if(flight.flying){
         const s=flight.along+7.4+1.6*Math.sin(t*.9);flight.point(s,to);const w=flight.way(s),side=2.5*Math.sin(t*.85);to.x-=w.z*side;to.z+=w.x*side;to.y+=.35+.35*Math.sin(t*2.3)
         yaw=Math.atan2(w.x,w.z);beat=.42+.4*smooth(-.1,.2,w.y);rate=6
      }else if(flight.state==='ready'){flight.point(8.2,to);to.y+=.5+.25*Math.sin(t*2);to.x+=.5*Math.sin(t*1.1);yaw=Math.atan2(h.x-to.x,h.z-to.z);beat=.62;rate=2.2}
      else if(this.tell||on){const q=flight.o.line.at(-1)!;to.copy(h).add(new V((q.x+2-h.x)*.25+1.5,1.75+.12*Math.sin(t*2.2),1.2));yaw=Math.atan2(h.x-to.x,h.z-to.z);beat=.6;rate=3}
      else{to.copy(zipAt);yaw=Math.atan2(h.x-to.x,h.z-to.z);const far=p.distanceTo(to);beat=far>.5?.6:0;rate=far>30?8:2.4;if(far>1){yaw=Math.atan2(to.x-p.x,to.z-p.z)}if(h.distanceTo(zipAt)>9)yaw=Math.atan2(Math.cos(toLake),-Math.sin(toLake))}
      const was=p.clone();p.lerp(to,1-Math.exp(-rate*dt))
      const hanging=!on&&p.distanceTo(zipAt)<.35;this.hang=damp(this.hang,hanging?1:0,5,dt)
      const turn=wrap(yaw-this.yaw);this.yaw+=turn*(1-Math.exp(-7*dt));this.bank=damp(this.bank,flight.flying?-turn*2.2:0,4,dt);this.glad=damp(this.glad,this.tell||r.journal.flags.has('zip')?1:.2,3,dt)
      const talk=r.chat?.line?.name==='Zip'&&r.chat.saying<.25+r.chat.line.text.length*.034?1:0,near=h.distanceTo(p)<11
      bat.root.position.copy(p);bat.root.rotation.y=this.yaw;bat.root.visible=p.distanceTo(h)<90
      bat.pose({t,hang:smooth(0,1,this.hang),beat,bank:this.bank,pitch:flight.flying?.30:(was.y-p.y)*2,look:near?h.clone().add(new V(0,.9,0)):undefined,talk,glad:this.glad})
   }
}
