import * as T from 'three';
import {group,bake,box,cyl,branch,hoop,stroke,shape,quill,oval,gem,lit,mesh,surface,blade,vector,type Parent,type XYZ} from './forms';
import {abs,clamp,cos,damp,ground,hypot,max,mix,sin,tau} from './land';
import type {ItemId} from '../../src/sim/types';

const moss=0x51873b,edge=0x95be49,leaf=0x356639,shadow=0x203d2d,
  brass=0xffc650,skin=0xffca96,hair=0x77402a,leather=0x77422c,sole=0x422837,linen=0xe5aa59,ink=0x331f28;

export function melodica(){
  const g=group();
  box(g,0x19478e,0,0,0,.76,.19,.064,.031);
  box(g,0x279ff3,0,.009,.019,.754,.183,.06,.028);
  box(g,0x94edff,0,.078,.048,.66,.009,.006);
  for(let i=0;i<19;i++)box(g,0xffffec,(i-9)*.0366,-.017,.056,.0349,.115,.023,.004);
  for(const i of [0,1,2,4,5,7,8,9,11,12,14,15,16])
    box(g,0x172239,(i-8.5)*.0366,.006,.078,.021,.065,.02,.003);
  oval(g,brass,.296,.058,.052,.018,.012,.007);
  box(g,brass,.311,.076,.054,.006,.044,.006);
  stroke(g,0xf5fffc,.015,[[-.36,.012,0],[-.45,.04,0],[-.435,.175,-.01],[-.32,.219,-.03],[-.135,.21,-.075]],20);
  box(g,0xfffbea,-.105,.21,-.082,.095,.044,.043,.012);
  return bake(g)
}
export function makePip(){
  const g=group(),body=group(g);
  oval(body,lit(0xffda51),0,0,0,.13,.151,.118);
  oval(body,lit(0xfff8b6),0,.004,.052,.106,.124,.079);
  stroke(body,leaf,.009,[[0,.135,0],[.018,.195,0],[.072,.224,0]]);
  oval(body,0x86ce39,.084,.225,0,.058,.024,.023).rotation.z=.49;
  for(const s of [-1,1]){
    oval(body,ink,s*.046,.015,.125,.012,.026,.009);
    oval(body,0xff9560,s*.077,-.015,.109,.017,.009,.008)
  }
  stroke(body,ink,.004,[[-.016,-.025,.132],[0,-.034,.133],[.016,-.025,.132]]);
  bake(body);
  const wings=[-1,1].map(s=>{
    const pivot=group(g,s*.076,.052,-.03);
    oval(pivot,lit(0xe2fbff),s*.078,.061,0,.121,.05,.016).rotation.z=s*.63;
    return pivot
  });
  return {g,wings}
}
function head(){
  const h=group(),face=group(h);
  const rings=[
    [.205,.343,.351,-.004],[.139,.393,.412,.011],[.05,.415,.436,.026],
    [-.115,.399,.421,.047],[-.249,.336,.355,.082],[-.38,.241,.237,.145],
    [-.49,.147,.145,.175],[-.595,.087,.092,.126],[-.68,.039,.047,.034],[-.703,.003,.004,-.038]
  ];
  function hood(t:number,j:number):XYZ{
    const [z,w,r,y]=rings[j],a=t*tau,k=1+.016*sin(a*8+j*.6);
    return [sin(a)*w*k+j*j*.0017,cos(a)*r*k+y,z-.114*cos(a)+.023*cos(3*a)]
  }
  mesh(face,surface(40,rings.length-1,(t,v)=>hood(t,Math.round(v*(rings.length-1))),true),moss);
  for(const [j,r,c] of [[0,.041,leaf],[0,.022,edge],[1,.008,brass]]){
    const pts=Array.from({length:41},(_,i)=>hood(i/40,j));
    if(r===.022)for(const pt of pts)pt[2]+=.027;
    stroke(face,c,r,pts,54)
  }
  oval(face,shadow,0,0,.067,.354,.378,.265);
  oval(face,hair,0,.025,.112,.345,.36,.293);
  oval(face,skin,0,-.04,.169,.311,.312,.269);
  for(const s of [-1,1]){
    oval(face,skin,.298*s,-.068,.21,.069,.098,.064).rotation.z=-s*.33;
    oval(face,0xe68b69,.321*s,-.07,.254,.035,.055,.024);
    oval(face,0xf79972,.207*s,-.142,.348,.052,.026,.015).rotation.y=s*.67;
    for(let j=0;j<3;j++)oval(face,0xb66d50,(.182+j*.023)*s,-.133+.009*(j%2),.373-j*.014,.006);
    quill(face,hair,[[s*.225,.19,.263],[s*.287,.097,.284],[s*.284,-.081,.287]],.072,.81);
    stroke(face,ink,.012,[[s*.075,.084,.413],[s*.135,.109,.395],[s*.199,.091,.352]]);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.087;
    quill(face,i%2?hair:0x874a2c,[[x*.64,.245,.242],[x,.187,.345-1.06*x*x],[x-.057,.092+.062*cos(i*1.85),.426-1.16*x*x]],.074,.75,12,1.1)
  }
  oval(face,0xf5a572,0,-.096,.438,.024,.016,.017);
  stroke(face,0x743831,.009,[[-.067,-.173,.404],[-.017,-.189,.402],[.041,-.182,.403],[.069,-.164,.402]]);
  // Stitched leaf pin on the cowl.
  for(const s of [-1,1])oval(face,brass,-.331+s*.038,.166,.155,.032,.086,.019).rotation.z=-s*.61;
  gem(face,0x37cbc1,-.324,.104,.19,.045,.059,.032);
  bake(face);
  const eyes=[-1,1].map(s=>{
    const eye=group(h,s*.132,-.042,.409);eye.rotation.y=s*.36;
    oval(eye,ink,0,.009,0,.071,.091,.032);
    oval(eye,0xfff8e8,0,0,.006,.069,.085,.031);
    oval(eye,0x673624,-s*.006,.006,.027,.049,.076,.024);
    oval(eye,0xc6782b,-s*.006,-.032,.043,.036,.028,.009);
    oval(eye,ink,-s*.007,.017,.044,.034,.056,.016);
    oval(eye,lit(0xffffff),-.02,.045,.06,.016);
    oval(eye,lit(0xffefb2),.019,-.025,.058,.008);
    return bake(eye)
  });
  return {h,eyes}
}
function capePanel(t:number,v:number):XYZ{
  const u=t*2-1,fold=.033*sin(u*11+.8*v);
  return [u*(.23+.235*v),-.68*v+.074*u*u+v**5*(.048*sin(13*u)+.028*cos(25*u)),
    -.14-.185*v+.116*u*u+fold]
}
function cape(){
  const c=group();
  mesh(c,surface(32,14,capePanel),moss);
  for(const f of [.87,.94]){
    const pts=Array.from({length:33},(_,j)=>capePanel(j/32,f));for(const v of pts)v[2]-=.009;
    stroke(c,f===.87?brass:leaf,.009,pts,38,4)
  }
  for(let i=0;i<3;i++){
    for(const s of [-1,1]){
      const u=.5+s*(.058+.023*i),f=.3+i*.128;
      const [x,y,z]=capePanel(u,f);
      oval(c,brass,x,y,z-.052,.032,.062,.01).rotation.z=-s*.68
    }
  }
  gem(c,0xfff5a8,0,-.143,-.236,.046,.092,.017);
  return bake(c)
}

export interface Motion{
  pos:T.Vector3,yaw:number,vy:number,speed:number,phase:number,onGround:boolean,
  swimming:boolean,glide:boolean,climb:boolean,guard:boolean,attack:number,hurt:number,items:ItemId[]
}
export class Hero{
  root=group();torso=group(this.root,0,.55,0);
  head=head();cape=cape();pip=makePip();instrument=melodica();
  shield=group();sword=group();bubble=group(this.root,0,.86,0);
  arms:T.Group[]=[];elbows:T.Group[]=[];legs:T.Group[]=[];knees:T.Group[]=[];boots:T.Group[]=[];
  glider=group(this.torso,0,1.39,0);
  sling=group();
  run=0;lift=0;swim=0;cloth=0;
  constructor(parent:Parent){
    parent.add(this.root,this.pip.g);this.torso.add(this.head.h,this.cape,this.instrument,this.glider);
    this.head.h.position.set(0,.803,.038);this.cape.position.set(0,.533,-.02);
    this.instrument.position.set(.038,.421,.519);
    const chest=group(this.torso);
    shape(chest,linen,[[-.084,0],[-.08,.251,.205],[.04,.244,.19],[.135,.2,.153],[.35,.24,.174],[.45,.226,.149],[.5,.12,.122],[.51,0]],24,.035);
    shape(chest,leather,[[.066,.236,.19],[.152,.224,.174]]);
    box(chest,brass,0,.105,.194,.112,.085,.03,.014);
    box(chest,leather,0,.104,.208,.07,.046,.008);
    branch(chest,leather,[-.176,.15,.129],[.151,.46,.133],.034,.04);
    oval(chest,leaf,0,.488,-.03,.34,.152,.295);
    oval(chest,moss,0,.536,0,.328,.116,.261);
    hoop(chest,brass,0,.455,.248,.061,.014);
    gem(chest,0x26dace,0,.455,.252,.048,.067,.031);
    box(chest,0x8b4c26,.223,.072,.055,.113,.137,.154,.029);
    oval(chest,brass,.244,.086,.137,.021);
    bake(chest);
    for(const side of [-1,1]){
      const leg=group(this.root,side*.122,.548),thigh=group(leg);
      branch(thigh,sole,[0,.015,0],[0,-.211,0],.106,.076);
      oval(thigh,sole,0,-.194,0,.079);
      bake(thigh);
      const knee=group(leg,0,-.198,0),boot=group(knee);
      cyl(boot,leather,0,-.099,0,.095,.085,.233);
      cyl(boot,0xad6135,0,-.029,0,.119,.104,.076);
      cyl(boot,brass,0,-.069,0,.103,.1,.016);
      oval(boot,0x96522d,0,-.234,.045,.112,.102,.177);
      oval(boot,sole,0,-.297,.045,.116,.049,.181);
      bake(boot);
      const fin=group(knee,side*.1,-.068,0);
      for(let i=0;i<3;i++)oval(fin,0xffefaf,0,i*.029,-.057,.022,.026,.093-i*.012).rotation.x=.58;
      bake(fin);this.boots.push(fin);
      this.legs.push(leg);this.knees.push(knee);
      const arm=group(this.torso,side*.24,.401,0),sleeve=group(arm);
      oval(sleeve,linen,0,-.074,0,.107,.153,.114);
      cyl(sleeve,0x935431,0,-.158,0,.11,.107,.029);bake(sleeve);
      const elbow=group(arm,0,-.176,0),glove=group(elbow);
      branch(glove,skin,[0,.04,0],[0,-.152,0],.074,.066);
      cyl(glove,leather,0,-.079,0,.088,.075,.113);
      cyl(glove,brass,0,-.124,0,.081,.077,.019);
      oval(glove,skin,0,-.192,.013,.075,.091,.081);
      oval(glove,skin,-side*.06,-.17,.05,.039,.055,.044);bake(glove);
      this.arms.push(arm);this.elbows.push(elbow);
      for(let i=0;i<6;i++){
        const wing=blade(this.glider,i%2?0x9cca42:0x77b351,1.47-.08*i,.58,.26);
        wing.rotation.y=side*(.88+i*.29)
      }
      branch(this.glider,leather,[0,-.01,0],[side*.46,-.35,.07],.025)
    }
    bake(this.glider);
    this.elbows[0].add(this.shield);
    this.shield.position.set(-.094,-.124,.011);
    this.shield.rotation.y=-1.3;
    oval(this.shield,leather,0,0,0,.228,.291,.062);
    oval(this.shield,0xc78239,0,-.018,.026,.208,.25,.057);
    oval(this.shield,0x6c412a,0,.146,.042,.248,.124,.059);
    quill(this.shield,leaf,[[0,.218,0],[0,.303,.01],[-.103,.39,0]],.043);
    gem(this.shield,brass,0,-.049,.084,.063,.114,.026);bake(this.shield);
    this.elbows[1].add(this.sword,this.sling);
    for(const w of [this.sword,this.sling])w.position.set(0,-.195,.04);
    cyl(this.sword,leather,0,0,0,.033,.035,.269);
    box(this.sword,brass,0,.129,0,.27,.051,.093,.016);
    gem(this.sword,0xe4fff6,0,.449,0,.083,.396,.044);
    for(const s of [-1,1])quill(this.sword,0x669431,[[0,.115,0],[s*.104,.216,0],[s*.114,.356,0]],.056);
    bake(this.sword);this.sword.rotation.x=1.15;
    for(const s of [-1,1])branch(this.sling,leather,[0,.014,0],[s*.107,.208,0],.028);
    branch(this.sling,brass,[-.107,.2,0],[.107,.2,0],.012);
    bake(this.sling);
    oval(this.bubble,new T.MeshBasicMaterial({color:0x63ebff,opacity:.2,transparent:true,depthWrite:false}),0,0,0,1.08);
    hoop(this.bubble,lit(0xabefff),0,0,0,1.08,.009)
  }
  update(m:Motion,t:number,dt:number,playing=false){
    const {pos,yaw,phase,items}=m;
    this.root.position.copy(pos);this.root.rotation.y=yaw;
    this.run=damp(this.run,clamp(m.speed/4),14,dt);
    this.swim=damp(this.swim,m.swimming?.96:0,9,dt);
    this.lift=damp(this.lift,m.onGround||m.swimming?0:1,17,dt);
    const run=this.run,lift=this.lift,sw=this.swim,cycle=sin(phase),attack=sin(Math.PI*clamp(m.attack/.41));
    const stride=run*(1-.87*lift),bounce=.057*abs(cos(phase))*stride;
    this.torso.position.y=.55+bounce+.009*sin(t*3.2)-.096*sw;
    this.torso.rotation.set(.15*run+.5*sw+.27*Number(m.glide)-.17*Number(m.hurt>1.1),-.1*cycle*run-attack*.94,-.048*cycle*run);
    this.head.h.rotation.set(-.09*run-.32*sw+.03*sin(2.7*t),.084*cycle*run+.079*sin(t*1.7),.032*cos(t*1.23));
    for(const eye of this.head.eyes)eye.scale.y=clamp((abs((t+1)%3.75-1.85)-.028)*19,.064,1);
    this.cloth=damp(this.cloth,.055+.77*run+.36*lift+.066*sin(t*5+phase*.5),9,dt);
    this.cape.rotation.x=this.cloth;this.cape.rotation.z=.085*sin(t*4)*run;
    this.glider.visible=m.glide;this.instrument.visible=playing;
    this.shield.visible=!playing&&items.includes('shield');
    this.sword.visible=!playing&&items.includes('sword');this.sling.visible=!playing&&!this.sword.visible&&items.includes('slingshot');
    this.bubble.visible=items.includes('bubble')&&m.guard;
    for(let i=0;i<2;i++){
      const side=i*2-1,s=side*cycle,leg=this.legs[i],knee=this.knees[i];
      this.boots[i].visible=items.includes('windBoots');
      const foot=ground(pos.x+side*.12*cos(yaw),pos.z-side*.12*sin(yaw));
      const up=m.onGround?clamp(foot-pos.y,-.08,.14):0;
      leg.position.y=.55+up+bounce*.34;
      leg.rotation.x=-(.8*stride*s+.22*stride)-lift*(.38+.51*side)+sw*(.72+.32*sin(t*7+side*1.57));
      knee.rotation.x=.082+max(0,-side*cos(phase))*.98*stride+.42*lift;
      const arm=this.arms[i],elbow=this.elbows[i];
      arm.rotation.x=m.glide?-2.76:m.climb?-2.1+s*.49:playing?-.94:
        m.guard&&i===0?-1.36:.63*s*run-.12-attack*(i?1.49:.39)-sw*(1.06+sin(t*5)*side);
      arm.rotation.z=side*(.19+lift*.72+.19*sw);
      elbow.rotation.x=playing?-1.09:-.26-.37*run;
      if(m.climb)leg.rotation.x-=.68*s
    }
    const p=this.pip.g;
    p.position.set(pos.x-.91*cos(yaw)+.18*sin(2*t),pos.y+1.67+.126*sin(3.1*t),pos.z+.91*sin(yaw)+.22*cos(t));
    p.rotation.y=yaw+Math.PI+.45*cos(t*1.7);
    this.pip.wings.forEach((w,i)=>w.rotation.y=(i*2-1)*sin(t*26)*.91)
  }
}
export function contact(parent:Parent){
  const g=new T.CircleGeometry(1,24);g.rotateX(-Math.PI/2);
  const m=mesh(parent,g,new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 tex;void main(){gl_FragColor=vec4(.082,.046,.122,.46*pow(max(0.,1.-length(tex-.5)*2.),.72));}'}));
  m.castShadow=false;
  return (p:T.Vector3,size=1)=>{
    const h=ground(p.x,p.z);
    m.position.set(p.x,h+.043,p.z);
    const dx=ground(p.x-.35,p.z)-ground(p.x+.35,p.z),dz=ground(p.x,p.z-.35)-ground(p.x,p.z+.35);
    m.quaternion.setFromUnitVectors(vector(0,1,0),vector(dx,.7,dz).normalize());
    m.scale.set(.65*size,1,.48*size);m.visible=hypot(p.y-h,0)<mix(3,5,size*.3)
  }
}
