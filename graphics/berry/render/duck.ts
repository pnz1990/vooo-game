import {V} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'

// The Rubber Duck from the cellar of the factory. A little too big for a
// bath, and just right to be carried home on. It looks along +z.
export function rubberDuck(u:Fields){
   const b=new Draft(),yellow=0xf6c833,beak=0xe8762c
   loft(b,[[-.20,.05,.06,0,-.02],[-.19,.17,.20,0,-.02],[-.10,.27,.33,0,-.03],[.0,.28,.35,0,-.04],[.09,.22,.28,0,-.05],[.15,.11,.15,0,-.02],[.17,.02,.03,0,0]],yellow,{segments:26,steps:3,deform:p=>{if(p.z<-.14)p.y+=(-.14-p.z)*.62}})
   oval(b,new V(0,.27,.13),.165,.16,.165,yellow,{segments:22,steps:12})
   // A beak that smiles.
   loft(b,[[0,.075,.030,0,0],[.045,.082,.026],[.09,.060,.018],[.115,.02,.010]],beak,{segments:16,steps:2,origin:new V(0,.245,.27),deform:p=>{const y=p.y;p.y=p.z*1.0+Math.abs(p.x)*.22;p.z=y}})
   for(const s of [-1,1]){
      oval(b,new V(.072*s,.315,.262),.026,.034,.018,0x2b2320,{segments:12,steps:6});oval(b,new V(.080*s,.328,.277),.009,.011,.006,0xfff6dc,{segments:8,steps:4})
      petal(b,new V(.255*s,.04,.10),new V(.25*s,.10,-.30),new V(.02*s,-.10,0),0xe9b425,new V(.055*s,0,0))
   }
   const tuft=new V(0,.42,.12);for(const x of [-.03,0,.035])petal(b,tuft,new V(x*1.6,.50+.02*(x?0:1),.06),new V(.014,0,0),0xf9d95c)
   return b.mesh(celPaint(u,'rim=.3;wrap=.2;add=base*.10;'),'Rubber Duck')
}
