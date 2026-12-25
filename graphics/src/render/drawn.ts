import * as T from 'three'
import {V,clamp,noise} from '../math'

// A line of light that somebody draws across the world: round a thing one is to
// recognise, or from star to star. It lies on top of everything, as if on glass.
export interface Stroke{path:readonly V[];width:number;from?:number;to?:number}
export class Drawn{
   readonly mesh:T.Mesh
   private readonly look={drawn:{value:0},fade:{value:1},ink:{value:new T.Color()},beat:{value:0}}
   /** `from` and `to` say when, from 0 to 1, a stroke begins and is done. */
   constructor(strokes:readonly Stroke[],ink:T.ColorRepresentation=0xffd58a){
      const at:number[]=[],when:number[]=[],index:number[]=[],a=new V(),side=new V()
      strokes.forEach((s,q)=>{
         const {path}=s,first=at.length/3,long=[0];for(let i=1;i<path.length;i++)long.push(long[i-1]+path[i].distanceTo(path[i-1]))
         const all=long.at(-1)!,shut=path[0].distanceTo(path.at(-1)!)<.01
         path.forEach((p,i)=>{
            const b=path[Math.min(path.length-1,i+1)],c=path[Math.max(0,i-1)];a.subVectors(b,c);side.set(-a.z,0,a.x).normalize()
            const f=long[i]/all,tip=shut?1:Math.pow(clamp(Math.min(f,1-f)*9),.6),w=s.width*(.72+.56*noise(long[i]*.23+q*7,q*3.1))*(.12+.88*tip)
            for(const e of [-1,1]){at.push(p.x+side.x*w*e*1.9,p.y,p.z+side.z*w*e*1.9);when.push((s.from??0)+f*((s.to??1)-(s.from??0)),e)}
            if(i)index.push(first+i*2-2,first+i*2-1,first+i*2,first+i*2,first+i*2-1,first+i*2+1)
         })
      })
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('when',new T.Float32BufferAttribute(when,2));g.setIndex(index)
      this.look.ink.value.set(ink)
      this.mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:this.look,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
         vertexShader:/*glsl*/`attribute vec2 when;varying vec2 k;void main(){k=when;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
         fragmentShader:/*glsl*/`varying vec2 k;uniform float drawn,fade,beat;uniform vec3 ink;
            void main(){
               float e=abs(k.y),line=smoothstep(.62,.38,e),halo=pow(1.-e,2.)*.34,front=smoothstep(drawn,drawn-.012,k.x),tip=exp(-abs(drawn-k.x)*90.)*step(.002,1.-drawn);
               gl_FragColor=vec4(ink*(line*(1.+.55*beat)+halo*(1.+1.6*beat)+tip*1.6*(line+halo))*front*fade,1.);
            }`}))
      this.mesh.name='Drawn line';this.mesh.frustumCulled=false;this.mesh.renderOrder=40;this.mesh.visible=false
      this.mesh.userData.noShade=this.mesh.userData.noClip=true
   }
   show(drawn:number,fade=1,beat=0){const {look,mesh}=this;mesh.visible=drawn>0&&fade>.004;look.drawn.value=drawn;look.fade.value=fade;look.beat.value=beat}
}
