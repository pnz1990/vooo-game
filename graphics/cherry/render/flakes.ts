import * as T from 'three'
import {V,TAU,damp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {brink,type Crumb} from '../game/climb'
import {wayOf} from '../stage/heartwood'
import {bark} from './ground'
import {sheer} from '../../src/render/shy'
import {Puffs} from './gales'

// Dry, pale, and full of cracks, so that nobody takes it for a plank. The
// cracks gape while it is stood on.
const cracked=/*glsl*/`
   {
      vec2 q=vec2(patchUV.x/1.4,patchUV.y*2.);
      vec2 bent=q+.16*(texture(randomField,q*.31+crumbs.y).gb-.5);
      vec4 a=texture(randomField,bent*.105+crumbs.y*vec2(.37,.71)),b=texture(randomField,bent*.21+crumbs.y*vec2(.83,.29));
      float level=step(.5,abs(n.y)),gape=crumbs.x;
      float wide=mix(.013,.044,gape),fine=mix(.0055,.024,gape),pitch=max(1e-6,length(fwidth(bent)));
      // How far away the line is, and not how nearly the noise is even there: that drew lakes and islands.
      float vein=min(abs(a.g-.5)*pitch/max(1e-6,length(vec2(dFdx(a.g),dFdy(a.g))))/wide,abs(b.b-.5)*pitch/max(1e-6,length(vec2(dFdx(b.b),dFdy(b.b))))/fine);
      float narrow=sat(1.4*fine/pitch);
      float gap=(1.-smoothstep(.45,1.,vein))*level*mix(.30,1.,narrow),lip=(1.-smoothstep(1.,2.6,vein))*level*(1.-gap)*narrow;
      base=mix(base,(.05+1.30*dot(base,vec3(.3,.5,.2)))*vec3(1.86,1.32,.88),.66);
      base*=1.-.86*gap;base+=base*.42*lip;
      ao*=1.-.5*gap;rim*=1.-gap;
   }
`

// Old bark that will not hold for long, inside the tree and out on it. Every
// piece shivers underfoot, breaks away, and grows again.
function flake(){
   const b=new Draft(),r=rng(6021),n=26,c=new T.Color(),edge=Array.from({length:n},(_,i)=>{const a=i*TAU/n;return (1.06+.11*Math.sin(a*3+1)+.07*Math.sin(a*7)+r(-.06,.06))*(1+.12*smooth(.3,1,Math.cos(a)))})
   const at=(i:number,f:number,y:number)=>{const a=(i%n)*TAU/n,q=edge[i%n]*f;return new V(Math.sin(a)*q,y-.055*f*f+.03*Math.sin(a*2+f*3),Math.cos(a)*q)}
   for(const [y,flip] of [[-.01,1],[-.17,0]] as const){
      const k=b.count
      for(let j=0;j<=5;j++)for(let i=0;i<=n;i++){const f=j/5,p=at(i,f,y);b.point(p,c.set(flip?0xb08a68:0x75543f).multiplyScalar(1-.18*f+.12*Math.sin(p.x*9)),p.x*1.4,p.z*.5,mix(1,.72,f**3),.5,.4)}
      b.join(k,n,5,!!flip)
   }
   const k=b.count
   for(const y of [-.01,-.17])for(let i=0;i<=n;i++)b.point(at(i,1,y),c.set(0x8f6c50),i*.3,y*4,.8,.4,.4)
   b.join(k,n,1)
   // A few long splinters still tie it to the tree.
   for(let i=0;i<5;i++){const x=mix(-.62,.62,i/4),l=r(.8,1.5);sweep(b,[ring(new V(x*.8,-.12,.2),.07),ring(new V(x,-.2-.1*r(),.95),.085),ring(new V(x*1.2,-.34-.3*r(),.9+l),.1)],new T.Color(0x80604a),{sides:6,divisions:8,ribs:(a,v)=>1+.16*Math.sin(3*a+v*9)})}
   return b.geometry()
}
export class Flakes{
   readonly root=new T.Group()
   readonly mesh:T.InstancedMesh
   private readonly chips:Puffs
   private readonly crumbs:T.InstancedBufferAttribute
   private readonly was:number[]
   private readonly spot=new V()
   private grown:number[]
   private pose=new T.Object3D()
   constructor(u:Fields,readonly list:readonly Crumb[],readonly inside:boolean){
      const paint=bark(u,T.DoubleSide,sheer,cracked),shape=flake()
      paint.vertexShader='attribute vec2 crumble;varying vec2 crumbs;\n'+paint.vertexShader.replace('patchUV=uv;','patchUV=uv;crumbs=crumble;')
      paint.fragmentShader='varying vec2 crumbs;\n'+paint.fragmentShader
      this.crumbs=new T.InstancedBufferAttribute(new Float32Array(list.flatMap((_,i)=>[0,i*.619+.13])),2)
      shape.setAttribute('crumble',this.crumbs)
      this.mesh=new T.InstancedMesh(shape,paint,list.length)
      this.chips=new Puffs(u,[0x9c7a5c,0x6b4f3e]);this.chips.mesh.name='Chips of bark'
      this.was=list.map(()=>-1)
      this.root.add(this.mesh,this.chips.mesh)
      this.mesh.name=inside?'Brittle bark':'Loose bark';this.mesh.frustumCulled=false
      this.grown=list.map(()=>1)
   }
   render(t:number,dt:number){
      const {pose}=this
      let live=false
      this.list.forEach((o,i)=>{
         const {slab:s}=o,shaking=o.age>=0&&!s.gone,since=o.age-brink
         this.grown[i]=s.gone?0:damp(this.grown[i],1,7,dt)
         const g=s.gone?1:smooth(0,1,this.grown[i]),fall=s.gone?Math.max(0,since):0,shiver=shaking?.022*smooth(0,.3,o.age)*(1+2*o.age):0
         live||=s.gone||shaking||g<.99
         this.crumbs.setX(i,s.gone?1:shaking?.25+.75*Math.min(1,o.age/brink):0)
         // Chips fly at the first step, at every crack, and when it goes.
         const was=this.was[i],now=o.age
         this.was[i]=now
         for(const [when,count,lift] of [[0,7,.8],[.45,5,.5],[.9,7,.6],[brink,22,1]] as const)if(was<when&&now>=when&&now<when+.2)this.chips.burst(this.spot.set(s.x,s.y+.05,-s.n),t,count,s.w*.7,lift)
         pose.position.set(s.x+shiver*Math.sin(t*71+i),s.y-.07*smooth(0,brink,shaking?o.age:0)-9*fall*fall,-s.n+shiver*Math.cos(t*63+i))
         pose.rotation.set(fall*(1.1+i%3*.4)+.06*Math.sin(i*2.3),Math.atan2(...this.wall(s.x,s.n,s.y)),fall*(i%2?1.3:-1.1)+.05*Math.sin(i*1.7),'YXZ')
         pose.scale.setScalar(s.gone?Math.max(.0001,smooth(1.5,.9,fall)):Math.max(.0001,g)*s.w/.86*.93)
         pose.updateMatrix();this.mesh.setMatrixAt(i,pose.matrix)
      })
      if(live||!this.settled){this.mesh.instanceMatrix.needsUpdate=this.crumbs.needsUpdate=true;this.settled=!live}
      this.chips.render(t)
      return live
   }
   private settled=false
   // Its splinters point at the wall, outwards in here and inwards out there.
   private wall(x:number,n:number,y:number):[number,number]{const a=wayOf(x,n,y)*Math.PI/180,k=this.inside?1:-1;return [Math.sin(a)*k,Math.cos(a)*k]}
}
