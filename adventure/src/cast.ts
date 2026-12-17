import {tractor,grapeDragon,knight,spongeKing,ermine,royalTwin} from './regalia';
import * as T from 'three';
import {type Creature} from './battle';
import {bake,group,oval,shape,box,blade,branch,stroke,gem,quill,hoop,cyl,lit,surface,mesh,type XYZ} from './forms';
import {gold,oak,glow,aqua,slate,cream} from './props';
import {sin,cos,tau,clamp} from './land';

const ink=0x301831,green=0x4d992d,red=0xef3650;
function leaves(g:T.Group,y:number,size:number){
  const crown=group(g,0,y,0);
  for(let i=0;i<9;i++){
    const l=blade(crown,i%2?0x398936:0x83b12b,size*(.8+.16*sin(i)),size*.53,.31);
    l.rotation.order='YXZ';l.rotation.y=i*2.4;l.rotation.x=sin(i*2.4)*.25
  }
  quill(crown,green,[[0,0,0],[0,.26,0],[.19,.39,0]],.108)
}
function crown(g:T.Group){
  cyl(g,gold,0,.127,0,.51,.461,.28);
  for(let i=0;i<7;i++){
    const a=i*tau/7;
    gem(g,gold,.469*sin(a),.301,.469*cos(a),.208,.329,.208);
    oval(g,glow,.469*sin(a),.642,.469*cos(a),.067,.067,.067,true);
    gem(g,i%2?red:aqua,.546*sin(a),.27,.546*cos(a),.084,.139,.084)
  }
  hoop(g,cream,0,.04,0,.49,.033).rotation.x=1.57
}
function face(g:T.Group,w:number,h:number,d:number){
  const eyes=group(g,0,h,d),brows:T.Group[]=[];
  for(const s of [-1,1]){
    const eye=group(eyes,s*w*.323,0,-.061);eye.rotation.y=s*.27;
    oval(eye,ink,0,.012,0,.176,.242,.072);
    oval(eye,0xfff6e1,0,0,.016,.167,.222,.079);
    oval(eye,ink,-s*.034,-.017,.068,.104,.168,.074);
    oval(eye,0x955148,-s*.039,-.099,.113,.069,.063,.021);
    oval(eye,lit(0xfffefd),-.045-s*.027,.042,.143,.043);
    oval(eye,glow,.033-s*.023,-.068,.134,.016);
    const brow=group(g,s*w*.341,h+.24,d+.012);
    stroke(brow,ink,.041,[[-.204,0,0],[0,.044,.029],[.204,.016,0]]);
    brows.push(bake(brow));
    oval(g,0xff8765,s*w*.534,h-.204,d-.129,.107,.058,.037)
  }
  bake(eyes);
  const mouth=group(g,0,h-.325,d+.009);
  stroke(mouth,ink,.029,[[-.168,0,-.049],[0,-.049,.019],[.168,0,-.049]]);
  bake(mouth);
  return {eyes,brows,mouth}
}

function shark(g:T.Group){
  const blue=0x3d6b99;
  mesh(g,surface(26,25,(u,t)=>{
    const a=u*tau,b=t*Math.PI,r=sin(b)**.55*(1.31-t);
    return [r*cos(a),1.09+.89*r*sin(a),2.04-4.7*t]
  },true),blue);
  oval(g,0xeaf5ec,0,.794,.429,.802,.62,1.639);
  oval(g,blue,0,1.293,1.091,.87,.496,1.052);
  for(const s of [-1,1])stroke(g,0xfa8e88,.042,[[.79,1.151+s*.203,-.71],[.847,1.171,-.41],[.898,1.114-s*.211,-.12]]);
  oval(g,0x581d3a,0,.883,1.965,.59,.28,.176);
  for(let i=-4;i<=4;i++){
    const x=i*.112;
    cyl(g,0xfff5d1,x,1.065-x*x*.5,2.119-x*x*.308,.073,.002,.207,6);
    cyl(g,0xfff5d1,x,.723+x*x*.5,2.093-x*x*.27,.001,.071,.15,6)
  }
  for(const s of [-1,1]){
    quill(g,blue,[[s*.61,.853,.54],[s*1.36,.72,.294],[s*1.99,.446,-.443]],.402,.32);
    quill(g,blue,[[0,1,-2.15],[0,1+s*.54,-2.68],[0,1+s*1.3,-3]],.32,.42);
    for(let i=0;i<3;i++)stroke(g,slate,.026,[[s*.811,1.32,.746-i*.15],[s*.933,1.14,.692-i*.15],[s*.831,.872,.678-i*.15]])
  }
  quill(g,blue,[[0,1.62,.24],[0,2.22,-.051],[0,2.79,-.51]],.425,.47)
}

export function puppet(e:Creature){
  const g=group(),body=group(g),shell=group(body),hat=group(body),feet:T.Group[]=[],arms:T.Group[]=[];
  const k=e.kind,boss=e.boss,sea=e.s.id>=7;
  let deep=.857,w=1,y=1.12,legs=!sea&&k!=='lolli';
  switch(k){
    case 'strawberry':case 'zoomer':{
      const pigment=k==='zoomer'?0xfb5632:e.s.id===1?[0xff5633,0xf23d65,0xe77f23][e.id]:red;
      const profile=(v:number)=>Math.sin(v*Math.PI)**.52*(.61+.62*v);
      const fruit=mesh(shell,surface(32,23,(u,t)=>{
        const r=profile(t);return [sin(u*tau)*r,.13+t*1.93,cos(u*tau)*r]
      },true),pigment);
      fruit.scale.z=.965;
      for(let i=0;i<86;i++){
        const a=i*2.4,f=.112+.786*(i+.6)/86,r=profile(f);
        if(cos(a)>.63&&f>.28&&f<.783)continue;
        const seed=oval(shell,0xffd374,sin(a)*r,.13+f*1.93,.967*cos(a)*r,.032,.063,.032,true);
        seed.rotation.z=-.11
      }
      leaves(shell,2.034,1.01);deep=.882;
      if(k==='zoomer'){
        for(let i=-1;i<=1;i++)quill(shell,0xffae18,[[i*.39,1.58,-.342],[i*.43,1.973,-.62],[i*.46,2.48,-1.12]],.264)
      }
      break
    }
    case 'pod':
      oval(shell,0x80bc30,0,1,0,.858,.896,.803);
      for(const s of [-1,1])oval(shell,green,s*.704,1,-.087,.365,1.14,.58).rotation.z=-s*.35;
      leaves(shell,.472,1.17);deep=.781;legs=false;break;
    case 'cherry':
      if(boss){
        ermine(shell);const twin=group(shell,-1.112,.116,-.511);twin.rotation.y=-.386;twin.scale.setScalar(.768);royalTwin(twin)
      }
      oval(shell,0xcd1b48,0,1,0,1,.91,.948);deep=.918;
      oval(shell,0xff9191,-.552,1.598,.454,.115,.168,.082).rotation.z=-.62;
      quill(shell,green,[[0,1.79,0],[.055,2.21,0],[.49,2.61,-.1]],.106);
      blade(shell,0x87c22e,.84,.46,.16).position.set(.271,2.42,0);
      if(!boss){oval(shell,glow,.49,2.59,-.1,.12);gem(shell,lit(0xff8b22),.49,2.71,-.1,.176,.32,.185)}
      break;
    case 'banana':{
      const peel=group(shell);
      if(boss){tractor(shell);legs=false;peel.position.y=.47;y+=.47;hat.position.y=.47}
      const banana=shape(peel,0xffcc39,[[.136,0],[.187,.456,.382,0,.051],[.375,.68,.51,0,.131],[.91,.82,.621],
        [1.38,.739,.586,0,-.11],[1.85,.532,.477,0,-.163],[2.17,.303,.295,0,-.087],[2.45,.154,.165,0,.117],[2.57,.034,.061,0,.246]],16,.044);
      banana.scale.x=1.06;deep=.603;w=.859;
      branch(peel,oak,[.148,2.381,0],[.336,2.602,0],.146,.12);
      for(const s of [-1,1])quill(hat,gold,[[s*.349,.35,.012],[s*.819,1.12,.039],[s*1.25,1.51,.018],[s*1.344,.91,.023]],.37,.63);
      if(boss){
        for(let i=-1;i<=1;i++)oval(peel,cream,i*.25,2.338+(.1-.1*Math.abs(i)),.099,.355,.348,.29);
        cyl(peel,0xfff9df,0,2.119,.083,.571,.53,.384)
      }
      break
    }
    case 'grape':
      if(boss){grapeDragon(shell);y=2.157;deep=1.316;legs=false;break}
      for(let i=0;i<27;i++){
        const a=i*2.4,h=.44+i*.061,r=Math.min(.744,h*.53);
        oval(shell,i%2?0x7738bb:0x9657df,r*sin(a),h,r*cos(a),.412,.426,.416,true)
      }
      oval(shell,0x8644ce,0,1.239,.598,.754,.666,.461);leaves(shell,2.293,1.09);
      deep=1.051;y=1.273;break;
    case 'floof':knight(shell,hat);y=1.717;deep=.931;legs=false;break;
    case 'floss':
      for(let i=0;i<21;i++){
        const a=i*2.4;oval(shell,i%2?0xff9fc9:0xffbfde,.74*sin(a),1.051+.47*sin(i*3.73),.526*cos(a),.441,.483,.414,true)
      }
      oval(shell,0xffb8d6,0,1.04,.359,.87,.828,.63);deep=.974;
      legs=false;break;
    case 'lolli':{
      branch(shell,cream,[0,.041,0],[0,1.141,0],.122);
      oval(shell,0xff597c,0,1.473,0,.93,.947,.38);y=1.408;deep=.398;
      const pts:XYZ[]=[];
      for(let i=0;i<60;i++){const a=i*.312,r=i*.014;
        pts.push([sin(a)*r,1.473+r*cos(a),.393-.223*r*r])}
      stroke(shell,cream,.08,pts,64);deep=.463;break
    }
    case 'mallo':box(shell,0xffe9db,0,1.081,0,1.76,1.72,1.361,.42);deep=.689;break;
    case 'sponge':spongeKing(shell,hat);hat.position.y=2.071;y=1.157;deep=.828;break;
    case 'shark':shark(shell);y=1.463;deep=1.941;w=1.46;break;
    case 'jelly':
      oval(shell,0xaf7ef2,0,1.36,0,1,.718,.944);
      for(let i=-3;i<=3;i++)stroke(shell,aqua,.051,[[i*.21,1,0],[i*.231,.613,.132],[i*.26,.041,.022],[i*.239,-.28,.223]]);
      deep=.906;y=1.337;break;
    case 'crab':case 'shrimp':
      oval(shell,0xf35c56,0,.832,0,.928,.678,.681);deep=.614;y=1.041;
      for(const s of [-1,1]){
        for(let j=0;j<3;j++)stroke(shell,0xe74739,.078,[[s*.5,.714,j*.273-.41],[s*1.19,.633,j*.273-.41],[s*1.356,.084,j*.46-.6]]);
        for(const a of [-1,1])oval(shell,red,s*(1.08+a*.154),1.09,.379,.154,.341,.138).rotation.z=-a*s*.32;
        if(k==='shrimp')stroke(shell,cream,.024,[[s*.244,1.4,0],[s*.62,2,.113],[s*.879,2.218,.279]])
      }
      break;
    case 'puffer':case 'urchin':case 'angler':{
      const c=k==='puffer'?0xf7ac2c:k==='urchin'?0x6e369e:0x26446d;
      oval(shell,c,0,1,0,.944,.888,.93);deep=.926;
      if(k==='angler'){
        stroke(shell,0x32afbb,.069,[[0,1.727,0],[0,2.47,.21],[0,2.48,1],[0,2.14,1.15]]);
        oval(shell,aqua,0,2.03,1.164,.215)
      }else for(let i=0;i<32;i++){
        const a=i*2.4,f=i/16-1,r=Math.sqrt(1-f*f);
        if(cos(a)*r>.57)continue;
        branch(shell,k==='urchin'?0xc883ff:cream,[.74*r*sin(a),1+.74*f,.74*r*cos(a)],[1.22*r*sin(a),1+1.22*f,1.22*r*cos(a)],.128,.001,6)
      }
      break
    }
  }
  if(boss&&k==='cherry'){
    crown(hat);hat.position.y=1.861
  }
  const expression=face(body,w,y,deep);
  if(k==='shark'||k==='grape'&&boss)expression.mouth.visible=false;
  if(k==='shark')expression.eyes.scale.set(.93,.72,1);
  if(k==='crab'||k==='shrimp')expression.mouth.position.z+=.085;

  if(k==='mallo'){
    oval(shell,0xc88541,0,1.925,0,.659,.052,.49);
    for(let i=0;i<15;i++)oval(shell,0xefb55b,.482*sin(i*2.4),1.968,.311*cos(i*2.4),.065,.019,.061,true)
  }
  const call=group(body,0,y-.297,deep+.033);
  oval(call,ink,0,0,0,.212,.139,.052);
  oval(call,0xf46574,0,-.063,.048,.137,.059,.022,true);
  bake(call);call.visible=false;
  if(k==='angler'||k==='puffer'){
    for(const s of [-1,1]){
      const fin=blade(shell,k==='angler'?0x207a93:0xffc146,.694,.58,.318);
      fin.position.set(s*.76,1,0);fin.rotation.y=s*1.807
    }
  }
  for(const s of [-1,1]){
    if(legs){
      const foot=group(body,s*.406,.238,.053);
      oval(foot,0x643046,0,0,0,.294,.238,.373,true);
      oval(foot,0x9e4c3e,0,.081,.069,.255,.154,.316,true);
      feet.push(bake(foot))
    }
    if(e.s.id===1||k==='zoomer'){
      const shoe=feet.at(-1)!;
      oval(shoe,cream,0,-.091,.11,.31,.09,.374,true);
      oval(shoe,red,0,.033,.146,.321,.18,.371,true);
      for(let n=0;n<3;n++)branch(shoe,cream,[-.133,.19,.18-n*.069],[.133,.19,.18-n*.069],.017, .017,5);
      bake(shoe)
    }
    if(boss&&['banana','cherry','strawberry'].includes(k)){
      const arm=group(body,s*.676,k==='banana'?1.39:1.087,0);
      branch(arm,oak,[0,0,0],[s*.408,-.181,.277],.146);
      oval(arm,cream,s*.468,-.178,.336,.246,.263,.255,true);
      oval(arm,cream,s*.384,-.031,.453,.141,.134,.132,true);
      arms.push(bake(arm))
    }
  }
  bake(shell);bake(hat);
  g.scale.setScalar(e.radius);
  return {g,animate:(t:number)=>{
    const warn=e.phase==='warn',rest=e.phase==='rest',peace=e.phase==='peace',sleep=e.phase==='sleep';
    g.position.copy(e.pos);g.rotation.y=e.yaw;
    const squash=warn?.83:rest?.91:1+.031*sin(4*t+e.id);
    const k1=e.kind==='puffer'&&warn?1.29:1;
    body.scale.set(k1/Math.sqrt(squash),squash*k1,k1);
    body.rotation.z=(e.hit>0?.21*sin(t*33):0)+(rest?.083*sin(t*6):.03*sin(t*2.82));
    body.rotation.x=e.kind==='shark'?0:warn?-.141:0;
    const mellow=k==='floss'||k==='jelly'||k==='mallo';
    const shout=warn&&expression.mouth.visible;
    call.visible=shout;
    expression.mouth.scale.setScalar(shout?.01:1);
    arms.forEach((arm,i)=>{arm.rotation.x=warn?-1.4:peace?-.87+.34*sin(t*4):-.24+.17*cos(t*4+i*3.14)});
    expression.eyes.scale.y=sleep?.09:(k==='shark'?.66:1)*clamp(Math.abs((t+e.id)%4-1.9)*15,.085,1);
    expression.brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(warn?.53:peace||mellow?-.24:.26));
    expression.mouth.rotation.z=peace||mellow?0:Math.PI;
    feet.forEach((f,i)=>f.position.y=.234+(e.phase==='track'?.18*Math.max(0,sin(t*8+i*3.14)):0));
    if(e.exposed>0&&e.boss&&k!=='sponge'){hat.position.y=k==='floof'?.518:2.68;hat.rotation.z=k==='floof'?0:.36}
    else{hat.position.y=k==='cherry'?1.861:k==='sponge'?2.071:k==='banana'&&boss?.47:0;hat.rotation.z=0}
  }}
}
