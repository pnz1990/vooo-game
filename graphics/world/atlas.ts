import * as T from 'three'
import type {Island} from '../src/gameplay/journal'
import {V,clamp,damp,mix,smooth,wrap} from '../src/math'
import {leafRaft} from '../cherry/render/props'
import {account,chapters,type Account} from '../shell/ledger'
import {scarfIn} from '../src/gameplay/wares'
import {Vista} from './render/vista'
import {build,lamps,type Song} from './stage/islands'
import {passage,siteOf,sites,type Site} from './stage/sites'
import {Cover,Smoke,Trail,Tunes,beyond} from './stage/weather'

// Vooo on his leaf in the middle of it all. Knows where he is, what is open
// and what is sung, and where to look from.
export class Atlas{
   readonly g:Vista
   readonly leaf:T.Group
   at:Island
   view:'title'|'map'='title'
   states=new Map<Island,Account>()
   private songs=new Map<Island,Song>()
   private lights=new Map<Island,{value:number}[]>()
   private covers=new Map<Island,Cover>()
   private smoke:Smoke;private tunes:Tunes;private trail:Trail
   private open=new Map<Island,number>()
   // Under way from one dock to another, f from 0 to 1.
   private sail?:{from:Site;to:Site;f:number;arrive?:()=>void}
   private heading=.5
   private facing=.5
   private look={at:new V(),eye:new V(),fov:36}
   private settled=false
   private glance?:{site:Site;age:number}
   private wake=0
   private lean=0
   constructor(canvas:HTMLCanvasElement,readonly replay:boolean,at:Island,test=false){
      const g=this.g=new Vista(canvas,test),{u,scene,shades}=g
      this.at=at
      for(const site of sites){
         const song={value:1},heats:{value:number}[]=[],node=build[site.name as keyof typeof build](u,song),lit=lamps(site,u,heats)
         node.name=site.name;scene.add(node,lit);shades.register(node)
         this.songs.set(site.name,song);this.lights.set(site.name,heats)
      }
      for(const [name,tint] of [['volcano',0xe3c9cb],['cherry',0xffeef0],['banana',0xe9dcc6]] as const){
         const cover=new Cover(siteOf(name),u,tint)
         this.covers.set(name,cover);scene.add(cover.puffs.mesh)
      }
      this.smoke=new Smoke(u);this.tunes=new Tunes(u);this.trail=new Trail(u)
      this.leaf=leafRaft(u)
      shades.register(this.leaf,2)
      scene.add(this.smoke.puffs.mesh,this.tunes.root,this.trail.root,beyond(u),this.leaf)
      this.leaf.position.copy(siteOf(at).dock)
      this.refresh(true)
   }
   // Read the saves again. At once, or as something to watch.
   refresh(now=false,hidden?:Island){
      for(const c of chapters){
         const a=account(c.name,this.replay)
         this.states.set(c.name,a)
         if(now)this.open.set(c.name,Number(a.reachable&&c.name!==hidden))
      }
   }
   get sailing(){return !!this.sail}
   get site(){return siteOf(this.at)}
   state(name=this.at){return this.states.get(name)!}
   can(name:Island){return this.state(name).reachable}
   neighbour(way:number):Island|undefined{return chapters[chapters.findIndex(o=>o.name===this.at)+way]?.name}
   go(to:Island,arrive?:()=>void){
      if(this.sail||to===this.at)return false
      this.sail={from:this.site,to:siteOf(to),f:0,arrive}
      this.at=to
      return true
   }
   // A look at what is not open yet, and back again.
   peek(name:Island){this.glance={site:siteOf(name),age:0}}
   // ------------------------------------------------------------ the eye
   private aim(t:number,out:{at:V;eye:V;fov:number}){
      const a=this.g.camera.aspect,p=this.leaf.position,tall=smooth(1.2,.5,a)
      if(this.view==='title'){
         // Low over the water behind him, with the whole journey ahead.
         out.fov=mix(38,54,tall)
         out.eye.set(p.x-3.3+2.2*tall+.12*Math.sin(t*.21),p.y+2.15+.05*Math.sin(t*.33),p.z+6.4+1.6*tall)
         out.at.set(p.x+mix(.4,.9,tall),p.y+mix(1.9,1.0,tall),p.z-5.5)
         slide(out,this.g.camera.aspect,mix(-.40,0,tall))
         return
      }
      const s=this.site,f=this.sail?smooth(0,1,this.sail.f):1,from=this.sail?.from??s
      const heart=out.at.lerpVectors(from.heart,s.heart,f),wide=mix(from.wide,s.wide,f),high=mix(from.high,s.high,f)
      out.fov=36
      const half=Math.tan(out.fov*Math.PI/360),dist=Math.max((wide+1.6)/(half*a),(high*.5+4.6)/half)*mix(1,.92,tall)
      if(this.glance)heart.lerp(this.glance.site.heart,.42*Math.sin(Math.PI*Math.min(1,this.glance.age/2.6)))
      heart.z=mix(heart.z,p.z,.32);heart.y=high*.41-dist*half*mix(mix(from.low,s.low,f),.19,tall)
      out.eye.set(heart.x-dist*.10+.25*Math.sin(t*.17),heart.y+dist*.37,heart.z+dist*.91)
      // The card has the left of the picture, on a phone the lower end.
      slide(out,a,mix(.30,0,tall))
   }
   snap(){this.settled=false}
   update(t:number,dt:number){
      const {g}=this,{camera}=g
      let speed=0
      if(this.glance&&(this.glance.age+=dt)>2.6)this.glance=undefined
      if(this.sail){
         const s=this.sail,long=s.from.dock.distanceTo(s.to.dock),before=this.leaf.position.x
         s.f=Math.min(1,s.f+dt/clamp(long/11,1.6,4.2))
         passage(s.from,s.to,s.f,this.leaf.position)
         speed=(this.leaf.position.x-before)/Math.max(.001,dt)
         if(s.f>=1){this.sail=undefined;s.arrive?.()}
      }else this.leaf.position.copy(this.site.dock)
      const p=this.leaf.position,way=Math.sign(speed),low=smooth(.7,.1,p.y)
      // On the title page he looks where the journey goes, with his back to us.
      const turn=1-Math.exp(-dt*(this.sail?3.4:2)),goal=this.sail?way*Math.PI/2:this.view==='title'?.95:.62
      if(!this.settled){this.heading=goal;this.facing=this.view==='title'?2.5:goal}
      this.heading+=wrap(goal-this.heading)*turn
      this.facing+=wrap((this.view==='title'&&!this.sail?2.5:goal)-this.facing)*turn
      this.lean=damp(this.lean,clamp(speed*.016,-.2,.2),4,dt)
      p.y+=.05*Math.sin(t*1.5)+.02*Math.sin(t*2.7)
      this.leaf.rotation.set(.03*Math.sin(t*1.3)-.10*Math.abs(this.lean)*4,this.heading,.03*Math.sin(t*1.7+1),'YXZ')
      const {hero,spirit}=g.room
      hero.node.position.copy(p).add(tilt.set(0,.0,0))
      hero.node.rotation.set(this.leaf.rotation.x*.6,this.facing,this.leaf.rotation.z*.6,'YXZ')
      hero.idle(t,false)
      hero.rig.root.position.y-=.03*Math.abs(this.lean)*5
      // Bent knees and a hand out while the water flies by.
      for(const {sign,hip,knee,shoulder} of hero.rig.limbs){
         const w=Math.min(1,Math.abs(this.lean)*6)
         hip.rotation.x-=.26*w;knee.rotation.x+=.46*w;shoulder.rotation.z+=sign*.5*w
      }
      const side=wrap(this.facing+(this.view==='title'?-1.2:1.1)),q=spirit.node.position
      tilt.set(p.x+Math.sin(side)*1.05,p.y+1.0+.12*Math.sin(t*1.9),p.z+Math.cos(side)*1.05)
      if(this.settled)q.lerp(tilt,1-Math.exp(-dt*5));else q.copy(tilt)
      spirit.node.rotation.y=this.facing+(this.sail?0:this.view==='title'?.9:-.5)
      spirit.animate(t,.8,0,this.sail?.5:0)
      if(this.sail&&low>.3&&(this.wake-=dt)<0){this.wake=.10;g.lake.impulse(p.x-way*1.6,p.z,t,.30)}
      // ------------------------------------------- what is open and sung
      for(const c of chapters){
         const a=this.state(c.name),want=Number(a.reachable),was=this.open.get(c.name)!,now=was+clamp(want-was,-dt/2.6,dt/2.6)
         this.open.set(c.name,now)
         this.covers.get(c.name)?.update(t,1-now)
         this.songs.get(c.name)!.value=a.healed?1:c.building?.66:.30+.42*now
         this.lights.get(c.name)!.forEach((h,i)=>{
            const [id,area]=siteOf(c.name).lamps[i],on=a.lit>area||a.flags.has(id)
            h.value=damp(h.value,Number(on)*(.92+.08*Math.sin(t*2.1+i)),3,dt)
         })
      }
      chapters.slice(1).forEach((c,i)=>this.trail.set(i,smooth(.2,1,this.open.get(c.name)!)))
      this.smoke.update(t,this.state('volcano').healed?0:1)
      this.tunes.update(t,o=>Number(this.state(o.name).healed),camera)
      // ------------------------------------------------------------ the eye
      this.aim(t,want)
      const {look}=this,k=this.settled?1-Math.exp(-dt*(this.view==='title'?1.6:2.6)):1
      look.at.lerp(want.at,k);look.eye.lerp(want.eye,k);look.fov=mix(look.fov,want.fov,k)
      this.settled=true
      camera.position.copy(look.eye);camera.lookAt(look.at)
      if(Math.abs(camera.fov-look.fov)>.001){camera.fov=look.fov;camera.updateProjectionMatrix()}
      g.focus.copy(p).lerp(this.site.heart,this.view==='title'?.25:.5)
   }
   // Did somebody point at an island?
   pick(x:number,y:number):Island|undefined{
      const {camera}=this.g
      let best=.34,name:Island|undefined
      for(const o of sites){
         const c=tilt.copy(o.heart).project(camera),d=Math.hypot((c.x-x)*camera.aspect,c.y-y)
         if(c.z<1&&d<best){best=d;name=o.name}
      }
      return name
   }
   dress(flags:Set<string>,found:boolean){
      const {tint}=scarfIn(flags,found)
      const {scarf}=this.g.room.hero
      if(tint)scarf.dye(...tint);else scarf.plain()
   }
}
// Moves the picture to the right by a share of half its width.
function slide(o:{at:V;eye:V;fov:number},aspect:number,f:number){
   const d=across.subVectors(o.at,o.eye),shift=d.length()*Math.tan(o.fov*Math.PI/360)*aspect*f
   d.set(-d.z,0,d.x).normalize().multiplyScalar(-shift)
   o.at.add(d);o.eye.add(d)
}
const across=new V()
const tilt=new V(),want={at:new V(),eye:new V(),fov:36}
