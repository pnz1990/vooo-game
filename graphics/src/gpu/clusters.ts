import * as T from 'three'
import type {Cells} from './world'

// A mesh in pieces of a hundred triangles, each with a box round it, so that the card can leave out what is not to be seen.
// Triangles keep the order they were made in: what lies flat upon something else has to come after it. Only where they
// are strewn about, as leaves are, neighbours are brought together first.

/** Triangles in a piece at most: that many corners are copied by one group on the card. */
export const most=124

// What the paint of most things does with a corner, without the blanks: it puts it where it belongs and leaves it there.
const plain='vec3transformed=position;vec3objectNormal=normal;#ifdefUSE_SKINNINGmat4limb=skinning();transformed=(limb*vec4(transformed,1.)).xyz;objectNormal=mat3(limb)*objectNormal;#endifC=color;A=mask;patchUV=uv;#ifdefUSE_INSTANCINGtransformed=(instanceMatrix*vec4(transformed,1.)).xyz;objectNormal=mat3(instanceMatrix)*objectNormal;#endifP=(modelMatrix*vec4(transformed,1.)).xyz;N=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}'
const known=new Map<string,boolean>()
/** Does this paint leave every corner where it was built? Land that gets up as a whole (`heave.ts`) is seen to by `View.raised`. */
export function holdsStill(m:T.Material):boolean{
   const v=(m as T.ShaderMaterial).vertexShader
   if(!v)return false
   let is=known.get(v)
   if(is===undefined){
      const body=v.slice(v.lastIndexOf('void main(){')+12).replace(/\/\/[^\n]*/g,'').replace(/\s+/g,'').replace('#ifdefUSE_INSTANCING_COLORC*=instanceColor;#endif','').replace(/vec4\(P\+vec3\(0\.,heave!=0\.&&\(.*\)\?heave:0\.,0\.\),1\.\)/,'vec4(P,1.)')
      known.set(v,is=body===plain)
   }
   return is
}
/** In pieces how large may a mesh be looked at? As its owner says, or in the order it was made, if no paint it may wear moves it. */
export function cellsOf(o:T.Mesh):Cells|undefined{
   const {cells,paints}=o.userData as {cells?:Cells;paints?:T.Material|T.Material[]}
   if(cells||o.customDepthMaterial)return cells
   return [o.material,paints??[]].flat().every(m=>holdsStill(m))?{width:Infinity,margin:.02}:undefined
}

const spread=(x:number)=>{x&=1023;x=(x|x<<16)&0x30000ff;x=(x|x<<8)&0x300f00f;x=(x|x<<4)&0x30c30c3;return (x|x<<2)&0x9249249}
/** Where to cut, and how large every piece is: eight numbers each, the middle and half the size of its box, with room for two whole ones. */
function cut(index:ArrayLike<number>,p:ArrayLike<number>,wide:number){
   const boxes:number[]=[],firsts:number[]=[]
   let n=0,a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity
   const close=()=>{if(n)boxes.push((a+d)/2,(b+e)/2,(c+f)/2,0,(d-a)/2,(e-b)/2,(f-c)/2,n*3)}
   for(let i=0;i<index.length;i+=3){
      const u=index[i]*3,v=index[i+1]*3,w=index[i+2]*3
      const x0=Math.min(p[u],p[v],p[w]),y0=Math.min(p[u+1],p[v+1],p[w+1]),z0=Math.min(p[u+2],p[v+2],p[w+2]),x1=Math.max(p[u],p[v],p[w]),y1=Math.max(p[u+1],p[v+1],p[w+1]),z1=Math.max(p[u+2],p[v+2],p[w+2])
      const A=Math.min(a,x0),B=Math.min(b,y0),C=Math.min(c,z0),D=Math.max(d,x1),E=Math.max(e,y1),F=Math.max(f,z1)
      if(n===0||n===most||Math.max(D-A,E-B,F-C)>wide){
         close();firsts.push(i);n=1;a=x0;b=y0;c=z0;d=x1;e=y1;f=z1
      }else{n++;a=A;b=B;c=C;d=D;e=E;f=F}
   }
   close()
   return {boxes,firsts}
}
export function clusters(g:T.BufferGeometry,cells:Cells|undefined,at:T.Matrix4):{index:Uint16Array|Uint32Array;boxes:Float32Array;own:Float32Array}{
   // Cutting only reorders indices. Keep short indices in the staging array.
   const source=g.index!.array,Index=source instanceof Uint16Array?Uint16Array:Uint32Array
   let index=new Index(source)
   const p=g.attributes.position.array
   let boxes:number[]=[],firsts:number[]=[]
   if(cells){
      const wide=cells.width*1.5,few=Math.ceil(index.length/3/most);({boxes,firsts}=cut(index,p,wide))
      const many=()=>firsts.length>few*2.5+8
      if(many()){
         if(!g.boundingBox)g.computeBoundingBox()
         const {min}=g.boundingBox!,k=2/cells.width,n=index.length/3,keys=new Float64Array(n)
         for(let i=0;i<n;i++){
            const u=index[i*3]*3,v=index[i*3+1]*3,w=index[i*3+2]*3
            const x=((p[u]+p[v]+p[w])/3-min.x)*k,y=((p[u+1]+p[v+1]+p[w+1])/3-min.y)*k,z=((p[u+2]+p[v+2]+p[w+2])/3-min.z)*k
            // The cell first, then which one it was: those of a cell keep their order.
            keys[i]=(spread(x)|spread(y)<<1|spread(z)<<2)*2097152+i
         }
         keys.sort()
         const sorted=new Index(index.length)
         for(let i=0;i<n;i++){const j=keys[i]%2097152;sorted[i*3]=index[j*3];sorted[i*3+1]=index[j*3+1];sorted[i*3+2]=index[j*3+2]}
         index=sorted
         // Where triangles are large or lie far apart, so are the pieces.
         for(let w=wide;({boxes,firsts}=cut(index,p,w)),many()&&w<wide*50;)w*=1.5
      }
   }else{
      // It may sway: only the ball round all of it is known to hold.
      if(!g.boundingSphere)g.computeBoundingSphere()
      const {center:{x,y,z},radius:r}=g.boundingSphere!
      for(let i=0;i<index.length;i+=most*3){firsts.push(i);boxes.push(x,y,z,0,r,r,r,Math.min(most*3,index.length-i))}
   }
   const own=Float32Array.from(boxes),number=new Uint32Array(own.buffer),pad=cells?.margin??0
   const placed=turn(own,at),there=new Uint32Array(placed.buffer)
   for(let i=0;i<firsts.length;i++){number[i*8+3]=there[i*8+3]=firsts[i];number[i*8+7]=there[i*8+7]=boxes[i*8+7];for(let j=4;j<7;j++)placed[i*8+j]+=pad}
   return {index,boxes:placed,own}
}
/** Boxes that were measured in a thing's own space, once it stands somewhere. */
export function turn(own:Float32Array,m:T.Matrix4){
   const out=own.slice(),e=m.elements
   for(let i=0;i<own.length;i+=8){
      const x=own[i],y=own[i+1],z=own[i+2],a=own[i+4],b=own[i+5],c=own[i+6]
      for(let k=0;k<3;k++){out[i+k]=e[k]*x+e[4+k]*y+e[8+k]*z+e[12+k];out[i+4+k]=Math.abs(e[k])*a+Math.abs(e[4+k])*b+Math.abs(e[8+k])*c}
   }
   return out
}

/** One header per cluster followed by pairs of offsets from the lowest vertex. A span above 65535
 * uses full indices with a reserved header. Return the next free word in the shared faces buffer. */
export function packFaces(words:Uint32Array,at:number,index:Uint16Array|Uint32Array,first:number,count:number){
   const end=first+count
   let low=index[first],high=low
   for(let i=first+1;i<end;i++){low=Math.min(low,index[i]);high=Math.max(high,index[i])}
   if(high-low>65535){
      words[at++]=0xffffffff
      words.set(index.subarray(first,end),at)
      return at+count
   }
   words[at++]=low
   for(let i=first;i<end;i+=2){
      const next=i+1<end?index[i+1]-low:0
      words[at++]=(index[i]-low)|(next<<16)
   }
   return at
}
