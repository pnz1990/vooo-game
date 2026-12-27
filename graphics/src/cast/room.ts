import * as T from 'three'
import {globals,type Fields} from '../render/field'
import {penumbra} from '../render/shadow'
import {melodica} from './melodica'
import {V} from '../math'
import {Vooo} from './vooo'
import {Study} from '../motion/study'
import {Pip} from './pip'
import {Charms} from './charms'
import {home,pipPerch} from '../world/layout'

function cyclorama(u:Fields){
 const mat=new T.ShaderMaterial({uniforms:u,side:T.BackSide,
 vertexShader:`varying vec3 dir;
    void main(){
      dir=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    }`,
 fragmentShader:globals+penumbra+`
   varying vec3 dir;
   uniform float platform;
   void main(){
     vec3 d=normalize(dir);
     vec3 pale=vec3(.894,.848,.734);
     vec3 blue=vec3(.375,.507,.626);
     vec3 plaster=mix(pale,blue,smoothstep(-.395,.447,d.y));
     float corner=dot(d.xz,normalize(vec2(-.222,.643)));
     plaster+=.069*corner;
     vec3 light=mix(vec3(.149,.186,.29),mix(vec3(1.),vec3(1.,.846,.734),gold*.65),day);
     float y=max(.0001,cameraPosition.y);
     float line=y/max(.0001,-d.y);
     vec3 p=cameraPosition+d*line;
     float matte=smoothstep(1.4,16.,line);
     float k=1.-matte;
     if(k>.001&&platform>.5){
       float blocked=shadeAt(p,vec3(0.,1.,0.));
       float fall=exp(-dot(p.xz,p.xz)*4.91)*.28;
       plaster*=mix(1.,(.78+.22*blocked)*(1.-fall),k);
       vec2 field=p.xz*.1;
       plaster+=.017*brush(field)*k;
     }
     gl_FragColor=vec4(dye(plaster)*light,1.);
   }`})
 const mesh=new T.Mesh(new T.SphereGeometry(48,14,8),mat)
 mesh.frustumCulled=false
 mesh.renderOrder=901
 mesh.name='Studio horizon'
 return mesh
}

export class Room{
  group=new T.Group()
  instrument:T.Group
  hero:Vooo
  study:Study
  moving=false
  spirit:Pip
  charms:Charms
  outdoors=false
  backdrop:T.Mesh
  active=false
  target=new V()
  constructor(readonly u:Fields){
     u.display={value:0};u.platform={value:0}
     this.backdrop=cyclorama(u)
     this.instrument=melodica(u)
     this.instrument.position.set(.028,.731,.0)
     this.instrument.rotation.set(-.227,-.26,-.113)
     this.hero=new Vooo(u)
     this.study=new Study(this.hero)
     this.spirit=new Pip(u)
     this.charms=new Charms(u,this.hero)
     this.group.add(this.backdrop,this.instrument,this.hero.node,this.spirit.node,this.charms.root)
     this.group.name='Model studio'
  }
  open(name:string){
    this.hero.scarf.reset()
    this.moving=name==='stride'||name==='leap'
    if(this.moving)this.study.reset(name)
    this.active=this.moving||['melodica','portrait','model','back','pip'].includes(name)
    this.outdoors=name==='lake'
    this.group.visible=this.active||this.outdoors
    this.backdrop.visible=this.active
    this.instrument.visible=name==='melodica'
    const hero=this.hero.node
    const spirit=this.spirit.node
    this.spirit.outdoors(this.outdoors)
    this.u.pipLight.value.w=0
    spirit.visible=this.outdoors||name==='pip'
    hero.visible=this.group.visible&&!this.instrument.visible&&name!=='pip'
    this.u.actorShade.value=Number(hero.visible||spirit.visible)
    spirit.position.copy(this.outdoors?pipPerch:new V())
    if(this.outdoors)spirit.position.y-=.0032
    spirit.rotation.y=this.outdoors?-1.646:0
    if(this.outdoors){
       hero.position.copy(home)
       hero.rotation.y=Math.PI+.015
    }else{
       hero.position.set(0,0,0)
       hero.rotation.y=0
    }
    this.u.platform.value=Number(this.active&&(hero.visible||spirit.visible))
    this.u.display.value=Number(this.active)
    this.target.set(0,name==='portrait'?1.224:name==='pip'?.252:name==='leap'?1.866:.736,0)
  }
}
