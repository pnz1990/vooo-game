import {V,TAU,clamp,damp,smooth} from '../../src/math'
import {anchors,at,far,knot} from '../stage/plan'
import {bulbs,thorn} from './spots'
import type {Run} from './run'

// The roots of the jungle next door. They came in through the walls because
// the machine was hurting them, and what they could reach they held on to:
// first a thorn of their own, and then the machine's fourth wheel.
export const burn=6.4
export {bulbs,thorn}
export class Roots{
   // How long each of the three bulbs in the chamber still glows.
   readonly glow=[0,0,0]
   readonly shaken=[9,9,9]
   // The third one opens and shuts like a flower.
   petals=0
   // How far the chamber has let go, and how far the knot has opened.
   open=0;bloom=0
   // How many strands of the three thick roots are cut.
   readonly strands=[0,0,0]
   readonly cutAge=[9,9,9]
   t=0
   constructor(readonly r:Run){this.reset()}
   has(id:string){return this.r.journal.flags.has(id)}
   get left(){return anchors.filter(o=>!this.has(o.id)).length}
   reset(){
      this.glow.fill(0);this.open=Number(this.has('rootsOpen'));this.bloom=Number(!this.left)
      anchors.forEach((o,i)=>{this.strands[i]=this.has(o.id)?3:0;this.cutAge[i]=9})
   }
   bulb(i:number,out=new V()){
      out.copy(bulbs[i])
      if(i===1){out.x+=2.1*Math.sin(this.t*TAU/4.6);out.y+=.45*(1-Math.cos(this.t*TAU/2.3))*.5}
      return out
   }
   // A pebble finds a bulb.
   hit(i:number){
      const {r}=this,p=this.bulb(i,this.at)
      this.shaken[i]=0
      if(i===2&&this.petals<.45){r.cue('pebbleTink',p);r.trail.once('petals','It is shut! Wait until it opens.',3);return}
      this.glow[i]=burn
      const lit=this.glow.filter(g=>g>0).length
      r.cue('coin',p,[62,69,74][lit-1])
      if(lit===1)r.trail.once('bulbs','It glows, but not for long. All three of them at once!',4.2)
      if(lit<3)return
      r.journal.flags.add('rootsOpen');r.dirty=true
      r.trail.deep.loosen()
   }
   strike(i:number){
      const {r}=this,o=anchors[i]
      this.cutAge[i]=0;this.strands[i]++
      r.cue('briar',at(o.x,o.n,7.6))
      if(this.strands[i]<3)return
      r.journal.flags.add(o.id);r.dirty=true
      r.trail.deep.severed()
   }
   step(dt:number){
      this.t+=dt
      for(let i=0;i<3;i++){this.shaken[i]+=dt;this.cutAge[i]+=dt;if(!this.has('rootsOpen'))this.glow[i]=Math.max(0,this.glow[i]-dt);else this.glow[i]=damp(this.glow[i],burn,3,dt)}
      const f=(this.t%4.4)/4.4
      this.petals=this.has('rootsOpen')?1:smooth(.08,.22,f)*smooth(.80,.68,f)
      const scene=this.r.trail.scene
      this.open=damp(this.open,Number(this.has('rootsOpen')&&!(scene?.id==='loosen'&&scene.age<.8)),1.8,dt)
      const to=Number(!this.left)
      this.bloom=scene?.id==='bloom'?smooth(1.2,5.4,scene.age):this.bloom+clamp(to-this.bloom,-dt,dt*.5)
   }
   // Where the wheel hangs. When the knot opens it comes down to the ground.
   get height(){return knot.y+(far.y+.95-knot.y)*smooth(.08,.82,this.bloom)-.32*(3-this.left)*(1-this.bloom)}
   private at=new V()
}
