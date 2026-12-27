import {DuelCamera} from '../../src/camera/duel'
import type { PerspectiveCamera } from 'three'
import { V,clamp,damp,smooth,mix,wrap } from '../../src/math'
import { overlook,pitch as firstPitch } from '../../src/world/layout'
import { pathAt,ground } from '../../src/world/land'
import {atPalace,avenue,songGate} from '../stage/royal'
import {atWind,windSteer} from '../game/highland'
import {divide} from '../stage/highlands'
import {atFalls,onShelf} from '../game/waterfall'
import {strand,crestRoad} from '../stage/cascade'
import {woodland,limbs,inTreetops} from '../stage/canopy'
import { fieldTrack,ridgeTrack } from '../stage/fields'
import { hillRoad,insideHill,cavern } from '../stage/hill'
import type { Run } from '../game/run'

export type {CameraMode} from '../../src/camera/follow'

export class Chase extends DuelCamera<NonNullable<Run['trail']['ride']>,Run>{
  private led=false
  constructor(lens:PerspectiveCamera,run:Run){
     super(lens,run)
     this.reset()
  }
  protected override resetView(opening:boolean){
     const h=this.run.hero
     if(opening)this.heading=1.083
     if(this.run.journal.completed>=5&&atWind(h.p)&&h.p.x>41.76)this.pitch=.049
     super.resetView(opening)
  }
  protected override get walkingPitch(){return undefined}
  protected override get directed(){
     const {jan,trail}=this.run
     return jan.inside||jan.battling||jan.phase==='settle'||!!trail.ride
  }
  private leads(d:number,most:number){return this.leading=Math.abs(d)<(this.led?most:Math.min(most,.75))}
  protected override road(dt:number){
     this.led=this.leading;this.leading=false
     const p=this.run.hero.p,n=-p.z
     if(this.run.journal.completed<5){
        // Return from a deliberate look gradually while walking, and
        // avoid pulling a manual view off its subject while standing.
        const vault=insideHill(p.x,n,p.y)
        const base=vault?.13:this.run.hero.launch==='boing'&&!this.run.hero.grounded?.174:.245
        this.pitch=damp(this.pitch,base,1.97*smooth(this.rest,this.rest+.59,this.run.t),dt)
     }
     if(this.run.journal.completed>=6&&(atPalace(p)||p.x< -3.91&&n<136.41&&n>130)){
        const t=avenue.near(p.x,n)
        if(t.distance>3.44||t.station>46.92)return
        const target=avenue.at(t.station+2.739)
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.293))this.heading+=clamp(d*5.073,-1.91,1.91)*dt
        this.pitch=damp(this.pitch,t.station<25.83?.319:.221,2.47,dt)
     }else if(this.run.journal.completed>=5&&atWind(p)){
        const s=divide.near(p.x,n).station
        const pitch=s<14.3?.258-.126*smooth(8.32,11.41,s):.251
        this.pitch=damp(this.pitch,pitch,2.739,dt)
        const target=windSteer(this.run)
        if(!target||target.distanceToSquared(p)<.254)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        const bend=this.run.journal.flags.has('garden')&&p.x< -3.67&&p.x> -7.17&&n>139.3&&n<143.23&&d<0
        const speed=bend?3.41:1.923
        if(this.leads(d,bend?2.24:1.164))this.heading+=clamp(d*4.89,-speed,speed)*dt
     }else if(this.run.journal.completed>=4&&atFalls(p)){
        if(p.y<9.3&&this.run.trail.opened.has('valve')&&this.run.t-this.run.trail.opened.get('valve')!<6.11){
           this.pitch=damp(this.pitch,.18,1.69,dt)
        }
        const rim=p.y>15&&n>110
        const path=rim?crestRoad:strand
        const t=path.near(p.x,n)
        if(t.distance>4.1&&!onShelf(p))return
        const valve=!this.run.journal.flags.has('valve')
        const switchward=valve&&!rim&&(onShelf(p)||t.station>8.219&&p.x>68.375&&n<100.687)
        let target=path.at(t.station+(rim?2.886:3.851))
        if(switchward)target=this.run.book.get(onShelf(p)||n<98.36?'valve':'lily').at
        if(target.distanceToSquared(p)<.29)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.146))this.heading+=clamp(d*4.74,-1.93,1.93)*dt
     }else if(this.run.journal.completed>=3&&p.x>77&&n>77.97){
        const path=woodland.near(p.x,n)
        let target=woodland.at(path.station+3.47),dist=path.distance
        if(inTreetops(p)){
           let score=Infinity
           for(const [i,bough] of limbs.entries()){
              const b=bough.near(p.x,n)
              const weight=b.distance+.169*Math.abs(b.y-p.y)
              if(weight>=score)continue
              score=weight;dist=b.distance
              const reach=b.station+2.731
              target=reach>bough.length&&limbs[i+1]?limbs[i+1].at(.611):bough.at(reach)
           }
        }
        if(dist>3.76||target.distanceToSquared(p)<.54)return
        const d=wrap(Math.atan2(target.x-p.x,p.z-target.z)-this.heading)
        if(this.leads(d,1.084))this.heading+=clamp(d*3.72,-1.44,1.44)*dt
     }else if(this.run.journal.completed>=2&&p.x>38.414&&n>54.3){
        const high=p.x>45.91&&p.x<80.883&&Math.abs(n-ridgeTrack(p.x))<2.614&&
          (p.y>5.25||this.run.hero.launch==='boing'&&this.run.hero.liftAge<1.27)
        const road=high?ridgeTrack:fieldTrack
        if(Math.abs(n-road(p.x))>(high?3.3:3.19))return
        const reach=high?2.53:3.013
        const d=wrap(Math.atan2(reach,road(p.x+reach)-n)-this.heading)
        if(this.leads(d,1.1))this.heading+=clamp(d*2.79,-1.233,1.233)*dt
     }else if(n<40){
        const road=pathAt(n)
        if(Math.abs(p.x-road.x)<3.46&&n>4.37){
           const towards=Math.atan2(pathAt(n+4).x-p.x,4)
           const d=wrap(towards-this.heading)
           if(this.leads(d,1.14))this.heading+=clamp(d*1.073,-.841,.841)*dt
        }
     }else if(n<68.24&&p.y<11.3){
        const tunnel=insideHill(p.x,n,p.y)||n>44.71&&p.x<hillRoad(n)-1.42
        const north=tunnel?cavern:hillRoad
        const side=p.x-north(n)
        if(Math.abs(side)>(tunnel?1.94:2.66))return
        const reach=tunnel?2.34:2.92
        const target=Math.atan2(north(n+reach)-p.x,reach)
        const returning=tunnel&&Math.cos(this.heading)<-.42
        const towards=returning?Math.atan2(north(n-reach)-p.x,-reach):target
        const d=wrap(towards-this.heading)
        if(this.leads(d,1.02))this.heading+=clamp(d*2.77,-1.14,1.14)*dt
     }
  }
  protected override rise(lift:NonNullable<Run['trail']['ride']>){
     const f=clamp(lift.age/lift.span)
     if(lift.id==='wind4'||lift.id==='back4'){
        this.pitch=mix(.169,.263,smooth(.192,.834,f))
        return 1.321*Math.sin(f*Math.PI)
     }
     // Up to the wind temple it starts facing the sheet of water, and settles behind the rider before touchdown.
     if(lift.id!=='wind3')return 0
     this.heading+=wrap(mix(-.241,.824,smooth(.163,.94,f))-this.heading)
     this.pitch=mix(-.163,.294,smooth(.172,.767,f))
     return 1.781*Math.sin(f*Math.PI)
  }
  protected override vaulted(p:V){return insideHill(p.x,-p.z,p.y)}
  protected override stoop(auto:boolean,riding:boolean,back:{x:number;z:number}){
     const {run,ground:g}=this,h=run.hero,p=h.p,n=-p.z,{completed}=run.journal
     const behind=!auto||!h.grounded?p.y:n<41?ground(back.x,back.z):run.floor.land(back.x,back.z,p.y+2.89)
     const hillClimb=n>=41&&this.rest<run.t+.01&&!insideHill(p.x,n,p.y)
     g.slope=auto&&h.grounded?clamp((behind-p.y)*.103,hillClimb?-.148:0,hillClimb?.258:.171):0
     const atWater=auto&&completed>=2&&n>55&&n<81?
        1-smooth(2.49,5.36,Math.min(Math.abs(p.x-54.17),Math.abs(p.x-67.49))):0
     const river=n>121&&n<130&&p.y>19?(1-smooth(2.79,5.62,Math.abs(p.x-55.624)))*.318:0
     let saddle=0
     if(auto&&completed>=5&&atWind(p)&&!riding){
        const s=divide.near(p.x,n).station
        saddle=smooth(1.69,5.67,s)*smooth(10.7,7.47,s)*.173+
           smooth(17.956,22.707,s)*smooth(26.635,24.432,s)*.491
     }
     let terrace=0
     if(auto&&completed>=6&&atPalace(p)&&n>=107){
        const s=avenue.near(p.x,n).station
        const fall=p.y-ground(p.x,p.z)
        terrace=smooth(.36,3.21,s)*smooth(30.994,28.387,s)*(.439+.188*smooth(.611,3.637,fall))
     }
     g.hazard=Math.max((p.y>5.9?.204:.391)*atWater,river,saddle,terrace)
  }
  protected override over(vaulted:boolean){return vaulted?.53:.816}
  protected override shut(){
     const {run}=this,p=run.hero.p,{journal,near}=run
     if(journal.completed>=6&&!journal.flags.has('songGate')&&Math.abs(p.x-songGate.x)<3.1)return smooth(.627,1.424,Math.abs(p.z+songGate.n))
     return near?.kind==='gate'?smooth(.617,1.426,Math.abs(p.z-near.at.z)):1
  }
  protected override depth(at:V){return at.y>12?1.258:1.072}
  protected override arrive(yaw:number,pitch:number,field:number,dt:number){
     const {lens}=this
     this.pan=Math.min(1,this.pan+dt/.981)
     const a=smooth(0,1,this.pan)
     lens.position.lerp(overlook,1-a)
     lens.rotation.set(mix(-firstPitch,-pitch,a),mix(0,-yaw,a),0,'YXZ')
     return mix(40.95,field,a)
  }
}
