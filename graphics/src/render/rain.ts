import * as T from 'three'
import {V,rng} from '../math'
import {globals,type Fields} from './field'

// Rain, worked out on the card: every drop knows from its number alone where it is at any time. They fill a box that goes
// with the lens, and whoever leaves it at the bottom comes in again at the top. Below, where somebody can see it, drops
// strike the ground: for that the ground is asked how high it is, a few times in every picture.
const drops=5600,rings=150,box=new V(26,17,26)
export class Rain{
   readonly root=new T.Group()
   private readonly fall={value:0}
   private readonly streaks:T.Mesh
   private readonly crowns:T.InstancedMesh
   private readonly born:T.InstancedBufferAttribute
   private readonly pose=new T.Object3D()
   private readonly dice=rng(31337)
   private next=0
   private owed=0
   constructor(u:Fields){
      this.root.name='Rain'
      const g=new T.InstancedBufferGeometry(),r=rng(4242);g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0, 1,0,0, 1,1,0, -1,1,0]),3));g.setIndex([0,1,2,0,2,3])
      g.setAttribute('dice',new T.InstancedBufferAttribute(new Float32Array(Array.from({length:drops*4},()=>r())),4));g.instanceCount=drops
      const m=new T.ShaderMaterial({uniforms:{...u,fall:this.fall},transparent:true,depthWrite:false,side:T.DoubleSide,
         vertexShader:/*glsl*/`uniform float t,fall;attribute vec4 dice;varying vec2 st;varying float far_;
         void main(){
            vec3 size=vec3(${box.toArray().map(v=>v.toFixed(1)).join()}),slant=vec3(.10,-1.,.05);float v=11.+4.*dice.w;
            vec3 p=dice.xyz*size+slant*v*t;p=mod(p-cameraPosition+size*.5,size)-size*.5;p.y+=2.;
            vec3 a=normalize(slant),across=normalize(cross(a,-normalize(p)));float d=length(p);far_=d;
            float on=step(dice.w*.98+.01,fall);
            vec3 w=cameraPosition+p+across*position.x*(.0065+.0014*d)*on+a*position.y*-(.34+.30*dice.x)*on;st=position.xy;
            gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
         fragmentShader:globals+/*glsl*/`uniform float fall;varying vec2 st;varying float far_;
         void main(){float a=(1.-st.x*st.x)*(.25+.75*(1.-st.y))*smoothstep(.6,2.4,far_)*smoothstep(15.,8.,far_);gl_FragColor=vec4(mix(vec3(.55,.60,.86),vec3(.90,.92,1.),day),a*.78);}`})
      this.streaks=new T.Mesh(g,m);this.streaks.name='Falling drops';this.streaks.frustumCulled=false;this.streaks.renderOrder=42
      const disc=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);this.born=new T.InstancedBufferAttribute(new Float32Array(rings).fill(-9),1);disc.setAttribute('born',this.born)
      this.crowns=new T.InstancedMesh(disc,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
         vertexShader:'attribute float born;uniform float t;varying vec2 q;varying float f;void main(){q=position.xz*2.;f=(t-born)/.42;vec3 p=position*(.10+.34*clamp(f,0.,1.));gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p*step(f,1.),1.);}',
         side:T.DoubleSide,fragmentShader:globals+'varying vec2 q;varying float f;void main(){float r=length(q),a=smoothstep(.16,.0,abs(r-.80))*(1.-f);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.55,.60,.86),vec3(.94,.95,1.),day),a*.62);}'}),rings)
      this.crowns.name='Where drops strike';this.crowns.frustumCulled=false;this.crowns.renderOrder=41;this.pose.scale.setScalar(0);this.pose.updateMatrix();for(let i=0;i<rings;i++)this.crowns.setMatrixAt(i,this.pose.matrix);this.pose.scale.setScalar(1)
      this.root.add(this.streaks,this.crowns);this.root.visible=false;this.root.traverse(o=>{o.userData.noShade=o.userData.noMirror=true})
   }
   render(fall:number,t:number,dt:number,at:V,surface?:(x:number,z:number,limit:number)=>number){
      this.root.visible=fall>0;if(!this.root.visible)return
      this.fall.value=fall;if(!surface)return
      for(this.owed=Math.min(14,this.owed+dt*300*fall);this.owed>=1;this.owed--){
         const a=this.dice(0,6.2832),r=10*Math.sqrt(this.dice()),x=at.x+Math.cos(a)*r,z=at.z+Math.sin(a)*r,y=Math.max(0,surface(x,z,at.y+3)),i=this.next=(this.next+1)%rings
         if(Math.abs(y-at.y)>7)continue
         this.pose.position.set(x,y+.035,z);this.pose.updateMatrix();this.crowns.setMatrixAt(i,this.pose.matrix);this.born.setX(i,t)
      }
      this.crowns.instanceMatrix.needsUpdate=true;this.born.needsUpdate=true
   }
}
