import {Draft} from '../../src/art/mesh'
import {Mason} from '../../src/environment/masonry'
import type {Fires} from '../../src/gameplay/fire'
import {PaintedWalls} from '../../src/gameplay/paintedwall'
import {V} from '../../src/math'
import {fireBowl,rim} from '../../src/render/flames'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {bronzeOf,ruinOf} from '../../src/render/wildwood'
import {painted,relay} from '../stage/crossing'
import {frescoes} from '../stage/frescoes'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'

// Three painted walls, and what is on them has long been grown over. Fire is
// near the first of them, on the far side of her breath from the second, and a
// long way from the third: there a bowl stands halfway.
const says=[
   'Somebody very big, with leaves on her head. And look, everybody is waving at her!',
   'A hill that sleeps while they play the drum for it. A funny hill. It has a nose.',
   'They are building the temple! But what is that down there, inside the hill?'
]
export function walls(r:Run,isle:Isle,fires:Fires<Place>){
   const {site}=isle,m=new Mason(41,[0x857c92,0x928799,0x776d86,0x8d8496]),bronze=new Draft(),foot=new V(relay.x,ground(relay.x,relay.n),-relay.n)
   const part=r.trail.add(new PaintedWalls<Place,never>(r as never,site as never,fires,m,painted.map((o,i)=>({...o,picture:frescoes[i],says:says[i]}))))
   m.block(foot.clone().add(new V(0,.16,0)),new V(.52,.30,.52),{yaw:.5,round:.09,cells:3})
   fireBowl(bronze,foot.clone().add(new V(0,.44,0)),1);fires.add({bowls:[{id:'wallRest',at:foot.clone().add(new V(0,.48+rim,0)),reach:1.75}]})
   site.set(m.mesh(ruinOf(site.u),'Painted walls'));site.set(bronze.mesh(bronzeOf(site.u),'Fire bowl on the way'))
   return part
}
