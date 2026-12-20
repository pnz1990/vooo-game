import * as T from 'three'
import {V,clamp,noise,smooth} from '../../src/math'
import type {Gallery} from '../../src/render/gallery'
import {texture} from '../../src/render/field'

// A single small light cookie for the glade. Red is a canopy opening,
// green subdivides it into shafts. Mip levels give softer rays in the air
// than the individual leaf shadows projected onto the bark.
function crownLight(){
   const holes=[
      [85.67,83.71,1.61],[86.57,87.63,2.56],[90.78,88.48,1.37],[94.64,90.28,2.57],
      [96.32,91.71,1.33],[99.26,94.29,1.546],[101.23,97.56,2.24],[98.11,100.45,2.11],
      [97.14,104.18,2.616],[92.79,105.38,1.03],[89.91,107.36,2.167],[84.73,106.15,1.27],
      [81.47,103.31,2.63],[87.287,91.361,2.85],[91.68,95.841,2.11],[94.516,95.764,1.86],
      [99.327,89.48,2.366],[97.951,85.388,2.217],[81.15,93.6,2.55]
   ]
   const size=512,ink=new Uint8Array(4*size*size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=71+i*48/size,n=119-j*48/size
      if(x<75||x>108||n<78||n>112)continue
      const broad=noise(x*.991,n*1.241)
      const medium=noise(x*2.753+12,n*3.11)
      const fair=noise(x*5.981,n*5.264)
      let hole=0
      for(const [a,b,r] of holes){
         if(Math.abs(x-a)>r*1.49||Math.abs(n-b)>r*1.49)continue
         hole=Math.max(hole,1-((x-a)**2+(n-b)**2)/(r*r))
      }
      const p=(i+j*size)*4
      ink[p]=255*clamp(.14+hole*1.61+broad*.689+medium*.372+fair*.51-.93)
      ink[p+1]=255*clamp((.48*medium+.291*broad+.228*fair-.48)*4.21+.411)
      ink[p+3]=255
   }
   const map=texture(ink,size,size,false)
   map.name='Windows between the leaves'
   return map
}

export function dapple(g:Gallery){
   if(!g.camera)return ()=>{}
   const ray=new V(),inWood={value:0}
   const bank={crownMap:{value:crownLight()},raySlant:{value:ray},inWood}
   function bind(m:T.ShaderMaterial){
      m.defines.WOOD_WINDOWS=1
      Object.assign(m.uniforms,bank)
   }
   g.scene.traverse(o=>{
      if(o instanceof T.Mesh&&o.material instanceof T.ShaderMaterial&&o.material.fragmentShader.includes('=paintedLight('))bind(o.material)
   })
   const lens=g.film.lens.material
   bind(lens)
   lens.uniforms.inverseLens={value:g.camera.projectionMatrixInverse}
   return ()=>{
      const {x,z}=g.camera.position
      const strength=smooth(72.3,84.62,-z)*smooth(69.32,82.173,x)*smooth(119.3,108.541,-z)*smooth(114.16,100.318,x)
      inWood.value=strength
      const sun:V=g.u.keyLight.value
      ray.set(.963*sun.x,1,.963*sun.z)
   }
}
