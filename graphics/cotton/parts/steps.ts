import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {key} from '../../src/camera/scenes'
import {crystalPaint} from '../../src/environment/crystals'
import {Smith} from '../../src/environment/smith'
import type {Mover} from '../../src/gameplay/matter'
import type {Part} from '../../src/gameplay/parts'
import {V,damp,mix} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {comb,ground} from '../stage/land'
import type {Great} from './great'

// Eight long crystals in a row, and each has a note. Whoever walks on them hears nothing. Whoever comes down on one from
// above does. They show him what they once sang, and he jumps it after them: two notes, then four, then all of it.
export const scale=[60,62,64,65,67,69,71,72]
export const whole=[3,7,6,5,4,5,3],beats=[1,2,1,2,1,2,3]
export const phrases=[whole.slice(0,2),whole.slice(0,4),whole]
const inks=[0xf08fae,0xf2a08c,0xf0c070,0xd8d478,0x92d4a0,0x7cc8d6,0x8aa6ea,0xb490e6]
const south=-41.7
export const lengthOf=(i:number)=>8.7-.52*i
export const middle=(i:number)=>new V(comb.x+comb.wide*(i+.5),comb.y,-(south+lengthOf(i)*.56))
interface Tooth{mover:Mover;heat:{value:number};dip:number;glow:number}
export class Steps implements Part<Place>{
   readonly teeth:Tooth[]
   /** Which phrase is being learnt, how much of it he has, and what is being shown. */
   stage=0;have=0
   private showing=-1
   private clock=0
   private idle=0
   private slips=0
   private met=false
   private wave=-9
   constructor(readonly r:Run,isle:Isle,readonly great:Great){
      const {site,flora}=isle,{u}=site
      this.teeth=scale.map((_,i)=>{
         const root=new T.Group(),d=new Draft(),near=lengthOf(i)*.56-.30,long=near+lengthOf(i)*.56,wide=comb.wide/2-.07,c=new T.Color(inks[i]),pale=c.clone().lerp(new T.Color(1,1,1),.62),k=new T.Color(),heat={value:0},v=new V()
         root.name='Singing step '+(i+1)
         // One long crystal that lies there, from the bar to the brook, its top cut level and worn by feet; the edges are cut off.
         const cut=[[-wide,-.16],[-wide+.15,0],[wide-.15,0],[wide,-.16],[wide*.72,-.62],[-wide*.72,-.62]] as const,ends=[0,.07,.2,.32,.44,.56,.68,.80,.93,1],rows=9
         for(let e=0;e<6;e++){
            const [x0,y0]=cut[e],[x1,y1]=cut[(e+1)%6],first=d.count
            for(let j=0;j<=rows;j++)for(const s of [0,.5,1]){
               const f=ends[j],end=Math.max(0,.07-f,f-.93)/.07,x=mix(x0,x1,s)*(1-.24*end),y=mix(y0,y1,s)-(mix(y0,y1,s)<-.3?0:.16*end)
               k.copy(c).lerp(pale,e===1?.55+.35*f:.12+.25*(1-s));d.point(v.set(x,y,near-f*long),k,i*.13,f,1,s===.5?1:0,i*.119)
            }
            d.join(first,2,rows)
         }
         for(const f of [0,1]){const tip=d.count;for(const [x,y] of cut)d.point(v.set(x*.76,y-(y<-.3?0:.16),near-f*long),pale,i*.13,f,1,0,i*.119);for(let j=1;j<5;j++)d.triangle(tip,tip+(f?j:j+1),tip+(f?j+1:j))}
         const m=material(u,crystalPaint+'add+=C*heat*(.55+.65*cloud_+.3*glance);base*=mix(.80,1.15,heat);',{...flora.to,heat},T.DoubleSide);m.fragmentShader='uniform vec4 lure,chime;uniform float chimeFar,heat;\n'+m.fragmentShader
         root.add(d.mesh(m,'Step'));root.position.copy(middle(i));return {mover:site.mover(root),heat,dip:0,glow:0}
      })
      // What holds them: a heavy bar, and a screw on each. It looks as if somebody had built it.
      const b=new Smith(41),x0=comb.x,wide=comb.wide*comb.count
      b.solid(new V(x0+wide/2,comb.y+.02,-south+.35),new V(1,0,0),new V(0,1,0),new V(0,0,1),wide/2+.5,.36,.62,0xb78a4c)
      for(let i=0;i<comb.count;i++)b.lathe(x0+comb.wide*(i+.5),south-.30,[[.36,comb.y+.34],[.36,comb.y+.48],[.30,comb.y+.55],[.10,comb.y+.58],[0,comb.y+.58]],0xd8b06a,22)
      // It stands on short legs, for the ground falls away towards the brook.
      for(const k of [.4,2.7,5.3,7.6]){const x=x0+comb.wide*k,y=ground(x,south-.35);b.lathe(x,south-.35,[[.30,comb.y-.30],[.27,mix(comb.y-.3,y,.5)],[.36,y+.10],[.38,y-.25]],0xa87c42,20)}
      site.set(b.mesh(material(u,`vec4 g_=texture(randomField,vec2(P.x*.31,.4)),h_=texture(randomField,P.xz*2.3+P.y);base=C*(.62+.46*g_.r+.20*h_.g);
            // Icing that has run down over the edge, and stopped.
            float s_=(P.x+P.z)/.46+.35*g_.g,w_=fract(s_)*2.-1.,edge_=.13+(.05+.36*fract(sin(floor(s_)*12.9898)*43758.5453))*sqrt(max(0.,1.-w_*w_))-(${(comb.y+.38).toFixed(2)}-P.y),ice_=smoothstep(-.008,.008,edge_);
            base=mix(base*mix(.72,1.,smoothstep(.0,-.05,edge_)),dye(vec3(.93,.70,.80))*(.92+.14*g_.r),ice_);n=normalize(n+vec3(0.,-.55,0.)*ice_*smoothstep(.05,.0,edge_));ao=A.x;rough=.92;rim=.2;`),'The bar'))
      this.reset()
   }
   get done(){return this.great.has('steps')}
   private get phrase(){return phrases[Math.min(this.stage,2)]}
   get next(){return this.phrase[this.have]}
   /** Is he among them, or about to be? */
   get by(){const {p}=this.r.hero;return p.x>comb.x-7&&p.x<comb.x+comb.wide*8+3&&-p.z>south-1&&-p.z<-30}
   reset(){const f=this.r.journal.flags;this.stage=this.done?3:f.has('steps2')?2:f.has('steps1')?1:0;this.have=0;this.showing=-1;this.idle=0;this.clock=0;this.slips=0}
   private ring(i:number,loud=1){const o=this.teeth[i];o.glow=loud;this.r.cue('silverNote',o.mover.root.position,scale[i])}
   private demonstrate(wait=.9){this.showing=0;this.clock=-wait}
   get listening(){return this.met&&this.showing<0&&!this.done}
   private landed(i:number){
      const {r}=this,o=this.teeth[i];o.dip=1;this.ring(i);this.idle=0
      if(this.done)return
      if(!this.met||this.showing>=0){if(!this.met){this.met=true;r.speak('It sang! Listen, now they are showing us something.',3.4);this.demonstrate(1.4)}return}
      if(i!==this.next){
         this.slips++;r.cue('slip',o.mover.root.position)
         if(this.slips===1)r.speak('Not that one. Look, the right one is blinking.',3)
         return
      }
      this.have++
      if(this.have<this.phrase.length)return
      this.have=0;this.stage++;this.wave=0;this.slips=0
      if(this.stage<3){r.journal.flags.add('steps'+this.stage);r.dirty=true;r.cue('checkpoint',o.mover.root.position);r.speak(this.stage===1?'That was it! And there is more of it.':'And now all of it, I believe. Ears open!',3.2);this.demonstrate(2.1);return}
      const c=r.book.get('stepsCrystal').at,x=comb.x+comb.wide*4
      this.great.wake('steps',[key(0,new V(x-3,comb.y+6.2,-south+3.6),new V(x+1,comb.y-.5,-south-6),56,true),key(3.4,new V(x+5,comb.y+5.0,-south+1.4),new V(c.x-2,c.y+2,c.z),52)],'Did you know that you can play the piano with your feet?')
   }
   step(dt:number){
      const {r}=this,h=r.hero,at=this.teeth.findIndex(o=>o.mover===r.floor.stood)
      if(at>=0&&h.grounded&&h.touchdown===0)this.landed(at)
      if(this.wave>-1){const was=this.wave;this.wave+=dt*9;for(let i=0;i<8;i++)if(was<i+3&&this.wave>=i+3)this.teeth[i].glow=1;if(this.wave>14)this.wave=-9}
      if(this.showing>=0){
         // Shown only to somebody who is there to see it.
         if(!this.by){this.clock=Math.min(this.clock,-.4)}
         const was=this.clock;this.clock+=dt
         let due=0;for(let k=0;k<this.phrase.length;k++){if(was<due&&this.clock>=due)this.ring(this.phrase[k]);due+=beats[k]*.46}
         if(this.clock>due+.2){this.showing=-1;this.idle=0}
      }else if(this.listening&&this.by){this.idle+=dt;if(this.idle>14){this.idle=0;this.have=0;this.demonstrate(.3)}}
      this.teeth.forEach((o,i)=>{
         o.dip=damp(o.dip,0,5,dt);o.glow=damp(o.glow,0,2.4,dt)
         const hint=this.listening&&this.by&&i===this.next&&(this.idle>4.5||this.slips>0)?.34+.30*Math.sin(r.t*6):0
         o.heat.value=Math.max(o.glow,hint,this.done?.10+.05*Math.sin(r.t*1.3+i):0)
      })
   }
   before(){this.teeth.forEach((o,i)=>{o.mover.root.position.y=middle(i).y-.10*o.dip*Math.cos(o.dip*9)})}
}
