import {Adventure,type Overture} from '../../shell/adventure'
import {Gait} from '../../src/motion/gait'
import {Echo} from '../../src/motion/echo'
import {Discovery} from '../../src/cast/discovery'
import {V} from '../../src/math'
import {centre} from './pitt'
import {about,entry} from '../stage/court'
import {Chase} from '../actors/chase'
import {overlay} from '../actors/poses'
import {parasol} from '../../src/cast/parasol'
import {dewFlask} from '../../src/environment/flask'
import {cherryTwins,cometScarf,heartPetal,magnetBlossom,stormBuckler,treasureBell} from '../render/gifts'
import {slingshot} from '../../src/cast/sling'
import {rose} from '../../src/cast/swordplay'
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
import {Run} from './run'

export class Chapter extends Adventure<Run,Heaven,Chase>{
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
   protected override readonly lively
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      super()
      const g=this.g=new Heaven(canvas,lamps,glows,hearts,qa)
      this.realm=new Realm(g,this.book)
      const run=this.run=new Run(new Floor(this.book,this.realm.solids,this.realm.veil),journal)
      this.garden=new Works(g,run,this.realm)
      const prize=slingshot(g.u),shade=parasol(g.u)
      prize.scale.setScalar(1.24);shade.scale.setScalar(.92)
      const petal=()=>({node:heartPetal(g.u),wide:.11,level:.75}),magnet=magnetBlossom(g.u)
      this.lively={parasol:shade,fallChest:magnet}
      this.discovery=new Discovery(g,run,{roseCloud:{node:rose(g.u,2),wide:.09,level:.76},sling:{node:prize,wide:.12,level:.69},parasol:{node:shade,wide:.10,level:.62},
         nookChest:{node:treasureBell(g.u),wide:.13,level:.74},fallChest:{node:magnet,wide:.15,level:.77},denChest:{node:dewFlask(g.u),wide:.10,level:.74},
         nicheChest:petal(),westChest:petal(),cloudChest:petal(),roostChest:petal(),loftChest:{node:cherryTwins(g.u),wide:.15,level:.75},
         barrowChest:{node:stormBuckler(g.u),wide:.236,level:.66},cradleChest:{node:cometScarf(g.u),wide:.15,level:.74}})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      this.lens=new Chase(g.camera,run)
      g.useIslandLook()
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
   protected readonly overture:Overture={hero:landing,yaw:Math.PI-.16,pip:{at:[.74,1.42,-.2],turn:-2.4,lean:-.107},eye:lookout,view:titleView}
   protected hour(clock:number){return hourAt(clock)}
   protected override overlay(){overlay(this.g.room.hero,this.run,this.clock)}
   // What stays on the page: the floor, the two of them on it, and the tree they
   // all danced under.
   protected override farewell(ease:number,portrait:boolean,a:number){
      return {eye:about(portrait?.2:entry+.34,portrait?15.5:Math.max(12.4,17/a),centre.y+3.1-.5*ease),look:new V(centre.x,centre.y+2.2,centre.z),fov:portrait?60:49}
   }
}
