import {expect,it} from 'vitest'
import {Object3D,PerspectiveCamera,Scene} from 'three'
import {Discovery} from '../berry/actors/discovery'
import {cap,inset,isles} from '../cherry/stage/isles'
import {lights} from '../src/render/field'
import {TAU,V} from '../src/math'
import {fresh} from './orchard'

// A prize is worth a look. Wherever he opens a chest from, and wherever the
// lens was before, it ends up in the open, close to him, with nothing between
// them, and not in the soil of the isle next door.
const open=['sling','cloudBell','pondBell','highBell','orchardGate','rootDoor','light2','light3','light4','caps','sealLight','sealGlow','bloom','parasol']
it('shows every prize from the open air',()=>{
   ;(globalThis as {matchMedia?:unknown}).matchMedia=()=>({matches:false})
   const run=fresh('light1',5,open,5),camera=new PerspectiveCamera(49,16/9,.045,1850),spirit=new Object3D(),rock=run.floor.contact!.world,bad:string[]=[]
   const show=new Discovery({u:lights(),scene:new Scene(),camera,room:{spirit:{node:spirit}},state:{},film:{}} as never,run)
   let seen=0
   for(const o of run.book.places)if(o.kind==='chest'){
      let tries=0
      for(let k=0;k<12;k++){
         const a=(o.angle??0)+k*TAU/12,x=o.at.x+Math.sin(a)*1.25,z=o.at.z+Math.cos(a)*1.25,y=run.floor.surface(x,z,o.at.y+.9)
         if(!(Math.abs(y-o.at.y)<.8))continue
         run.hero.set(new V(x,y,z),0)
         if(run.floor.contact!.penetration(run.hero.p)>.03||rock.hit(new V(x,y+.9,z),new V(o.at.x-x,0,o.at.z-z).normalize(),.9))continue
         tries++
         for(let q=0;q<8;q++){
            const b=q*TAU/8
            camera.position.set(x+3.6*Math.sin(b),y+2.4,z+3.6*Math.cos(b))
            run.trail.prize=o;show.begin()
            const eye=(show as unknown as {eye:V}).eye,to=new V(x,y+.9,z).sub(eye),far=to.length(),label=`${o.id} from ${k*30} deg, lens ${q*45}`
            seen++
            if(far<(o.id==='barrowChest'?1.35:1.7))bad.push(label+' is only '+far.toFixed(2)+' m away')
            if(rock.hit(eye,to.normalize(),far-.3,true))bad.push(label+' looks through a wall')
            for(const s of isles){const e=inset(s,eye.x,-eye.z);if(e>.05){const top=cap(s,eye.x,-eye.z,e);if(eye.y<top+.05&&eye.y>top-4)bad.push(label+' lies in the soil of '+s.id)}}
         }
      }
      expect(tries,o.id+' can be reached').toBeGreaterThan(0)
   }
   console.log(seen,'prizes shown',bad.length,'bad')
   expect(bad).toEqual([])
},60000)
