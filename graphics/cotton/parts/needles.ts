import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {crystalPaint} from '../../src/environment/crystals'
import type {Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {ground,shelf} from '../stage/land'

// Behind the great fall, along the shelf, needles of sugar come down from the ceiling, thick as rain. They hurt, and they
// drive everybody back to where he came from. Only somebody with something round him gets through.
/** Where they fall: from east to west, metres along the shelf. */
export const showers=[[24,13.5],[-2,-13],[-27,-38.5]] as const
const each=54,from=11.5,south=shelf.edge-3.4,north=shelf.back+1
export const inShower=(p:V)=>-p.z>south-.4&&p.y>shelf.y-3.4&&p.y<shelf.y+12?showers.findIndex(([a,b])=>p.x<a&&p.x>b):-1
export class Needles implements Part<Place>{
   private readonly mesh:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private readonly each:{x:number;n:number;y:number;beat:number;late:number;lean:number;size:number}[]=[]
   private side=1
   private sting=0
   private ping=0
   constructor(readonly r:Run,isle:Isle){
      const {site,flora}=isle,{u}=site,w=rng(909),d=new Draft(),c=new T.Color(0xf8c6da),pale=new T.Color(0xfff2f6),p=new V()
      for(const [y,q] of [[0,0],[.34,.052],[.80,.074],[1.5,.040],[1.72,0]])for(let i=0;i<=6;i++){const a=i/6*TAU;d.point(p.set(Math.sin(a)*q,y,Math.cos(a)*q),y<.5?pale:c,i/6,y/1.72,1,.5,.3)}
      d.join(0,6,4)
      const m=material(u,crystalPaint+'add+=C*.16;',flora.to,T.DoubleSide);m.fragmentShader='uniform vec4 lure,chime;uniform float chimeFar;\n'+m.fragmentShader
      showers.forEach(([a,b])=>{for(let i=0;i<each;i++){const x=mix(a,b,(i+.5)/each)+w(-.5,.5),n=mix(shelf.edge-.4,shelf.back-.1,w());this.each.push({x,n,y:ground(x,n),beat:w(.85,1.25),late:w(0,1),lean:w(-.10,.10),size:w(.75,1.25)})}})
      const o=this.mesh=new T.InstancedMesh(d.geometry(),m,this.each.length);o.name='Needles of sugar';o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.userData.noClip=true;o.userData.noShade=true;site.show(o,true)
      void north
   }
   step(dt:number){
      const {r}=this,h=r.hero,at=inShower(h.p);this.sting=Math.max(0,this.sting-dt);this.ping-=dt
      if(!r.journal.flags.has('saw:needles')&&-h.p.z>shelf.edge-1&&h.p.y>shelf.y-1&&Math.abs(h.p.x-showers[0][0]-3)<5){r.journal.flags.add('saw:needles');r.dirty=true;if(!r.bubble.known)r.speak('Needles of sugar, and it never stops! Nobody gets through there like this.',4.4)}
      if(at<0||r.trail.busy){for(const [a,b] of showers)if(Math.abs(h.p.x-(a+b)/2)<9)this.side=h.p.x>(a+b)/2?1:-1;return}
      if(r.bubble.up){if(this.ping<0){this.ping=.16+.2*Math.random();r.bubble.dent=Math.min(r.bubble.dent,.22);r.cue('pebbleTink',h.p)}return}
      // Back the way he came, whatever he holds against it.
      const [a,b]=showers[at],deep=this.side>0?a-h.p.x:h.p.x-b
      h.push.x=this.side*(7+3*clamp(deep));h.v.x=this.side*Math.max(1.5,Math.abs(h.v.x)*.2)
      if(this.sting<=0){this.sting=1.15;r.hurt(h.p.clone().setX(h.p.x-this.side),false)}
   }
   draw(t:number,_dt:number,eye:V){
      const o=this.mesh;o.visible=-eye.z>4&&eye.y>-2;if(!o.visible)return
      const {pose}=this
      this.each.forEach((e,i)=>{
         const s=(t/e.beat+e.late)%1.45,f=Math.min(1,s/.62),stuck=smooth(1.0,1.35,s);pose.position.set(e.x+e.lean*(1-f)*4,e.y-.18+from*(1-f*f),-e.n)
         pose.rotation.set(0,i,e.lean);pose.scale.setScalar(e.size*(1-stuck)+.0001);pose.updateMatrix();o.setMatrixAt(i,pose.matrix)
      })
      o.instanceMatrix.needsUpdate=true
   }
}
