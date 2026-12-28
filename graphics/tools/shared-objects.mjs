// Exercise objects as built by the actual chapters, including the local song,
// tinting and how the prop is selected by each island's visibility system.
import {withViewer,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

process.env.ISLAND='1'
const {ROOT,LEVELS,KINDS,STRICT,HOUR,YAW}=process.env
const types=KINDS?.split(',')??['lantern','lit','sign','back','chest','open','tablet','awake','stall','spring','mushroom','gem','star','heart','shield','container']
// Its place is only there late in the story: `tools/play.mjs` comes by.
const later=(name,kind)=>/grape|cotton/.test(name)&&kind==='container'
for(const name of LEVELS?.split(',')??['berry','volcano','cherry','banana','grape','cotton']){
   process.env.CHAPTER=name
   if(ROOT)process.env.SITE=ROOT+'/'+name+'/'
   await withViewer(async page=>{
      const report=await page.evaluate(()=>{
         const {run,garden,works}=island,{props,treasure,buckler}=garden??works.fittings
         const groups={},all=new Set()
         const kinds=['lantern','sign','chest','tablet','stall','spring','mushroom']
         const wanted=run.book.places.filter(o=>kinds.includes(o.kind))
         const missing=wanted.filter(o=>!props.get(o)).map(o=>o.id)
         const baskets=treasure.batch
         const items=new Set(baskets.flatMap(b=>b.items))
         const omitted=run.book.items.filter(o=>!items.has(o)).map(o=>o.id)
         for(const [o,prop] of props){
            if(!kinds.includes(o.kind))continue
            const group=groups[o.kind]??={ids:[],roots:[],geos:new Set(),arrays:new Set(),meshes:0,triangles:0}
            group.ids.push(o.id)
            group.roots.push(prop.userData.shared)
            prop.traverse(m=>{
               if(!m.isMesh)return
               const geo=m.geometry
               group.meshes++
               group.triangles+=(geo.index?.count??geo.attributes.position.count)/3
               group.geos.add(geo)
               for(const a of [geo.index,...Object.values(geo.attributes)])if(a){group.arrays.add(a.array.buffer);all.add(a.array.buffer)}
            })
         }
         const bytes=set=>Array.from(set).reduce((n,b)=>n+b.byteLength,0)
         for(const o of Object.values(groups)){
            o.geometries=o.geos.size;o.bytes=bytes(o.arrays)
            delete o.geos;delete o.arrays
         }
         return {groups,missing,omitted,expected:[...new Set([...wanted,...items].map(o=>o.kind)),'open','shield','container'],shared:treasure.root.userData.shared,shield:buckler?.userData.shared,
            items:run.book.items.length,bytes:bytes(all),shots:{}}
      })
      for(const kind of types){
         if(later(name,kind))continue
         const shot=await page.evaluate(({kind,name,hour,angle})=>{
            const {g,run}=island,garden=island.garden??island.works.fittings,{renderer,camera}=g,{hero,journal:j}=run
            const type=({open:'chest',back:'sign',lit:'lantern',awake:'tablet'})[kind]??kind
            const target=[...garden.props.keys()].find(o=>o.kind===type&&o.id!=='yardChest'&&o.id!=='cap')
            const item=run.book.items.find(o=>o.kind===type&&o.id!=='seed1')
            const reward=type==='container'?g.scene.getObjectByName('Heart Container')?.parent:null
            if(!target&&!item&&type!=='shield'&&!reward)return
            if(item?.when)j.flags.add(item.when)
            const root=target?garden.props.get(target):item?garden.treasure.root:reward??garden.buckler
            if(!root)throw Error('Missing '+kind)
            const at=target?.at??item?.at??(reward?run.jan.gift:run.book.places.find(o=>o.kind==='lantern').at)
            const [rise,away,side,tilt]={
               lantern:[.92,2.84,.45,.2],sign:[.58,1.97,.21,.22],
               chest:[.49,1.95,.52,.27],open:[.54,2.14,.67,.58],
               tablet:[1.08,3.68,.26,.11],stall:[.65,3.21,.27,.2],
               spring:[.45,2.81,.5,.33],mushroom:[.45,2.91,.48,.31],
               gem:[0,1.24,.12,.12],star:[.07,1.15,.12,.12],heart:[.08,1.21,.12,.12],
               shield:[.83,2.48,.52,.25],
               container:name==='cherry'||name==='volcano'?[.75,2.33,.24,.07]:[1.04,2.88,.24,.07]
            }[kind==='open'?'open':type]
            const yaw=(target?root.rotation.y:0)+side+(kind==='back'?Math.PI:0)+angle
            const axis=at.clone().set(Math.sin(yaw),0,Math.cos(yaw))
            const centre=at.clone();centre.y+=rise
            const h=at.clone()
            if(target||reward){h.x-=3.5*axis.z;h.z+=3.5*axis.x}
            if(item)h.addScaledVector(axis,.34)
            if(type==='shield'){
               h.x+=1;centre.x+=1
               axis.set(.22,0,-1)
            }
            // Aim the actual chapter camera and use its light and post passes.
            j.completed=target?.area??0
            if(reward){
               j.completed=run.limit-1
               j.flags.add('memory')
               j.flags.delete('container')
            }
            if(type==='chest'&&kind==='open'){
               j.flags.add(target.id);run.trail.opened.set(target.id,-8)
            }
            if(type==='shield')j.flags.add('shield')
            if(kind==='lit'){j.completed=target.area+1;j.checkpoint=target.id}
            if(kind==='awake')j.flags.add(name==='berry'?'sprout':name==='volcano'?'ember':'tablet')
            if(type==='tablet'&&name==='banana')for(const id of ['roof','clock','draft','light4','spineOn'])j.flags.add(id)
            island.clock=kind==='lit'||kind==='awake'?3.7:2.7
            island.locate(h,0,.23)
            if(type==='shield'){hero.guard=true;hero.brace=1}
            for(let i=0;i<6;i++)island.pose(1/120)
            g.room.group.visible=type==='shield'
            g.state.hour=hour??(type==='lantern'?17.1:14)
            g.shades.dirty()
            if(g.lake)g.lake.last=-100
            camera.position.copy(centre).addScaledVector(axis,away);camera.position.y+=away*tilt
            camera.lookAt(centre);camera.fov=42;camera.updateProjectionMatrix();camera.updateMatrixWorld()
            // Prove the object survives depth testing. A submitted draw may be
            // entirely inside a cliff or hidden behind the mast of a ship.
            const look=()=>{
               island.draw()
               const {width:w,height:h}=g.canvas,s=Math.floor(.51*Math.min(w,h)),c=new OffscreenCanvas(s,s).getContext('2d',{willReadFrequently:true})
               const image=g.canvas.toDataURL().split(',')[1]
               c.drawImage(g.canvas,(w-s)>>1,(h-s)>>1,s,s,0,0,s,s);return {image,dots:c.getImageData(0,0,s,s).data}
            }
            const list=[],hidden=item?garden.treasure.batch.find(b=>b.kind===type).inst:root
            look()
            const {image,dots:shown}=look()
            // Only now: every island decides as it draws what is to be seen.
            root.traverseVisible(o=>{if(o.isMesh&&(!item||o.name===type+'s'&&o.count))list.push(o.name||'(child)')})
            // Out of the lens' sight, not `visible=false`: every island sets that itself as it draws.
            const masks=[];hidden.traverse(o=>{masks.push([o,o.layers.mask]);o.layers.mask=0})
            look()
            const {dots:without}=look()
            for(const [o,mask] of masks)o.layers.mask=mask
            let hits=0
            for(let i=0;i<shown.length;i+=4)if(Math.abs(shown[i]-without[i])+Math.abs(shown[i+1]-without[i+1])+Math.abs(shown[i+2]-without[i+2])>60)hits++
            const coverage=hits*4/shown.length
            return {id:target?.id??item?.id??kind,visible:list.length>0,list,coverage,
               shared:item?garden.treasure.batch.find(b=>b.kind===type).inst.userData.shared:root.userData.shared,
               image}
         },{kind,name,hour:HOUR===undefined?undefined:Number(HOUR),angle:Number(YAW??0)})
         if(!shot)continue
         const {image,...row}=shot
         await writeFile(out+'/'+name+'-'+kind+'.png',Buffer.from(image,'base64'))
         report.shots[kind]=row
         console.log(name,kind,row.id,row.list.length,(100*row.coverage).toFixed(1)+'%')
      }
      await writeFile(out+'/'+name+'.json',JSON.stringify(report,null,2))
      if(STRICT!=='0'){
         assert.deepEqual(report.missing,[],name+' missing shared props')
         assert.deepEqual(report.omitted,[],name+' missing collectible instances')
         for(const kind of report.expected)if(types.includes(kind)&&!later(name,kind))assert(report.shots[kind],name+' missing '+kind+' shot')
         for(const [kind,{ids,roots}] of Object.entries(report.groups)){
            assert(roots.every(tag=>tag===kind),name+' '+kind+' bypassed shared library')
            assert(ids.length)
         }
         assert.equal(report.shared,'treasure')
         assert.equal(report.shield,'shield')
         for(const [kind,shot] of Object.entries(report.shots)){
            assert.equal(shot.shared,({open:'chest',back:'sign',lit:'lantern',awake:'tablet'})[kind]??kind,name+' '+kind+' uses a local model')
            assert(shot.visible&&shot.list.length>0,name+' '+kind+' did not reach the colour pass')
            assert(shot.coverage>.01,name+' '+kind+' is obscured at the test camera')
         }
      }
   })
}
