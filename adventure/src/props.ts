import * as T from 'three';
import {bake,group,box,hoop,cyl,quill,gem,oval,stroke,branch,shape,lit,blade,type Parent,type XYZ} from './forms';
import {tau,sin,cos,random} from './land';

export const stone=0xb9ab92,slate=0x455263,oak=0x734635,gold=0xf3b747,jade=0x277579,cream=0xffe7ab;
export const glow=lit(0xffef98),aqua=lit(0x76ffdf);
export function note(p:Parent,x:number,y:number,z:number,k:number,color:T.Material|number=gold){
  const n=group(p,x,y,z);n.scale.setScalar(k);
  oval(n,color,-.066,-.12,0,.14,.09,.05).rotation.z=.41;
  branch(n,color,[.039,-.11,0],[.039,.28,0],.027);
  quill(n,color,[[.046,.26,0],[.18,.199,0],[.216,.094,0]],.048,.9);
  return n
}
export function chest(open=false){
  const p=group();
  box(p,oak,0,.36,0,1.22,.68,.76,.081);
  for(let j=0;j<3;j++)box(p,0xb96831,0,.17+.165*j,.383,1.15,.146,.022);
  for(const s of [-1,1]){
    box(p,gold,.46*s,.35,0,.102,.7,.81,.027);
    for(let i=0;i<3;i++)oval(p,cream,s*.46,.149+i*.22,.416,.028,.028,.021,true)
  }
  box(p,gold,0,.09,0,1.25,.103,.8,.023);
  box(p,slate,0,.704,0,1.17,.044,.71);
  const lid=group(p,0,.705,-.37);
  box(lid,0x964623,0,.102,.37,1.22,.32,.76,.13);
  for(const s of [-1,1])box(lid,gold,s*.46,.113,.37,.116,.342,.8,.052);
  box(lid,gold,0,.006,.37,1.26,.08,.8);
  if(open)lid.rotation.x=-1.82;
  box(p,gold,0,.55,.437,.25,.231,.069,.043);
  gem(p,aqua,0,.55,.491,.083,.1,.039);
  return bake(p)
}
export function lantern(){
  const p=group();
  cyl(p,slate,0,.2,0,.24,.41,.58,8);
  cyl(p,oak,0,1.14,0,.109,.142,1.88,8);
  for(const y of [.51,.67,1.86,2.05])cyl(p,gold,0,y,0,.178,.178,.07,8);
  cyl(p,slate,0,2.12,0,.389,.155,.16,8);
  cyl(p,glow,0,2.46,0,.254,.29,.59,8);
  for(let i=0;i<4;i++)branch(p,oak,[sin(i*1.57)*.29,2.11,cos(i*1.57)*.29],[sin(i*1.57)*.25,2.76,cos(i*1.57)*.25],.038);
  cyl(p,jade,0,2.86,0,.067,.48,.359,8);
  gem(p,gold,0,3.06,0,.093,.213,.093);
  return bake(p)
}
export function tabletStone(){
  const g=group();
  for(let j=0;j<3;j++)cyl(g,j===1?gold:slate,0,j*.17,0,1.1-j*.13,1.25-j*.13,.19,10);
  box(g,0x616f7c,0,1.35,0,1.43,2.2,.51,.21);
  box(g,0x263c4f,0,1.42,.224,1.13,1.77,.119,.055);
  for(const s of [-1,1]){
    branch(g,gold,[s*.51,.68,.295],[s*.51,2.19,.295],.021);
    gem(g,aqua,s*.496,1.68,.31,.054,.089,.034);
    quill(g,jade,[[s*.55,.36,0],[s*.847,.73,.038],[s*.855,1.294,0]],.196)
  }
  hoop(g,gold,0,1.68,.321,.406,.026);
  note(g,0,1.65,.34,1.14,aqua);
  for(let i=0;i<5;i++){
    gem(g,aqua,(i-2)*.141,.904+.105*sin(i*1.67),.31,.037,.079,.023)
  }
  cyl(g,jade,0,2.39,0,.36,.861,.232,6).scale.z=.63;
  gem(g,glow,0,2.67,0,.154,.333,.154);
  return bake(g)
}
export function arch(color:number){
  const g=group();
  for(const s of [-1,1]){
    const p=group(g,s*2.73,0,0);
    box(p,slate,0,.12,0,1.49,1.1,1.49,.114);
    box(p,gold,0,.62,0,1.31,.178,1.31);
    box(p,stone,0,2.85,0,1.07,4.4,1.07,.095);
    for(const z of [-.533,.533]){
      box(p,jade,0,2.95,z,.51,3.96,.07);
      for(let j=0;j<4;j++)gem(p,j===1?glow:gold,0,1.44+j*.84,z*1.1,.151,.313,.099)
    }
    for(const y of [.97,4.8,5.17])box(p,slate,0,y,0,1.3,.199,1.3,.034);
    cyl(p,color,0,5.54,0,.051,1.1,.84,4).rotation.y=.784;
    gem(p,gold,0,6.18,0,.173,.44,.173)
  }
  for(let i=-5;i<=5;i++){
    const a=i*.25;
    box(g,i===0?gold:stone,sin(a)*2.66,3.42+cos(a)*2.66,0,.659,.73,.864,.05).rotation.z=-a
  }
  hoop(g,gold,0,5.82,.56,.684,.081);
  gem(g,aqua,0,5.82,.61,.385,.704,.19);
  return bake(g)
}
export function shrineBell(i:number,color:number){
  const p=group();
  cyl(p,slate,0,.15,0,.51,.71,.42,8);
  cyl(p,stone,0,.73,0,.262,.418,.93,8);
  cyl(p,gold,0,1.22,0,.477,.319,.161);
  shape(p,color,[[1.32,.461],[1.44,.456],[1.51,.362],[1.93,.274],[2.04,.172],[2.09,0]]);
  cyl(p,gold,0,1.436,0,.454,.489,.066);
  hoop(p,gold,0,2.14,0,.139,.042);
  for(let j=0;j<=i;j++)gem(p,glow,(j-i*.5)*.16,.793,.364,.053,.149,.032);
  return bake(p)
}
export function starSeed(){
  const g=group();
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    gem(g,glow,.14*sin(a),.14*cos(a),0,.118,.25,.097).rotation.z=-a
  }
  oval(g,gold,0,0,0,.164,.164,.106,true);
  return bake(g)
}
export function brambleTree(){
  const g=group(),rand=random(992);
  const wood=0x865238;
  shape(g,wood,[[-1,2.66,2.2],[.22,1.87,1.74],[1.1,1.51,1.34],[2.9,1.38,1.19],[4,1.59,1.31],[5.4,1.17,1.05],[6.5,.74]],30,.08);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    quill(g,wood,[[1.07*sin(a),2,cos(a)],[1.55*sin(a),.46,1.33*cos(a)],[3.4*sin(a),-.4,3.4*cos(a)]],.51);
    if(i>1&&i<11){
      const h=4.85+rand()*2.3;
      quill(g,wood,[[.8*sin(a),3,.75*cos(a)],[2.47*sin(a),h-.83,2.47*cos(a)],[3.84*sin(a),h+.9,3.84*cos(a)]],.747,.84,9,.68)
    }
  }
  for(let i=0;i<49;i++){
    const a=i*2.4,r=rand()**.54*4.35,h=8.39-r*.59+rand()*1.1;
    oval(g,[0x417037,0x6ea43a,0x97c547,0x477d3e][i%4],r*sin(a),h,r*cos(a),2.06,1.35,1.86,true);
    if(i<26){
      const x=5.28*sin(a),y=5.7+rand()*1.48,z=5.28*cos(a);
      oval(g,0xdf3751,x,y,z,.27,.34,.27,true);oval(g,0xffcc85,x-.08,y+.12,z+.197,.067,.076,.048,true);
      const l=blade(g,0x6b9e2c,.52,.379,.21);l.position.set(x,y+.27,z);l.rotation.y=a
    }
  }
  for(const s of [-1,1]){
    stroke(g,0x391e20,.048,[[s*.281,2.883,1.23],[s*.57,2.711,1.195],[s*.81,2.87,1.044]]);
    quill(g,0xf5deb1,[[s*.148,3.177,1.25],[s*.516,3.36,1.147],[s*1.054,3.52,.996]],.137);
    oval(g,0xc7714c,s*.824,2.544,1.079,.24,.125,.083);
    for(let j=0;j<4;j++)quill(g,j%2?0xc89461:0xe3b984,[[s*(.144+j*.22),2.06,1.32-j*.052],[s*(.226+j*.18),1.46,1.594-j*.081],[s*(.166+j*.211),.41+j*.25,1.68-j*.103]],.155);
    stroke(g,0x764430,.045,[[s*.981,3.57,.95],[s*1.07,2.12,1.011],[s*1.21,1.6,1.184]])
  }
  oval(g,0xaf704b,0,2.56,1.346,.21,.185,.227);
  stroke(g,0x341f26,.048,[[-.441,2.32,1.272],[0,2.174,1.382],[.441,2.32,1.272]]);
  hoop(g,gold,0,3.98,1.36,.342,.043);
  gem(g,aqua,0,3.98,1.366,.165,.37,.094);
  return bake(g)
}
export function windmill(){
  const g=group(),rotor=group();
  cyl(g,0xfbe0b7,0,4,0,1.85,3.21,9.6,16);
  for(const [y,r] of [[.54,3.2],[5.99,2.51],[8.71,2.21]])cyl(g,oak,0,y,0,r,r+.06,.32);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    branch(g,oak,[sin(a)*3.15,0,cos(a)*3.15],[sin(a)*1.869,8.74,cos(a)*1.869],.098);
    const window=group(g,sin(a+.393)*2.462,4.04,cos(a+.393)*2.462);
    window.rotation.y=a+.393;window.rotation.x=-.143;
    box(window,oak,0,0,0,.949,1.57,.221);
    box(window,glow,0,0,.127,.751,1.331,.064);
    for(const j of [-1,1])box(window,oak,0,j*.244,.18,.771,.076,.07)
  }
  shape(g,0xbf3746,[[8.74,2.689],[9.07,2.702],[9.312,2.236],[10.701,1.442],[11.15,.942],[12.367,.078]]);
  cyl(g,gold,0,9,0,2.76,2.76,.14);
  gem(g,gold,0,12.42,0,.206,.62,.206);
  box(g,oak,0,1.289,3.03,1.482,2.71,.38,.19);
  hoop(g,gold,0,1.737,3.252,.376,.061);
  rotor.position.set(0,7.323,2.83);
  for(let i=0;i<4;i++){
    const fin=group(rotor);fin.rotation.z=i*tau/4;
    box(fin,oak,0,3.124,0,.178,6.423,.187);
    for(let j=0;j<7;j++){
      const width=.58+j*.133;
      box(fin,j===5?0xd4384b:cream,width*.5,1.35+.69*j,.013,width,.661,.09);
      box(fin,oak,width*.5,1.014+.69*j,0,width+.24,.057,.124)
    }
  }
  cyl(rotor,gold,0,0,.095,.572,.71,.496).rotation.x=Math.PI/2;
  bake(rotor);bake(g);g.add(rotor);return {g,rotor}
}
export function house(){
  const g=group();
  cyl(g,cream,0,1.45,0,2.54,2.61,3.88,12);
  shape(g,0xb43243,[[3.36,3.38],[3.71,3.44],[4.5,2.95],[5.3,2.11],[5.82,.84],[5.91,0]],20,.027);
  for(let i=0;i<8;i++){
    const a=i*tau/8,l=blade(g,0x518134,1.99,1.113,.55);
    l.position.y=5.92;l.rotation.y=a;
    branch(g,oak,[sin(a)*2.57,0,cos(a)*2.57],[sin(a)*2.57,3.48,cos(a)*2.57],.128);
    const w=group(g,sin(a+.393)*2.55,1.84,cos(a+.393)*2.55);w.rotation.y=a+.393;
    if(i===0)box(w,oak,0,-.58,0,1.39,2.644,.37,.14);
    else oval(w,glow,0,0,0,.479,.479,.127,true);
    hoop(w,oak,0,0,.119,.498,.104,14)
  }
  branch(g,oak,[0,5.81,0],[.45,6.81,0],.193,.13);
  return bake(g)
}
export function gearWheel(){
  const g=group();
  hoop(g,oak,0,0,0,1.6,.316);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    box(g,gold,1.927*sin(a),1.927*cos(a),0,.45,.667,.387).rotation.z=-a;
    if(i%2===0)branch(g,gold,[0,0,0],[1.46*sin(a),1.46*cos(a),0],.133)
  }
  cyl(g,slate,0,0,0,.41,.41,.72).rotation.x=1.571;
  return bake(g)
}
export function hangingRock(parent:Parent,point:XYZ,r:number){
  const g=group(parent,...point);
  shape(g,0x625975,[[-r*1.71,.009],[-r*.82,r*.59],[-r*.44,r*.86],[-r*.092,r],[0,r*.987]],14,.087);
  cyl(g,0x8dc357,0,0,0,r*.99,r*1.02,r*.14,12);
  for(let j=0;j<5;j++){
    const a=j*tau/5;
    quill(g,0x4a873c,[[r*.71*sin(a),.05*r,r*.71*cos(a)],[r*sin(a),-.11*r,r*cos(a)],[r*.95*sin(a),-.73*r,r*.91*cos(a)]],r*.11)
  }
  return g
}
