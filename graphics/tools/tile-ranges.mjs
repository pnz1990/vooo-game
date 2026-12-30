// Run from graphics with node tools/tile-ranges.mjs. Count the draws that
// adjoining visible tiles could share on the CPU path. No browser or GPU.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'

globalThis.matchMedia=()=>({matches:false})
const server=await createServer({configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},
   optimizeDeps:{noDiscovery:true},appType:'custom'})
const load=path=>server.ssrLoadModule('/'+path+'.ts')

// A single mesh in a single pass. Never span a gap or reorder triangles.
function runs({index,spans}){
   let end=-1,total=0
   for(let j=0;j<spans.length;j+=2){
      const first=spans[j],length=spans[j+1]
      assert(first>=end&&length>0&&length%3===0&&first+length<=index.count)
      if(end!==first)total++
      end=first+length
   }
   return total
}

try{
   const {Hands}=await load('src/gpu/hands'),{Visibility}=await load('src/render/visibility')
   const {lights}=await load('src/render/field')
   const rows=[]
   for(const name of ['grape','cotton']){
      const {island}=await load(name+'/stage/island'),{start,hub}=await load(name+'/stage/land')
      const {land,site}=island(lights()),hands=new Hands(),visibility=new Visibility(new T.Group(),land)
      visibility.subdivide(site.still)
      land.updateMatrixWorld(true)
      site.root.updateMatrixWorld(true)
      for(const at of [start,hub]){
         let ranges=0,joined=0
         const camera=new T.PerspectiveCamera(50,16/9,.1,500)
         camera.position.copy(at)
         camera.position.y+=2
         for(let i=0;i<8;i++){
            camera.rotation.set(-.12,i*Math.PI/4,0,'YXZ')
            visibility.select(camera)
            const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
            hands.begin(camera.userData.view,camera,frustum)
            for(const root of [land,site.still])root.traverseVisible(o=>{
               if(!o.isMesh||!o.material.visible||!hands.tiles(o)||!frustum.intersectsObject(o))return
               const cut=hands.cut(o)
               if(!cut)return
               ranges+=cut.spans.length/2
               joined+=runs(cut)
            })
         }
         assert(ranges>0,'No visible tiles sampled in '+name)
         rows.push({island:name,place:at===start?'start':'hub',ranges,joined})
      }
   }
   console.table(rows)
}finally{
   await server.close()
}
