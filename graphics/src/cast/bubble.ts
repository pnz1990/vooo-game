import * as T from 'three'
import {V,smooth} from '../math'
import {globals,type Fields} from '../render/field'
import {lasts,type Bubble} from '../gameplay/bubble'

// The skin of the bubble: nearly nothing in the middle, bands of pale colour towards the edge that run slowly round it,
// and one painted window of light. It gives way where it is hit, and before it goes it trembles.
/** One to hold in both hands. */
export function orb(u:Fields){
   const g=new T.Group(),m=skin(u,{value:new T.Vector4(1.5,0,0,0)}),o=new T.Mesh(new T.IcosahedronGeometry(.17,14),m);o.name='A small bubble';o.renderOrder=44;g.add(o);return g
}
function skin(u:Fields,look:{value:T.Vector4}){
   return new T.ShaderMaterial({uniforms:{...u,look},transparent:true,depthWrite:false,side:T.FrontSide,
         vertexShader:/*glsl*/`uniform float t;uniform vec4 look;varying vec3 P,N,O;
         void main(){
            vec3 p=position;float s=sin(p.x*3.1+t*2.3)*sin(p.y*2.7-t*1.9)+.6*sin(p.z*4.3+t*3.1);
            p*=1.+.012*s+look.y*.10*sin(p.y*7.-look.z*24.)+look.w*.022*sin(t*31.+p.x*9.);O=position;
            vec4 q=modelMatrix*vec4(p,1.);P=q.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}`,
         fragmentShader:globals+/*glsl*/`uniform vec4 look;varying vec3 P,N,O;
         void main(){
            vec3 e=normalize(cameraPosition-P),n=normalize(N);float f=1.-sat(dot(n,e)),b=texture(randomField,vec2(atan(O.x,O.z)*.12+t*.010,O.y*.16-t*.021)).r;
            float edge=smoothstep(.34,1.,f),band=fract(f*1.6+b*1.3+t*.05);
            vec3 ink=mix(mix(vec3(1.,.62,.80),vec3(.62,.80,1.),smoothstep(.0,.4,band)),mix(vec3(.66,1.,.86),vec3(1.,.86,.58),smoothstep(.55,.95,band)),smoothstep(.35,.62,band));
            // A window, as one paints it on every bubble, and its answer on the other side.
            vec3 l=normalize(vec3(-.45,.72,.52)*mat3(viewMatrix));float w=smoothstep(.955,.970,dot(n,l))+.5*smoothstep(.985,.992,dot(n,normalize(vec3(.42,-.62,.60)*mat3(viewMatrix))));
            float a=(.05+.50*edge*edge+.10*smoothstep(.45,.7,b)*f)*look.x+w*.55*look.x;
            gl_FragColor=vec4(mix(ink,vec3(1.,.98,.94),sat(w+.35*edge))*mix(.55,1.,day)*1.15,sat(a*(1.+.8*look.y)));}`})
}
export class Skin{
   readonly mesh:T.Mesh
   readonly root=new T.Group()
   private readonly look={value:new T.Vector4()}
   private readonly drops:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private readonly at=new V()
   constructor(u:Fields){
      this.root.name='The bubble'
      const m=skin(u,this.look)
      this.mesh=new T.Mesh(new T.IcosahedronGeometry(1,24),m);this.mesh.name='Skin of the bubble';this.mesh.renderOrder=44;this.mesh.frustumCulled=false
      const g=new T.IcosahedronGeometry(.045,2);this.drops=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffe6f0,transparent:true,opacity:.75}),22);this.drops.name='Drops of the bubble';this.drops.frustumCulled=false;this.drops.visible=false
      this.mesh.visible=false;this.root.add(this.mesh,this.drops);this.root.traverse(o=>{o.userData.noShade=o.userData.noMirror=true})
   }
   render(b:Bubble,hero:V,t:number,hidden:boolean){
      const {mesh,look,drops,pose,at}=this;mesh.visible=b.up&&!hidden
      if(mesh.visible){
         const grow=smooth(0,.5,b.age),over=1+.16*Math.sin(Math.min(1,b.age/.75)*Math.PI*2)*(1-Math.min(1,b.age/.75))
         mesh.position.copy(hero);mesh.position.y+=.80+.03*Math.sin(t*1.7);mesh.scale.setScalar(1.12*(.15+.85*grow)*over);at.copy(mesh.position)
         look.value.set(grow*(b.left<8?.66+.34*Math.sin(b.left*9):1),smooth(.55,0,b.dent),b.dent,smooth(8,2,b.left))
      }else at.copy(hero).y+=.8
      drops.visible=b.burst<.6&&!hidden&&b.burst>=0
      if(drops.visible)for(let i=0;i<drops.count;i++){const a=i*2.39996,y=1-2*(i+.5)/drops.count,r=Math.sqrt(1-y*y),f=b.burst,s=1.1+2.2*f*(.6+.4*Math.sin(i*7));pose.position.set(at.x+Math.cos(a)*r*s,at.y+y*s-3.2*f*f,at.z+Math.sin(a)*r*s);pose.scale.setScalar(Math.max(.001,(1-f/.6)*(.6+.6*Math.abs(Math.sin(i*3)))));pose.updateMatrix();drops.setMatrixAt(i,pose.matrix)}
      drops.instanceMatrix.needsUpdate=drops.visible
      void lasts
   }
}
