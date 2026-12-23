import {islandLook} from '../../berry/game/day'
import {Gait} from '../../berry/actors/gait'
import {Echo} from '../../berry/actors/echo'
import {Discovery,showTime} from '../../berry/actors/discovery'
import {conversation} from '../../berry/actors/conversation'
import type {Orders} from '../../berry/game/player'
import {smooth,type V} from '../../src/math'
import {centre} from './pitt'
import {about,entry} from '../stage/court'
import {Chase} from '../actors/chase'
import {overlay} from '../actors/poses'
import {parasol} from '../../berry/actors/parasol'
import {dewFlask} from '../../berry/render/flask'
import {cherryTwins,cometScarf,heartPetal,magnetBlossom,stormBuckler,treasureBell} from '../render/gifts'
import {slingshot} from '../../berry/actors/sling'
import {Boughs} from '../render/boughs'
import {Heaven} from '../render/heaven'
import {Realm} from '../render/realm'
import {Works} from '../render/works'
import {landing,lookout,titleView} from '../stage/isles'
import {glows,hearts} from '../stage/glows'
import {lamps} from '../stage/lamps'
import {hourAt} from './sky'
import {Directory} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run,tick} from './run'

const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
export const cherryLook={...islandLook,cloud:1,exposure:0,haze:1} as const

export class Chapter{
   readonly book=new Directory()
   readonly g:Heaven
   readonly realm:Realm
   readonly run:Run
   readonly garden:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   private boughs:Boughs
   private shade:ReturnType<typeof parasol>
   private magnet:ReturnType<typeof magnetBlossom>
   playing=false
   clock=0
   private remainder=0
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      const g=this.g=new Heaven(canvas,lamps,glows,hearts,qa)
      this.realm=new Realm(g,this.book)
      const run=this.run=new Run(new Floor(this.book,this.realm.solids,this.realm.veil),journal)
      this.garden=new Works(g,run,this.realm)
      const prize=slingshot(g.u),shade=this.shade=parasol(g.u)
      prize.scale.setScalar(1.24);shade.scale.setScalar(.92)
      const petal=()=>({node:heartPetal(g.u),wide:.11,level:.75}),magnet=this.magnet=magnetBlossom(g.u)
      this.discovery=new Discovery(g,run,{sling:{node:prize,wide:.12,level:.69},parasol:{node:shade,wide:.10,level:.62},
         nookChest:{node:treasureBell(g.u),wide:.13,level:.74},fallChest:{node:magnet,wide:.15,level:.77},denChest:{node:dewFlask(g.u),wide:.10,level:.74},
         nicheChest:petal(),westChest:petal(),cloudChest:petal(),roostChest:petal(),loftChest:{node:cherryTwins(g.u),wide:.15,level:.75},
         barrowChest:{node:stormBuckler(g.u),wide:.236,level:.66},cradleChest:{node:cometScarf(g.u),wide:.15,level:.74}})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      this.lens=new Chase(g.camera,run)
      Object.assign(g.state,cherryLook)
      g.shades.cycling=true
      this.boughs=new Boughs(g.u)
      g.scene.add(this.boughs.root)
      g.bloom([this.realm.open,this.garden.clouds.root,this.garden.leaf,this.boughs.root],[this.realm.hall],[this.realm.trunk])
      this.realm.flood()
      g.direct=t=>{
         g.focus.copy(run.showEnd?centre:run.jan.story?run.jan.p:run.hero.p).y+=.423
         g.room.hero.node.visible=g.room.spirit.node.visible=!run.showEnd
         g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
         g.room.hero.case.visible=true
         this.garden.render(t)
         this.boughs.render(g.camera.aspect,this.playing?1-this.lens.opening:0)
      }
      this.overlook()
   }
   // The save may be anywhere in the sky. Stage the same title shot every
   // time, and load the actual place when the page opens into play.
   overlook(){
      this.playing=false
      this.run.hero.set(landing,Math.PI-.16)
      this.align(false)
      this.g.state.hour=hourAt(0)
   }
   start(pan=true){
      this.g.shades.dirty()
      if(!this.playing)this.run.resume()
      this.playing=true
      this.g.state.focus=0
      this.align(pan&&this.run.journal.checkpoint==='home')
   }
   align(pan=false){
      const h=this.run.hero
      this.discovery.close()
      this.g.state.hour=hourAt(this.run.journal.clock)
      this.pip.reset(this.run)
      this.lens.reset(pan)
      this.gait.reset(h)
      this.pose(tick)
      this.remainder=0
   }
   private pose(dt:number){
      const {run}=this
      this.gait.pose(run.hero,this.clock,dt,run.down>0?1:0)
      overlay(this.g.room.hero,run,this.clock)
   }
   locate(at:V,bearing:number,pitch=.245){
      this.run.hero.set(at,Math.PI-bearing)
      this.align(false)
      this.lens.pitch=pitch
      this.lens.render(.81)
   }
   finishPrize(){
      this.discovery.close()
      this.gait.reset(this.run.hero)
      this.pose(tick)
      this.pip.reset(this.run)
      this.lens.render(tick)
   }
   private reveal(dt:number,skip=false){
      const {trail,hero}=this.run,t=trail.revealAge
      this.clock+=dt
      trail.revealAge+=dt
      if(t<.787&&trail.revealAge>=.787)this.run.cue('itemGet',hero.p)
      if(trail.revealAge>=showTime||skip&&t>.21)this.finishPrize()
   }
   move(orders:Orders,elapsed=tick,paint=true){
      const {run}=this
      if(run.trail.prize){
         this.reveal(elapsed,orders.interact||orders.jump)
         orders.interact=orders.bonk=orders.jump=orders.shoot=false
         if(paint)this.draw()
         return
      }
      this.remainder+=elapsed
      const steps=Math.floor(this.remainder/tick+1e-8)
      this.remainder-=steps*tick
      for(let k=0;k<steps;k++){
         const spill=run.spill,down=run.down
         run.step(orders)
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){
            this.pip.reset(run)
            this.gait.reset(run.hero)
            this.lens.recover()
         }
         if(run.trail.guide){
            if(this.lens.mode==='auto'&&!run.trail.ride)this.lens.point(run.trail.guide,run.trail.aside)
            this.pip.show(run.trail.guide)
            run.trail.guide=undefined;run.trail.aside=0
         }
         if(run.gifts.call){this.pip.show(run.gifts.call);run.gifts.call=undefined}
         if(run.tips.call){this.pip.show(run.tips.call);run.tips.call=undefined}
         orders.bonk=orders.jump=orders.interact=orders.shoot=false
         this.clock+=tick
         this.pose(tick)
         this.pip.follow(run,this.lens.angle,this.clock,tick)
         if(run.jan.story||run.trail.prize)break
      }
      if(steps>0){
         this.g.state.hour=hourAt(run.journal.clock)
         this.lens.render(steps*tick)
         if(run.trail.prize)this.discovery.begin()
      }
      if(paint)this.draw()
   }
   draw(){
      const {run}=this,camera=this.g.camera,a=camera.aspect
      if(!this.playing){
         // Both the title and the first travelling shot share the overlook.
         this.pose(tick)
         const pip=this.pip.pip,t=still()?0:this.clock
         pip.node.position.set(landing.x+.74+.052*Math.sin(t*1.47),landing.y+1.42+.078*Math.cos(t*2.21),landing.z-.2)
         pip.node.rotation.set(-.064,-2.4+Math.sin(t*.824)*.31,-.107,'YXZ')
         pip.node.scale.setScalar(.758)
         pip.animate(t,1,0,.19)
         camera.position.copy(lookout)
         const view=titleView(a)
         camera.rotation.set(-view.pitch,-view.yaw,0,'YXZ')
         camera.fov=view.fov
         camera.updateProjectionMatrix();camera.updateMatrixWorld()
      }
      if(run.showEnd){
         // What stays on the page: the floor, the two of them on it, and the
         // tree they all danced under.
         const portrait=a<=1,ease=still()?1:smooth(.17,1.93,run.t-run.checkpointTime),reach=portrait?15.5:Math.max(12.4,17/a),eye=about(portrait?.2:entry+.34,reach,centre.y+3.1-.5*ease)
         camera.position.copy(eye);camera.lookAt(centre.x,centre.y+2.2,centre.z);camera.fov=portrait?60:49
         camera.setViewOffset(a,1,portrait?0:-.232*a*ease,portrait?.226*ease:0,a,1)
         camera.updateMatrixWorld()
      }else if(camera.view?.enabled)camera.clearViewOffset()
      if(run.jan.story)conversation(camera,this.g.room.hero,this.g.room.spirit,run,this.clock,still())
      if(run.trail.prize){
         if(run.trail.prize.id==='parasol')this.shade.userData.show(run.trail.revealAge)
         if(run.trail.prize.id==='fallChest')this.magnet.userData.show(run.trail.revealAge)
         this.discovery.render(this.clock)
      }
      this.g.draw(this.clock)
   }
}
