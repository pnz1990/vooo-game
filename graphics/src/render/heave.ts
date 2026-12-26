import * as T from 'three'

// A piece of the land that gets up, with everything that grows and stands on
// it. Nothing is rebuilt or moved: the last line of every vertex shader puts
// whatever lies on that piece so much higher, and its patterns stay on it.
const last=/gl_Position=projectionMatrix\*viewMatrix\*vec4\(P,1\.\)/
export class Heave{
   /** How high it has got, in metres, or how deep it has sunk. At 0 it costs nothing. */
   readonly high={value:0}
   /** What lies in there and is drawn as a whole. As long as it is up, nobody may leave it out because of where it used to be. */
   private readonly whole:T.Mesh[]=[]
   /** `on` is a condition in GLSL about `P`, a place in the world as it lies at rest, and all of it lies in `where`. */
   constructor(private readonly on:string,private readonly where:T.Box3){}
   raise(high:number){
      if(!high!==!this.high.value)for(const o of this.whole)o.frustumCulled=!high
      this.high.value=high
   }
   /** Whatever is in `roots` goes up with it if it stands there. Not what is in `not`, nor what moves by itself
    * (`userData.unmoved`), nor anything painted with the same paint as those. Before the first picture. */
   take(roots:readonly T.Object3D[],not:readonly T.Object3D[]=[]){
      const go=new Map<T.Material,T.Mesh[]>(),stay=new Set<T.Material>(),box=new T.Box3(),walk=(o:T.Object3D,on:boolean)=>{
         on&&=!o.userData.unmoved&&!not.includes(o)
         if(o instanceof T.Mesh)for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])if(on)go.set(m,[...(go.get(m)??[]),o]);else stay.add(m)
         for(const c of o.children)walk(c,on)
      }
      for(const o of roots){o.updateWorldMatrix(true,true);walk(o,true)}
      for(const [m,meshes] of go){
         if(stay.has(m)||!(m instanceof T.ShaderMaterial)||m.uniforms.heave||!last.test(m.vertexShader))continue
         m.uniforms.heave=this.high;m.needsUpdate=true
         m.vertexShader='uniform float heave;\n'+m.vertexShader.replace(last,`gl_Position=projectionMatrix*viewMatrix*vec4(P+vec3(0.,heave!=0.&&(${this.on})?heave:0.,0.),1.)`)
         for(const o of meshes){
            if(!o.frustumCulled||o instanceof T.InstancedMesh)continue
            o.geometry.boundingBox??o.geometry.computeBoundingBox()
            if(box.copy(o.geometry.boundingBox!).applyMatrix4(o.matrixWorld).intersectsBox(this.where))this.whole.push(o)
         }
      }
   }
}
