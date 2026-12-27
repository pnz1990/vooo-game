import {DuelCamera} from '../../src/camera/duel'
import type {PerspectiveCamera} from 'three'
import {V,clamp,damp,smooth,mix,wrap} from '../../src/math'
import {eastWay,hall,indoors,lava,mine,onHall,rimRoad,shoulder,slopes,westWay} from '../stage/mountain'
import {gardenRoads,landing,landingView,lookout,lookAcross} from '../stage/gardens'
import type {Run} from '../game/run'

// Berry Island's camera, taught the shape of a mountain: it follows the
// nearest trail, walks round the halls and looks down when lava is close.
const roads=[slopes,westWay,eastWay,shoulder,rimRoad]
export class Chase extends DuelCamera<NonNullable<Run['trail']['ride']>,Run>{
  constructor(lens:PerspectiveCamera,run:Run){
     super(lens,run,{steering:'trail',pullPivot:false})
     this.reset()
  }
  protected override get directed(){return this.run.jan.inside||!!this.run.trail.ride}
  protected override get walkingPitch(){
     const {p}=this.run.hero
     return indoors(p.x,-p.z,p.y)?.17:.255
  }
  protected override road(dt:number){
     const p=this.run.hero.p,n=-p.z
     const target=this.ahead(p.x,n,p.y)
     if(!target||target.distanceToSquared(p)<.3)return
     const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
     // Walking back down a trail is as good as walking up it.
     if(n< -7&&Math.abs(d)<1.38){
        const corner=1.48+.238*clamp(this.run.hero.pace-3,0,4)
        this.heading+=clamp(d*4.36,-corner,corner)*dt
     }else if(Math.abs(d)<1.12)this.heading+=clamp(d*3.6,-1.5,1.5)*dt
  }
  private ahead(x:number,n:number,y:number){
     const out=this.target
     const r=Math.hypot(x-hall.x,n-hall.n)
     if(x>14.2&&x<21.1&&n>62.64&&n<66.51&&y>13.6&&y<18.69&&Math.abs(Math.sin(this.heading))>.69){
        const east=Math.sin(this.heading)>0
        return out.set(east?21.65:14.57,15,east?-65.78:-64.38)
     }
     if(r<hall.r&&y<24){
        if(r<hall.pillar+3)return
        const a=this.run.trail.turn(),way=Math.cos(this.heading+a*Math.PI/180+Math.PI/2)>0?1:-1
        const [tx,tn]=onHall(a+way*17,11.5)
        return out.set(tx,y,-tn)
     }
     if(n>126&&indoors(x,n,y)){
        // Whichever tunnel points most nearly where the player is looking.
        let best=.45,found=false
        for(const m of mine.rooms){
           const dx=m.b[0]-m.a[0],dn=m.b[1]-m.a[1],l=Math.hypot(dx,dn)
           if(l<.1)continue
           const f=clamp(((x-m.a[0])*dx+(n-m.a[1])*dn)/(l*l))
           if(Math.hypot(x-m.a[0]-f*dx,n-m.a[1]-f*dn)>m.r)continue
           const look=(Math.sin(this.heading)*dx+Math.cos(this.heading)*dn)/l
           if(Math.abs(look)<best)continue
           best=Math.abs(look);found=true
           const g=f+Math.sign(look)*2.8/l
           out.set(m.a[0]+dx*g,y,-(m.a[1]+dn*g))
        }
        return found?out:undefined
     }
     let near=3.3,road
     for(const c of n< -7?gardenRoads:roads){const s=c.near(x,n);if(s.distance<near&&Math.abs(s.y-y)<3.4){near=s.distance;road=c}}
     if(!road)return
     const s=road.near(x,n),a=road.at(s.station-.3),b=road.at(s.station+.3)
     const way=Math.sin(this.heading)*(b.x-a.x)-Math.cos(this.heading)*(b.z-a.z)<0?-1:1
     const at=s.station+way*3.1
     if(at<0||at>road.length)return n< -7?lookAcross(road,at,out):undefined
     return road.at(at,0,out)
  }
  protected override rise(lift:NonNullable<Run['trail']['ride']>,dt:number){
     const f=clamp(lift.age/lift.span),far=lift.span>3
     const to=lift.vent.target!
     this.heading+=wrap(Math.atan2(to.x-lift.from.x,lift.from.z-to.z)-this.heading)*(1-Math.exp(-dt*2.7))
     this.pitch=lift.vent.ferry?mix(.036,.294,smooth(.42,.96,f)):mix(far?-.18:.1,far?.42:.3,smooth(.16,.8,f))
     return (far?3.4:1.2)*Math.sin(f*Math.PI)
  }
  protected override vaulted(p:V){return indoors(p.x,-p.z,p.y)}
  protected override stoop(auto:boolean,riding:boolean,back:{x:number;z:number},dt:number){
     const {run,ground:g}=this,h=run.hero,p=h.p,n=-p.z,vaulted=this.vaulted(p)
     const behind=!auto||!h.grounded?p.y:run.floor.land(back.x,back.z,p.y+2.89)
     g.slope=auto&&h.grounded&&!vaulted?clamp((behind-p.y)*.103,-.13,.22):0
     // Look down into the fire a little before the next jump.
     let burning=0
     if(auto&&!riding){
        const si=Math.sin(this.bearing),co=Math.cos(this.bearing)
        for(const d of [1.4,2.6,3.8]){
           const a=p.x+si*d,b=n+co*d
           if(lava(a,b)>run.floor.land(a,-b,p.y+1))burning=Math.max(burning,smooth(4.6,1.4,d))
        }
        const keys=p.x>17&&p.x<31.5&&n>62&&n<78.3&&p.y<23
        burning*=keys?.35:vaulted?.2:.34
     }
     g.hazard=damp(g.hazard,burning,3.4,dt)
  }
  protected override over(vaulted:boolean){return vaulted?.5:.76}
  protected override shut(){const {near,hero}=this.run;return near?.kind==='gate'?smooth(.617,1.426,near.at.distanceTo(hero.p)):1}
  protected override depth(){return 1.16}
  protected override arrive(yaw:number,pitch:number,field:number,dt:number){
     const {lens,aim,arm,run}=this
     this.pan=Math.min(1,this.pan+dt*(.46+.184*run.hero.pace))
     const a=smooth(0,1,this.pan)
     // Open on the whole mountain, then settle behind Vooo.
     // Orbit the moving shoulder from the very first step. A chord
     // through the camera arc used to push the player out of frame.
     const dx=lookout.x-landing.x,dz=lookout.z-landing.z
     const entry=Math.atan2(-dx,dz),arc=entry+wrap(yaw+this.sidestep-entry)*a
     const reach=mix(Math.hypot(dx,dz),this.distance*Math.cos(pitch),a)
     const height=mix(lookout.y-landing.y-.941,Math.sin(pitch)*this.distance,a)
     arm.set(-Math.sin(arc)*reach,height,Math.cos(arc)*reach)
     const r=arm.length(),limit=run.floor.cameraDistance(aim,arm)
     lens.position.copy(aim).addScaledVector(arm,mix(1,Math.min(1,limit/r),smooth(0,.54,a)))
     lens.rotation.set(mix(-landingView.pitch,-pitch,a),-arc+(entry-landingView.yaw)*(1-a),0,'YXZ')
     return mix(landingView.fov+16*smooth(1.15,.495,lens.aspect),field,a)
  }
}
