import * as T from 'three'

// Keep immutable placement information and fill a compact visible prefix per
// pass. The low-detail shoots are only used where individual leaves are tiny.
class Stand {
  source:Float32Array
  tint?:Float32Array
  count:number
  bounds:T.Sphere[]=[]
  range:number
  private footprint=new T.Box3()
  low?:T.InstancedMesh
  constructor(readonly mesh:T.InstancedMesh){
     this.count=mesh.count
     this.range=mesh.userData.viewDistance??Infinity
     mesh.updateWorldMatrix(true,false)
     this.source=new Float32Array(mesh.instanceMatrix.array)
     if(mesh.instanceColor)this.tint=new Float32Array(mesh.instanceColor.array)
     const g=mesh.geometry
     if(!g.boundingSphere)g.computeBoundingSphere()
     const transform=new T.Matrix4()
     for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,transform)
        const ball=g.boundingSphere!.clone().applyMatrix4(transform).applyMatrix4(mesh.matrixWorld)
        this.bounds.push(ball)
        this.footprint.union(ball.getBoundingBox(new T.Box3()))
     }
     mesh.frustumCulled=false
     if(mesh.name.startsWith('Sprays')||mesh.name.startsWith('Brambles')){
       const lod=new T.BufferGeometry()
       for(const name in g.attributes)lod.setAttribute(name,g.attributes[name])
       const indices:number[]=[],src=g.index!.array
       for(let i=0;i<src.length;i+=12){
         for(let j=i;j<i+6&&j<src.length;j++)indices.push(src[j])
       }
       lod.setIndex(indices)
       const low=this.low=new T.InstancedMesh(lod,mesh.material,this.count)
       low.name=mesh.name+' · reduced'
       if(mesh.instanceColor)low.instanceColor=mesh.instanceColor.clone() as T.InstancedBufferAttribute
       low.frustumCulled=false;low.count=0
       low.customDepthMaterial=mesh.customDepthMaterial
       low.userData.noShade=true
       mesh.parent!.add(low)
     }
  }
  select(frustum:T.Frustum,eye:T.Vector3,threshold:number,clip:number){
     const {mesh,low,tint,source,bounds,count}=this
     if(!mesh.parent?.visible)return
     mesh.count=0
     if(low)low.count=0
     const range=threshold?this.range*(clip?.736:1):Infinity
     if(this.footprint.distanceToPoint(eye)>range||!frustum.intersectsBox(this.footprint))return
     const far=range*range
     for(let i=0;i<count;i++){
       const b=bounds[i]
       const d2=b.center.distanceToSquared(eye)
       if(d2>=far||(clip&&b.center.y*clip< -b.radius)||!frustum.intersectsSphere(b))continue
       const proxy=low&&b.radius*b.radius<threshold*d2
       const batch=proxy?low:mesh
       const at=batch.count++
       const matrix=batch.instanceMatrix.array
       for(let k=0;k<16;k++)matrix[16*at+k]=source[16*i+k]
       // Shrink only small, unshadowed plants towards their root.
       // Translation and colour remain stable as the prefix changes.
       if(d2>.64*far){
          const f=(far-d2)/(.36*far)
          const scale=f*f*(3-2*f)
          for(let k=0;k<12;k++)matrix[16*at+k]*=scale
       }
       if(tint&&batch.instanceColor){
         const a=batch.instanceColor.array
         a[3*at]=tint[3*i];a[3*at+1]=tint[3*i+1];a[3*at+2]=tint[3*i+2]
       }
     }
     upload(mesh)
     if(low)upload(low)
  }
}

function upload(mesh:T.InstancedMesh){
   if(!mesh.count)return
   const a=mesh.instanceMatrix,b=mesh.instanceColor
   a.clearUpdateRanges()
   a.addUpdateRange(0,16*mesh.count)
   a.needsUpdate=true
   if(b){
      b.clearUpdateRanges()
      b.addUpdateRange(0,3*mesh.count)
      b.needsUpdate=true
   }
}

export class Visibility {
  groups:Stand[]=[]
  private patches:{mesh:T.Mesh;bounds:T.Box3;range:number;from:number}[]=[]
  frustum=new T.Frustum()
  transform=new T.Matrix4()
  constructor(grove:T.Group,readonly tiles:T.Group,...more:T.Group[]){
    this.register(grove,...more)
  }
  register(...roots:T.Group[]){
    const meshes:T.InstancedMesh[]=[]
    for(const root of roots)root.traverse(o=>{
       if(o instanceof T.InstancedMesh)meshes.push(o)
       else if(o instanceof T.Mesh&&o.userData.viewDistance){
          if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
          o.updateWorldMatrix(true,false)
          const bounds=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
          // A stand-in only shows from where the real thing no longer does.
          this.patches.push({mesh:o,bounds,range:o.userData.viewDistance,from:o.userData.viewFrom??0})
       }
    })
    for(const mesh of meshes)this.groups.push(new Stand(mesh))
  }
  select(camera:T.Camera,clip=0){
    camera.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(this.transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const threshold=camera instanceof T.OrthographicCamera?0:clip?.0022:.000145
    for(const g of this.groups)if(camera.layers.test(g.mesh.layers))g.select(this.frustum,camera.position,threshold,clip)
    for(const p of this.patches){
       const away=threshold?p.bounds.distanceToPoint(camera.position):p.from
       p.mesh.visible=!threshold||away<p.range&&away>=p.from&&this.frustum.intersectsBox(p.bounds)
    }
    for(const m of this.tiles.children){
       if(m instanceof T.Mesh&&camera.layers.test(m.layers)){
          const b=m.geometry.boundingBox
          m.visible=this.frustum.intersectsBox(b)&&(!clip||(clip>0?b.max.y>-.05:b.min.y<.05))
       }
    }
  }
}
