import type {Group} from 'three';
import {group,oval,cyl,box,stroke,quill,gem,hoop,branch,shape,blade,mesh,surface} from './forms';
import {slate,cream,gold,oak,glow,aqua} from './props';
import {sin,cos} from './land';

export function tractor(g:Group){
  box(g,0xa96122,0,.476,0,1.937,.4,1.817,.122);
  box(g,0xfdaa26,0,.609,0,1.832,.342,1.95,.105);
  box(g,0x422943,0,.596,.984,.957,.245,.084,.037);
  for(let i=-3;i<=3;i++)box(g,0x7a6b65,i*.122,.588,1.03,.036,.21,.021);
  for(const s of [-1,1]){
    const side=group(g,s*.858,.306,0);
    box(side,0x392733,0,0,0,.498,.567,2.27,.212);
    for(let i=0;i<5;i++){
      const z=(i-2)*.412;
      cyl(side,slate,s*.238,0,z,.187,.187,.118,10).rotation.z=1.571;
      cyl(side,gold,s*.314,0,z,.097,.097,.058,8).rotation.z=1.571;
      box(side,0x67515a,0,.27,z,.516,.071,.177,.018)
    }
    for(let i=-1;i<=1;i++)box(side,0x5e4b59,0,i*.127,1.125,.461,.06,.069);
    oval(g,glow,s*.624,.634,.955,.113,.101,.095,true);
    cyl(g,slate,s*.741,1.219,-.69,.117,.133,1.51,10);
    cyl(g,0x382938,s*.741,2,-.69,.146,.153,.109,10);
    cyl(g,0xf7a934,s*.741,1.753,-.69,.136,.136,.213,10)
  }
  branch(g,oak,[.998,1.036,.24],[1.402,2.165,.14],.062);
  oval(g,slate,1.476,2.319,.13,.221,.312,.131).rotation.z=-.37;
  oval(g,0x253343,1.476,2.319,.19,.192,.254,.092).rotation.z=-.37
}

export function grapeDragon(g:Group){
  const grape=0x7637a8,green=0x578335,leaf=0x7aa439;
  oval(g,green,0,1.091,-.121,.848,.974,1.114);
  quill(g,green,[[0,.847,-.69],[.652,.66,-1.737],[1.48,.51,-1.89],[1.955,.964,-1.45],[2.04,1.37,-1.36]],.553,1,16,1.56);
  for(let i=0;i<6;i++)gem(g,0xe8c57b,.677+i*.24,1.072-.057*sin(i*.95),-1.768-.159*sin(i*.589),.144,.34-i*.04,.166).rotation.z=-.32;
  for(let i=0;i<5;i++)oval(g,i%2?0xffd689:0xf1c887,0,.365+i*.208,.627+.2*sin(i*.68),.42+.154*sin(i*.71),.202,.213,true);
  for(let i=0;i<32;i++){
    const a=i*2.4,b=i/32*Math.PI,r=sin(b)*1.086;
    oval(g,[0x61329b,0x8448b3,0x934dbc][i%3],r*sin(a),1.388+cos(b)*.921,r*.77*cos(a)-.661,.38,.409,.389,true)
  }
  for(const s of [-1,1]){
    oval(g,green,s*.739,.531,-.12,.423,.557,.567);
    oval(g,leaf,s*.799,.233,.136,.427,.251,.623);
    for(let i=-1;i<=1;i++)quill(g,cream,[[s*.824+.201*i,.231,.422],[s*.824+.223*i,.174,.633],[s*.824+.223*i,.117,.834]],.136,.91,5);
    quill(g,leaf,[[s*.59,1.288,.12],[s*.938,1.138,.506],[s*.862,1.38,.922]],.22,1);
    for(let j=-1;j<=1;j++)quill(g,cream,[[s*.852+.059*j,1.134,.682],[s*.862+.088*j,1.266,.816],[s*.851+.104*j,1.377,.943]],.064,1,5);
    stroke(g,leaf,.042,[[s*.829,1.056,-1.192],[s*1.295,1.6,-.826],[s*1.132,1.82,-.258],[s*.84,2.117,-.16],[s*.46,2.474,-.956]],14);
    for(let j=0;j<3;j++){
      const l=blade(g,j===1?green:leaf,.584,.377,.173);
      l.position.set(s*(.891+.122*j),2.016-j*.145,-.266);l.rotation.y=s*(.491+j*.595)
    }
  }
  oval(g,grape,0,1.937,.633,.831,.75,.759);
  oval(g,0x5b2882,0,1.394,1.206,.682,.276,.551);
  oval(g,0x49214c,0,1.503,1.29,.672,.151,.574);
  oval(g,0x914db0,0,1.796,1.313,.706,.292,.612);
  for(const s of [-1,1]){
    oval(g,0x522656,s*.234,1.916,1.844,.069,.054,.044,true);
    for(let i=0;i<3;i++)cyl(g,cream,s*(.458+i*.073),1.509,1.736-i*.123,.072,.003,.174,6);
    for(let i=0;i<4;i++)oval(g,0xb175c1,s*(.577+i*.061),2.228-i*.131,1.05-i*.072,.078,.054,.068,true)
  }
  for(let i=-4;i<=4;i++){
    const l=blade(g,i%2?green:leaf,.941,.481,.124);
    l.position.set(i*.123,2.546-.016*i*i,.633);l.rotation.order='YXZ';l.rotation.y=i*.481+Math.PI;l.rotation.x=-.71+.023*i*i
  }
}
export function spongeKing(g:Group,hat:Group){
  const ochre=0xdd9436,coral=0xff775d;
  shape(g,0xffb847,[[.156,.345],[.245,.79,.712],[.678,1.035,.874],[1.168,.949,.813],[1.88,.839,.732],[2.166,.934,.779],[2.224,.861,.703],[2.129,.719,.555],[1.921,.593,.461]],32,.045);
  oval(g,0x88411e,0,2.029,0,.765,.138,.616);
  for(let i=0;i<33;i++){
    const a=i*2.39996,y=.46+(i%10)*.158,r=.987-.083*y;
    if(y<1.47&&cos(a)>.54)continue;
    const pore=group(g,sin(a)*r,y,cos(a)*r*.862);
    pore.rotation.y=a;pore.scale.setScalar(.065+.068*(.5+.5*sin(i*2)));
    oval(pore,0x9f5429,0,0,.018,1,.913,.552,true);
    hoop(pore,0xf8ca68,0,0,.258,.947,.116,10)
  }
  for(let i=-4;i<=4;i++)quill(g,i%2?0x107167:0x299272,
    [[i*.122,.622,.866],[i*.147,.371,.957],[i*.116,.082+.058*sin(i),1.091]],.128,.592,6);
  for(const s of [-1,1]){
    oval(g,ochre,s*.522,.164,.066,.374,.26,.437,true);
    quill(g,ochre,[[s*.652,1.297,.011],[s*1.074,1.033,.129],[s*1.281,1.178,.355]],.235,.934,9,.43);
    oval(g,0xffb043,s*1.251,1.156,.319,.221,.249,.231,true);
    for(let i=0;i<3;i++){
      const b=group(hat,s*(.245+i*.193),0,.11-i*.05);
      b.rotation.z=-s*(.17+i*.23);
      const h=.581+.244*sin(i*1.85);
      stroke(b,coral,.061,[[0,0,0],[.046,.253,0],[0,h,0]]);
      for(const side of [-1,1])quill(b,coral,[[0,h*.54,0],[side*.151,h*.681,.01],[side*.191,h*.944,0]],.057,.88,5,.38);
      oval(b,0xffddb4,0,h,0,.076,.076,.076,true)
    }
  }
  for(let i=-4;i<=4;i++)oval(hat,0xffc577,.104*i,.081,.627,.112,.371,.103,true).rotation.z=-i*.257;
  oval(hat,glow,0,.129,.724,.233);
  branch(g,gold,[1.29,.01,.291],[1.29,2.76,.291],.054);
  for(let j=-1;j<=1;j++)gem(g,j?aqua:gold,1.29+j*.262,2.62,.291,.08,.347,.08);
  box(g,gold,1.29,2.36,.291,.668,.105,.07)
}

export function knight(g:Group,visor:Group){
  const light=0xffafcf,medium=0xd975ae,purple=0x793e7e;
  shape(g,medium,[[.233,.43],[.39,.689],[.808,.689],[1.148,.856],[1.39,.591],[1.4,0]],20,.024);
  cyl(g,gold,0,.608,0,.736,.739,.196);
  gem(g,cream,0,.62,.799,.15,.17,.065);
  oval(g,light,0,1.686,0,.795,.706,.749);
  oval(g,purple,0,1.654,.259,.741,.566,.637);
  oval(g,0xffbbd3,0,1.631,.438,.684,.474,.509);
  for(let i=0;i<12;i++)oval(g,i%2?light:0xff91b7,0,2.292+.62*sin(i*.39),-.6+.626*cos(i*.39),.203-i*.004,.252-i*.01,.278-i*.011,true);
  for(const s of [-1,1]){
    oval(g,gold,s*.731,1.672,.166,.114,.117,.143);
    for(let i=0;i<3;i++)oval(g,i%2?medium:light,s*(.803+i*.08),1.193-i*.137,0,.374,.28,.465,true);
    branch(g,purple,[s*.944,1.012,.133],[s*1.083,.879,.553],.167);
    oval(g,medium,s*1.1,.877,.606,.214,.209,.243,true);
    oval(g,light,s*.391,.227,.174,.312,.241,.489,true)
  }
  box(visor,purple,0,1.794,.948,1.432,.466,.141,.116);
  for(let j=-4;j<=4;j++)box(visor,light,j*.156,1.796,1.028,.065,.381,.071,.021);
  for(const y of [1.568,2.01])box(visor,gold,0,y,1.038,1.44,.059,.079,.02);
  const lance=group(g,1.132,.878,.627);lance.rotation.z=-.28;lance.rotation.x=.465;
  cyl(lance,cream,0,.553,0,.121,.064,2.591);
  for(let i=0;i<11;i++)cyl(lance,0xfa487c,0,.182+i*.146,0,.128,.124,.071).rotation.z=-.268;
  cyl(lance,gold,0,.141,0,.181,.345,.162);
  gem(lance,0xff4978,0,1.92,0,.132,.277,.132)
}
export function ermine(g:Group){
  mesh(g,surface(22,11,(u,t)=>{
    const a=(u-.5)*4.42,r=.921+.441*t+.052*sin(u*42);
    return [sin(a)*r,1.077-1.024*t+.101*cos(a*3),-cos(a)*r]
  }),0x98184d);
  for(let i=0;i<22;i++){
    const a=(i-10.5)*.209;
    oval(g,cream,.915*sin(a),1.128+.076*cos(a*3),-.915*cos(a),.19,.173,.163,true);
    oval(g,i%3?cream:slate,1.351*sin(a),.074+.101*cos(a*3),-1.351*cos(a),.179,.116,.155,true)
  }
}
export function royalTwin(g:Group){
  oval(g,0xd92a4e,0,1,0,.794,.804,.812);
  quill(g,0x4f8431,[[0,1.73,0],[.194,2.27,.021],[.844,2.416,.049]],.082);
  ermine(g);
  for(const s of [-1,1]){
    oval(g,cream,s*.814,.827,.247,.208);
    oval(g,0x682343,s*.316,.203,.149,.311,.216,.336);
    oval(g,0x351a29,s*.24,1,.778,.076,.138,.058);
    oval(g,glow,s*.24-.023,1.055,.834,.027);
    branch(g,0x51122b,[s*.106,1.166,.816],[s*.404,1.29,.718],.037)
  }
  stroke(g,0x4f1328,.027,[[-.151,.733,.753],[0,.821,.81],[.151,.733,.753]])
}
