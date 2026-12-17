import * as T from 'three';
import {type Place} from './places';
import {type Game} from './game';
import {at,ground,sites,sin,cos,tau,dist,random} from './land';
import {bake,group,box,branch,cyl,oval,quill,hoop,stroke,gem,lit,mesh,shape,blade,surface,type Parent,type XYZ} from './forms';
import {gold,oak,cream,jade,slate,glow,aqua,gearWheel,shrineBell,house,note} from './props';
import {setAt} from './architecture';
import {conveyors,springs,updrafts,vents,secretSites} from './trials';
import {air,common} from './light';

function thicket(g:T.Group){
  const vine=0x593250;
  for(let i=0;i<5;i++){
    const a=i*2.4,dx=cos(a),dz=sin(a);
    const pts:XYZ[]=[];
    for(let j=0;j<=8;j++){
      const x=1.09*cos(j*Math.PI/8),y=.16+2.21*sin(j*Math.PI/8);
      pts.push([dx*x,y,dz*x]);
      if(j%2)quill(g,0xb2695c,[[x*dx,y,x*dz],[x*dx+.114,y+.241,x*dz],[x*dx-.041,y+.567,x*dz-.126]],.124)
    }
    stroke(g,vine,.091,pts)
  }
}
function bloom(g:T.Group,n:number){
  for(let i=0;i<14;i++){
    const a=i*2.399,r=.492+.17*Math.cos(i);
    const p=group(g,1.1*r*sin(a),.038,1.1*r*cos(a));p.rotation.y=a;
    const l=blade(p,i%2?0x60a234:0x82c740,.864,.511,.081);
    l.rotation.x=-.347;
    if(i%2===0){
      const h=.814+.57*cos(i*3.747);
      branch(p,0x519134,[0,0,0],[0,h,.463],.033);
      for(let j=0;j<5;j++){
        const b=j*tau/5;
        oval(p,[0xff8481,0xffecc8,0xffae50][n],.137*sin(b),h+.137*cos(b),.463,.104,.157,.084,true).rotation.z=-b
      }
      oval(p,gold,0,h,.52,.088,.09,.073,true)
    }
  }
}

export function echoArt(p:Place){
  const {s,n}=p,id=s.id;
  const g=group(),first=group(g),awake=group(g);
  first.name='asleep';awake.name='awake';
  const base=group(g);
  if(id===0){
    base.add(shrineBell(n,[0x73b8c4,0xf58293,0xffb74a][n]));
    bloom(awake,n)
  }else if(id===1){
    for(let i=0;i<9;i++){
      const a=i*tau/9;
      cyl(base,slate,.694*sin(a),.332,.694*cos(a),.271,.425,.874,6);
      gem(first,lit(0xff662b),.36*sin(a),.956,.36*cos(a),.241,.83+.47*sin(i*8),.242);
      gem(awake,aqua,.36*sin(a),.691,.36*cos(a),.14,.446,.132)
    }
    hoop(base,gold,0,.606,0,.981,.062).rotation.x=1.571;
    base.add(shrineBell(n,0x694652))
  }else if(id===2){
    for(const x of [-1.473,1.473]){
      cyl(base,0xa73f49,x,2.228,0,.131,.214,5.43);
      for(const y of [.36,4.42])cyl(base,gold,x,y,0,.254,.25,.28)
    }
    box(base,oak,0,4.692,0,4.21,.277,.482);
    box(base,gold,0,4.822,0,4.37,.064,.484);
    branch(base,oak,[0,3.91,0],[0,4.75,0],.045);
    shape(base,0xbdd4eb,[[2.8,.769],[2.956,.744],[3.272,.524],[3.661,.476],[3.931,.329],[4.013,.091],[4.082,0]]);
    cyl(base,gold,0,2.91,0,.814,.831,.098);
    oval(base,slate,0,2.702,0,.177,.287,.177);
    hoop(first,lit(0xffbc49),0,3.38,.59,.277,.043);
    note(awake,0,3.372,.62,1.47,aqua)
  }else if(id===3){
    cyl(base,slate,0,.579,0,.407,.726,1.481);
    box(base,oak,0,1.96,-.16,2.3,2.3,.58,.176);
    const wheel=gearWheel();wheel.position.set(0,1.951,.28);wheel.scale.setScalar(.504);wheel.name='wheel';
    gem(wheel,glow,0,1.668,.388,.279,.614,.216);
    g.add(wheel);
    gem(first,lit(0xff824d),0,3.396,.24,.248,.255,.174);
    gem(awake,aqua,0,3.396,.24,.248,.255,.174)
  }else if(id===4){
    cyl(base,0x9b5c39,0,.68,0,.664,.544,1.39,14);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      branch(base,cream,[.674*sin(a),1.27,.674*cos(a)],[.608*sin(a+.26),.185,.608*cos(a+.26)],.027)
    }
    cyl(base,cream,0,1.354,0,.722,.694,.11);
    thicket(first);bloom(awake,2)
  }else if(id===5){
    for(let i=-2;i<=2;i++){
      const l=gem(base,[0xff89bb,0x6fd5fb,0xbc97fd][n],i*.408,1.06,.113*cos(i),.432,2.07-.531*Math.abs(i),.443);
      l.rotation.z=-i*.174
    }
    for(let i=0;i<3;i++)hoop(awake,glow,0,1+i*.48,0,1.22-i*.206,.024).rotation.x=1.57;
    note(first,0,1.861,.57,1.624,glow)
  }else if(id===6||id===7){
    cyl(base,slate,0,.283,0,.704,.889,.772);
    if(id===6){
      const horn=group(base,0,.816,0);horn.rotation.z=-.969;
      shape(horn,gold,[[0,.118],[1.2,.154],[1.632,.302],[1.952,.623],[2.042,.72],[2.039,.647],[1.781,.275],[1.56,.066]]);
      hoop(horn,cream,0,2.04,0,.717,.043).rotation.x=1.571;
      stroke(base,oak,.106,[[0,.794,0],[-.66,1,0],[-.77,1.464,0],[-.317,1.741,0]])
    }else{
      for(let i=0;i<18;i++){
        const a=i*.511,r=.074+.033*i;
        oval(base,i%2?0xff9b73:0xffe0a9,r*cos(a),1.464+r*sin(a),.029*i,r*.61,r*.68,.464,true).rotation.z=a
      }
    }
    note(awake,0,2.62,.12,1.74,glow)
  }else if(id===8){
    base.add(shrineBell(n,0x376998));
    stroke(base,jade,.085,[[0,1.942,0],[0,2.766,0],[.718,3.14,0],[1.081,2.647,0]]);
    oval(first,lit(0x7dc4ff),1.071,2.596,0,.167);
    oval(awake,glow,1.071,2.596,0,.371);
    for(let j=0;j<8;j++)gem(awake,aqua,1.66*sin(j*.785),1.78+.8*cos(j),1.66*cos(j*.785),.071,.224,.093)
  }else{
    const relic=group(base,0,.78,0);
    if(n===0){relic.add(house());relic.scale.setScalar(.277)}
    if(n===1){relic.add(gearWheel());relic.scale.setScalar(.52);relic.position.y=1.69}
    if(n===2)for(let j=0;j<4;j++)hoop(relic,j%2?aqua:glow,0,.48+j*.461,0,.439+j*.211,.044).rotation.x=1.41;
    cyl(base,slate,0,.276,0,1.35,1.65,.94,12);
    hoop(awake,glow,0,1,0,1.71,.06).rotation.x=1.57;
    hoop(first,jade,0,1,0,1.71,.06).rotation.x=1.57
  }
  for(const q of [first,awake,base])bake(q);
  return g
}

function lavaMaterial(){
  return new T.ShaderMaterial({uniforms:air,side:T.DoubleSide,
    vertexShader:'varying vec3 wp; void main(){ wp=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
    fragmentShader:common+`
      varying vec3 wp;
      void main(){
        vec2 q=wp.xz*.83;
        float crust=fb(q+vec2(clock*.31,noise2D(q+clock*.38)));
        float hot=1.-smoothstep(.03,.185,abs(crust-.46));
        vec3 fire=mix(vec3(.165,.026,.027),vec3(1.38,.19,.014),hot);
        fire=mix(fire,vec3(1.61,.952,.159),pow(hot,11.));
        gl_FragColor=vec4(mix(fire,mist,smoothstep(37.,162.,distance(cameraPosition,wp))),1.);
        #include <colorspace_fragment>
      }`})
}
export class Features{
  roots=sites.map(()=>group());airflow:T.Group[]=[];secrets:T.Group[]=[];rollers:T.Group[]=[];
  fire=lavaMaterial();
  constructor(readonly game:Game,parent:Parent){
    this.roots.forEach(g=>parent.add(g));
    const placed=(id:number,x:number,z:number)=>{
      const g=group(this.roots[id]),s=sites[id],p=at(s,x,z);
      setAt(g,p,ground(p.x,p.z),s.yaw);return g
    };
    for(const [x,z,r] of vents){
      const s=sites[1],g=group(this.roots[1]);
      mesh(g,surface(40,9,(u,v)=>{
        const a=u*tau,k=v*r*(1+.054*sin(a*7))+1e-4;
        const p=at(s,x+sin(a)*k,z+cos(a)*k);
        return [p.x,ground(p.x,p.z)+.094,p.z]
      },true),this.fire)
    }
    for(const [x,z] of springs){
      const g=placed(6,x,z);
      cyl(g,jade,0,.152,0,1.58,1.59,.42);
      const spiral:XYZ[]=[];
      for(let i=0;i<49;i++)spiral.push([.876*cos(i*.524),.286+i*.013,.876*sin(i*.524)]);
      stroke(g,gold,.102,spiral,50);
      cyl(g,0xff7581,0,.954,0,1.366,1.377,.284);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        const stripe=box(g,cream,.789*sin(a),1.112,.789*cos(a),.27,.08,1.147);
        stripe.rotation.y=a
      }
      bake(g)
    }
    for(const [x,z,w,d,dir] of conveyors){
      const g=placed(3,x,z),s=sites[3];
      for(let i=0;i<24;i++){
        const dx=w*(i/24-.5),p=at(s,x+dx,z);
        const drum=group(g,dx,ground(p.x,p.z)-g.position.y+.09,0);
        cyl(drum,i%5?slate:gold,0,0,0,.244,.244,d,8).rotation.x=1.571;
        for(const side of [-1,1])box(drum,gold,0,0,side*d*.52,.582,.174,.153);
        if(i%4===0){
          const arrow=group(drum,0,.251,0);
          for(const side of [-1,1])branch(arrow,cream,[-.194*dir,0,.61*side],[.206*dir,0,0],.062)
        }
      }
      bake(g)
    }
    const rand=random(48373);
    for(const [x,z] of updrafts){
      const g=placed(2,x,z);
      for(let i=0;i<32;i++){
        const a=rand()*tau;
        const l=blade(g,0xffe6b7,.76,.23,.016);
        l.position.set(1.8*cos(a),rand()*17,1.8*sin(a));l.rotation.y=-a
      }
      for(const y of [.23,.69,1.19])hoop(g,aqua,0,y,0,2.04-y*.33,.033).rotation.x=1.571;
      this.airflow.push(bake(g))
    }
    for(const q of secretSites){
      const g=group(this.roots[q.info.site]);setAt(g,q);
      if(q.info.site===0)thicket(g);
      if(q.info.site===1)g.position.y+=4.33;
      for(let i=0;i<3;i++){
        const r=hoop(g,i%2?gold:aqua,0,1.1,0,.762,.03);
        r.rotation.set(i*.64,i*.94,0)
      }
      note(g,0,1.1,0,1.9,glow);this.secrets.push(bake(g))
    }
  }
  update(t:number){
    const p=this.game.player.pos;
    this.roots.forEach((g,i)=>g.visible=dist(p,sites[i])<144);
    this.airflow.forEach(g=>g.rotation.y=t*1.91);
    this.secrets.forEach((g,i)=>{g.visible=!this.game.save.taken.includes('secret'+i);g.rotation.y=t*.44})
  }
}
