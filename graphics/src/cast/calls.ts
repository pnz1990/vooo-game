import * as T from 'three'
import {V,TAU,rng} from '../math'
import {globals,type Fields} from '../render/field'
import type {Echo} from '../gameplay/echo'
import type {Gleam} from '../gameplay/gleam'
import type {Player} from '../gameplay/player'
import type {Breath} from '../gameplay/breath'

// What one sees of a call: a thin shell of sound that runs over the ground, a burst of light, and the pearls of air that
// rise from him while he is under water.
const shell=(u:Fields,look:{value:T.Vector4},fragment:string)=>new T.ShaderMaterial({uniforms:{...u,look},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec3 P,N;void main(){vec4 q=modelMatrix*vec4(position,1.);P=q.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
   fragmentShader:globals+'uniform vec4 look;varying vec3 P,N;void main(){vec3 e=normalize(cameraPosition-P);float f=1.-abs(dot(normalize(N),e)),near_=smoothstep(.4,3.,distance(cameraPosition,P));'+fragment+'}'})
const many=26
export class Calls{
   readonly root=new T.Group()
   private readonly ring:T.Mesh
   private readonly burst:T.Mesh
   private readonly air:T.InstancedMesh
   private readonly song={value:new T.Vector4()}
   private readonly light={value:new T.Vector4()}
   private readonly pearls=Array.from({length:many},()=>({at:new V(),born:-9,size:0,sway:0}))
   private readonly pose=new T.Object3D()
   private readonly dice=rng(7177)
   private next=0;private owed=0
   constructor(u:Fields){
      this.root.name='Calls'
      const ball=new T.IcosahedronGeometry(1,20)
      // Three rings, one behind the other, and brighter where they are close to the ground.
      this.ring=new T.Mesh(ball,shell(u,this.song,'float up=P.y-look.x,low=exp(-abs(up)*.42),w=texture(randomField,vec2(atan(N.x,N.z)*.6,P.y*.05-t*.1)).r;float lines=pow(.5+.5*cos(up*5.2+3.*w),6.)*exp(-abs(up)*.30);float a=(pow(f,4.)*.42+low*.50*(.5+.8*w)+lines*.75)*look.y*near_;gl_FragColor=vec4(mix(vec3(.42,.86,1.),vec3(1.,.93,.62),low)*a,a);'))
      this.burst=new T.Mesh(ball,shell(u,this.light,'float a=(pow(f,2.)*.95+.34)*look.y*near_;gl_FragColor=vec4(mix(vec3(1.,.78,.38),vec3(1.,.97,.82),f)*a*1.6,a);'))
      this.ring.name='A call on its way';this.burst.name='A burst of light'
      this.air=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
         vertexShader:'varying vec3 N,E;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);N=normalize(normal);E=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
         fragmentShader:globals+'varying vec3 N,E;void main(){float f=1.-sat(dot(normalize(N),normalize(E))),w=smoothstep(.93,.97,dot(normalize(N),normalize(vec3(-.4,.8,.3))));gl_FragColor=vec4(mix(vec3(.66,.90,1.),vec3(1.),w)*mix(.5,1.,day),.16+.55*f*f+w*.7);}'}),many)
      this.air.name='Pearls of air';this.pose.scale.setScalar(0);this.pose.updateMatrix();for(let i=0;i<many;i++)this.air.setMatrixAt(i,this.pose.matrix)
      for(const m of [this.ring,this.burst,this.air]){m.frustumCulled=false;m.renderOrder=43;m.visible=false;m.userData.noShade=m.userData.noMirror=true;this.root.add(m)}
   }
   render(t:number,dt:number,hero:Player,echo?:Echo,gleam?:Gleam,breath?:Breath){
      const {ring,burst,air,pearls,pose,dice}=this
      ring.visible=!!echo?.out
      if(ring.visible){const r=Math.max(.05,echo!.reach);ring.position.copy(echo!.at);ring.scale.setScalar(r);this.song.value.set(echo!.at.y-.6,Math.max(0,1-(r/78)**2),0,0)}
      burst.visible=!!gleam&&gleam.power>0
      if(burst.visible){burst.position.copy(gleam!.at);burst.scale.setScalar(Math.max(.05,gleam!.reach));this.light.value.set(0,gleam!.power,0,0)}
      // One pearl now and then, more while he swims hard or runs out of breath.
      const under=hero.swim===2||!hero.swim&&hero.wet>.93
      if(under&&hero.sea){
         this.owed+=dt*(1.6+hero.pace*.5+(breath?.short?3:0))
         for(;this.owed>1;this.owed--){const o=pearls[this.next=(this.next+1)%many],s=Math.sin(hero.yaw),c=Math.cos(hero.yaw),k=hero.swim&&hero.pace>1.2?.75:.12;o.at.set(hero.p.x+s*k+dice(-.08,.08),hero.p.y+(k>.5?.85:1.25),hero.p.z+c*k+dice(-.08,.08));o.born=t;o.size=dice(.018,.055);o.sway=dice(0,TAU)}
      }
      let seen=false;const top=hero.sea?.level(hero.p.x,hero.p.z)??Infinity
      for(let i=0;i<many;i++){
         const o=pearls[i],a=t-o.born,y=o.at.y+a*(1.1+o.size*9),on=a>=0&&a<5&&y<top;seen||=on
         pose.position.set(o.at.x+Math.sin(a*4+o.sway)*.06*Math.min(1,a),y,o.at.z+Math.cos(a*3.3+o.sway)*.06*Math.min(1,a));pose.scale.setScalar(on?o.size*Math.min(1,a*6)*(1+a*.12):0);pose.updateMatrix();air.setMatrixAt(i,pose.matrix)
      }
      air.visible=seen;if(seen)air.instanceMatrix.needsUpdate=true
   }
}
