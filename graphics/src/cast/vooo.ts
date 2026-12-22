import * as T from 'three'
import {Rig} from './rig'
import {Scarf} from './scarf'
import {Face} from './face'
import {chestnut} from './hair'
import {limbs} from './costume'
import {satchel,tunic} from './tunic'
import {melodica} from './melodica'
import {himself} from './paint'
import type {Fields} from '../render/field'
import {V} from '../math'

export class Vooo{
  rig=new Rig()
  node=this.rig.node
  face:Face
  scarf:Scarf
  case:T.Group
  bag:T.Group
  constructor(readonly u:Fields){
    const {rig}=this
    this.face=new Face(u)
    this.scarf=new Scarf(u)
    this.case=melodica(u)
    this.bag=satchel(u)
    rig.head.add(this.face.mesh,chestnut(u))
    rig.chest.add(this.scarf.group,this.case)
    rig.root.add(this.bag)
    tunic(rig,u)
    limbs(rig,u)
    this.case.position.set(-.078,-.102,-.157)
    const long=new V(.401,-.916,.012).normalize()
    const face=new V(0,-.041,-1).normalize()
    const across=new V().crossVectors(face,long).normalize()
    face.crossVectors(long,across)
    this.case.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(long,across,face))
    this.case.scale.y=1.143
    this.bag.position.set(.198,.008,-.087)
    this.bag.scale.set(1.063,1.114,1.146)
    this.bag.rotation.set(-.186,2.844,-.276,'YXZ')
    himself(this.node)
  }
  // How hard the air he hangs in blows from below.
  updraft=0
  idle(t:number,inWorld:boolean){
    const {rig}=this
    const breath=Math.sin(t*2.16)
    rig.root.position.y=.572+.0016*breath
    rig.chest.rotation.x=.014*breath
    rig.waist.rotation.set(.082,-.066,.04)
    rig.head.rotation.set(-.037+.021*Math.sin(t*1.82),(inWorld?-.373:.057)+.043*Math.sin(t*.76),-.054+.019*Math.sin(t*.86))
    for(const {sign,hip,knee,ankle,shoulder,elbow,hand} of rig.limbs){
       hip.rotation.set(-.097,sign*.071,sign*(.143+.023*sign),'YXZ')
       knee.rotation.set(.187,0,0)
       ankle.rotation.set(-.09,sign*.262,-sign*(.143+.023*sign))
       shoulder.rotation.set(.157+sign*.046*breath,sign*.04,sign*(.349+.033*sign))
       elbow.rotation.set(-.32,0,-sign*.137)
       hand.rotation.set(.057,.167*sign,sign*.117)
    }
    this.animate(t)
  }
  animate(t:number,pace=0,speedY=0,yaw=0){
    this.face.animate(t,pace*.071)
    this.scarf.update(t,this.u.wind.value+.09*this.updraft,pace,speedY-this.updraft,yaw)
  }
}
