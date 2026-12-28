import * as T from 'three'
import {V,TAU,clamp,smooth,rng} from '../../math'
import {Draft} from '../../art/mesh'
import {loft,oval} from '../../art/loft'
import {sweep,ring} from '../../art/sweep'
import {blade,flower} from '../../art/petals'
import {celPaint} from '../../cast/paint'
import type {Fields} from '../../render/field'

// Paint on the curved surface in calyx coordinates. The arc of the
// eyelid, cheek, mouth and brow changes independently of the silhouette.
// The seeds live outside the face and turn in their own little dimples.
const paint=`
   rim=.231;spice=.601;wrap=.148;
   float a=atan(A.y,A.z),h=A.x;
   float row=floor(h*8.);
   float count=11.+floor(5.3*sin(3.1415926*sat((row+.5)*.125)));
   vec2 cell=vec2(a*count/6.283185+.5*row,h*8.);
   vec2 v=fract(cell)-.5;
   float lean=.165*sin(floor(cell.x)*13.142+row*2.631);
   v.x+=lean*v.y;
   v.x*=1.12+v.y*.69;
   v.y*=.656;
   float d=length(v);
   float w=max(.004,min(.063,.647*fwidth(d)));
   float flesh=1.-smoothstep(.9,1.267,abs(a));
   float clear=flesh*smoothstep(.222,.417,h)*(1.-smoothstep(.711,.851,h));
   float skin=(1.-clear)*smoothstep(.029,.157,h)*(1.-smoothstep(.872,.959,h));
   float shade=(1.-smoothstep(.137,.193+w,length(v+vec2(.007,-.022))))*skin;
   float seed=(1.-smoothstep(.101-w,.112+w,d))*skin;
   vec3 pulp=mix(dye(vec3(.889,.442,.12)),dye(vec3(1.,.903,.38)),smoothstep(-.069,.071,v.y));
   float brushed=texture(daubs,vec2(a*.362,h*2.094)).y-.47;
   base*=1.+.18*brushed-.53*shade;
   base=mix(base,pulp,seed);
   ao=.782+.214*smoothstep(.012,.27,h);
   vec3 mist=vec3(.133,.174,.22);
   base=mix(base,mist,.453*fogged*smoothstep(.312,.731,h));
   add=vec3(.036,.005,.003)+seed*vec3(.101,.041,0.);
   if(A.z>.31){
      float x=abs(a);
      vec3 ink=dye(vec3(.183,.048,.081));
      vec3 cream=dye(vec3(1.,.946,.772));
      vec3 dark=dye(vec3(.342,.061,.102));
      float blush=(1.-smoothstep(.031,.147,length(vec2((x-.698)*.487,h-.473))))*.62;
      base=mix(base,dye(vec3(.966,.342,.287)),blush);
      float width=.268+.042*joy;
      float dx=(x-.423)/width;
      float eyeY=.601-.023*joy;
      float dy=(h-eyeY)/(.127*max(.09,1.-blink));
      float slant=mix(.654,-.167,joy)*(1.-worry);
      float cut=dy-dx*slant-mix(.469,.911,max(worry,joy));
      float orb=length(vec2(dx,dy));
      float sclera=max(orb-1.,cut);
      float aa=min(.117,.64*fwidth(sclera));
      // Iris, lower amber crescent and the reflected pinpoints of sky.
      vec2 pupil=vec2(dx+.17-sign(a)*look,dy+.134-.22*worry);
      float iris=length(pupil*vec2(1.71,1.264));
      float sun=smoothstep(.44,.977,iris)*(1.-smoothstep(-.846,.19,pupil.y));
      vec3 irisInk=mix(ink,dye(vec3(.83,.337,.104)),sun);
      vec3 eye=mix(irisInk,cream,smoothstep(.922-aa,1.013+aa,iris));
      float dot0=length((pupil-vec2(.162*sign(a),.219))*vec2(1.2,.973));
      float dot1=length((pupil+vec2(.147*sign(a),.323))*vec2(1.12,1.));
      eye=mix(eye,vec3(1.),1.-smoothstep(.091,.147,min(dot0*.562,dot1*1.189)));
      float mask=1.-smoothstep(.027,.134+aa,sclera);
      vec3 tint=mix(ink,eye,1.-smoothstep(-.079-aa,-.027+aa,sclera));
      float browY=.714+.038*joy+.024*worry+dx*(.049*slant-.044*worry)-.013*dx*dx;
      float brow=length(vec2(max(0.,abs(dx)-.861)*3.399,(h-browY)*52.283));
      float browA=1.-smoothstep(.774,1.167,brow);
      tint=mix(tint,dark,browA);
      mask=max(mask,browA);
      float bow=a/mix(.287,.376,joy);
      float line=.412+mix(-.042,.059,joy)*(bow*bow-.81);
      float mouthH=.012+.077*cry+.016*joy;
      float mouth=length(vec2(bow,(h-line)/mouthH));
      float edge=1.-smoothstep(.984,1.146,mouth);
      vec3 tongue=dye(vec3(.928,.231,.262));
      vec3 lip=mix(ink,tongue,(1.-smoothstep(.681,.9,mouth))*smoothstep(line-.071,line-.05,line*2.-h-.11));
      lip=mix(lip,cream,(1.-smoothstep(.56,.674,abs(bow)))*smoothstep(.017,.029,h-line)*joy);
      tint=mix(tint,lip,edge);mask=max(edge,mask);
      base=mix(base,tint,mask);
      add=mix(add,tint*.096,mask);
      diffuseOnly=.933*mask;
   }
   add+=vec3(1.12,.568,.117)*glint;
`

function fruit(u:Fields){
   const b=new Draft()
   const values={joy:{value:0},worry:{value:0},glint:{value:0},blink:{value:0},look:{value:0},cry:{value:0},fogged:{value:1}}
   const gradient=[new T.Color(0x97233e),new T.Color(0xd82b38),new T.Color(0xff5637)]
   loft(b,[[.241,0,0],[.265,.251,.233],[.351,.433,.373],[.496,.602,.539],[.812,.89,.724],
      [1.188,1.076,.859],[1.551,1.174,.938],[1.827,1.189,.967],[2.042,1.126,.936],
      [2.244,.962,.819],[2.362,.71,.64],[2.416,.399,.373],[2.384,.147,.126],[2.369,0,0]],0xef4335,
      {segments:92,steps:4,flatten:.923,
      deform:(p,a,y,t)=>{
         const edge=.508+.084*Math.cos(4*a-t)+.29*Math.sin(a*5+t*2.4)
         p.x*=.988+.043*edge;p.z*=.984+.047*edge
         p.y+=.033*Math.sin(a*3+.3)*smooth(1.913,2.374,y)
      },pigment:(c,a,y)=>{
         c.copy(gradient[0]).lerp(gradient[1],smooth(.266,1.316,y))
         c.lerp(gradient[2],smooth(1.266,2.287,y)*(.761+.239*Math.sin(2*a)))
         c.multiplyScalar(1-.231*smooth(2.049,2.423,y))
      },mask:(a,y)=>[(y-.241)/2.174,Math.sin(a),Math.cos(a)]})
   const skin=celPaint(u,paint,values)
   skin.fragmentShader='uniform float joy,worry,glint,blink,look,cry,fogged;\n'+skin.fragmentShader
   return {mesh:b.mesh(skin,'Jan · the Keeper of Spring'),values}
}

function crown(u:Fields){
   const leaf=new Draft(),blossom=new Draft()
   const r=rng(1961)
   for(let k=0;k<15;k++){
      const outer=k<9
      const angle=k*TAU/(outer?9:6)+(outer?.164:.57)
      const dx=Math.sin(angle),dz=Math.cos(angle)
      const length=outer?r(1.132,1.412):r(.579,.962)
      const h=outer?r(-.518,-.214)+.261*smooth(.331,1,dz):r(.017,.426)
      const tip=new V(dx*length,h,dz*length)
      const width=new V(dz,r(-.351,.326),-dx).multiplyScalar(length*r(.301,.411))
      const rib=new V(.044*dx,outer?r(.286,.46):.224,.047*dz)
      const root=new V(0,.051,0)
      const base=new T.Color(outer?0x31411e:0x46742b)
      const end=new T.Color(outer?k%3?0x75a12b:0xb5bf37:0xb5db5a)
      blade(leaf,root,tip,rib,width,base,end,{rows:13,cols:6,crease:.246,curl:.114,taper:.781})
      // Midrib tapers into the curled point.
      const points=[]
      for(let j=0;j<=7;j++){
         const f=j/8
         const v=root.clone().lerp(tip,f).addScaledVector(rib,4*f*(1-f))
         v.y+=.056*Math.sin(f*Math.PI)
         points.push(ring(v,.019*(1-f)+.002))
      }
      sweep(leaf,points,new T.Color(0xc2d752),{sides:6,divisions:9})
   }
   sweep(leaf,[ring(new V(0,-.131,0),.126),ring(new V(.031,.176,0),.103),
      ring(new V(.128,.473,-.069),.078),ring(new V(.297,.614,-.107),.057)],
      new T.Color(0x779433),{sides:11,divisions:12})
   const bud=new V(.521,.376,.443)
   flower(blossom,bud,new V(.292,.511,.872).normalize(),.278,6,0xffbd5c,0xfff4ce,.066,.263)
   oval(blossom,bud.clone().add(new V(.01,.018,.052)),.106,.108,.076,0xffb444)
   const node=new T.Group(),light={value:0}
   const calyx=celPaint(u,'rim=.261;wrap=.244;add=light*base*vec3(1.61,1.21,.36);',{light})
   calyx.fragmentShader='uniform float light;\n'+calyx.fragmentShader
   node.add(leaf.mesh(calyx,'Jan · sheltering leaves'),blossom.mesh(celPaint(u,'add=base*.142;'),'The first blossom'))
   return {node,light}
}

function limb(u:Fields,left:number,leg=false){
   const body=new Draft(),ripe=0xe33a37
   if(leg){
      loft(body,[[0,.177,.212,0,.143],[.029,.301,.351,0,.143],[.113,.321,.369,0,.131],
         [.197,.262,.32,0,.087],[.28,.234,.248,0,.011],[.426,.259,.241],[.633,.232,.223,-left*.062],[.802,0,0,-left*.129]],
         ripe,{segments:22,steps:2,flatten:.814,pigment:(c,_,y)=>c.multiplyScalar(.49+.573*smooth(.006,.281,y))})
   }else{
      loft(body,[[-.951,.021,.013,0,.194],[-.908,.206,.156,.013*left,.194],[-.793,.321,.274,.038*left,.191],
         [-.623,.338,.286,.063*left,.191],[-.479,.291,.273,.088*left,.177],[-.381,.195,.179,.11*left,.109],
         [-.209,.186,.171,.07*left,.052],[.022,.234,.209],[.142,.173,.153],[.235,.017,.023]],ripe,
         {segments:23,steps:2,flatten:.874,pigment:(c,_,y)=>c.multiplyScalar(.621+.528*smooth(-.93,-.38,y))})
      oval(body,new V(-.17*left,-.692,.342),.158,.193,.141,0xe64039)
      for(let i=0;i<3;i++)oval(body,new V(left*(.018+i*.121),-.714+i*.042,.379),.101,.154,.105,0xe9423b,
         {segments:12,steps:2})
   }
   return body.mesh(celPaint(u,'spice=.517;rim=.244;wrap=.148;'),leg?'Jan · planted foot':'Jan · curled fist')
}

/** What one sees of him. Whoever has rules for him, on his island or in the castle, answers this. */
export interface JanSeen{
   readonly p:V;readonly yaw:number;readonly phase:string;readonly f:number;readonly age:number;readonly stride:number;readonly hp:number
   readonly story?:string;readonly saying:number;readonly sentence:number
}
export function keeper(u:Fields,jan:JanSeen){
   const root=new T.Group(),body=new T.Group(),{mesh,values}=fruit(u),leaves=crown(u)
   root.name='Jan the Giant Strawberry'
   leaves.node.position.set(0,2.371,0)
   body.add(mesh,leaves.node)
   root.add(body)
   const limbs=[-1,1].map(side=>{
      const foot=limb(u,side,true),hand=limb(u,side)
      body.add(hand)
      root.add(foot)
      return {side,foot,hand}
   })
   const pose=(time:number)=>{
      const {phase,f}=jan
      const stride=jan.stride,stomp=phase==='pace'?Math.sin(stride):0
      const breath=Math.sin(2.83*time)+.368*Math.cos(4.21*time)
      const land=phase==='bow'
      const crouch=phase==='warn'?smooth(.033,.791,f)*(1-smooth(.864,1,f)):0
      const flying=phase==='leap'?Math.sin(f*Math.PI):0
      const relax=phase==='recall'||phase==='settle'?1-smooth(.0,.24,f):0
      const bow=land?.929+.071*Math.sin(jan.age*18.7)*Math.exp(-jan.age*2.431):relax*.924
      const happy=phase==='friend'||phase==='after'?1:phase==='settle'?smooth(.196,.681,f):0
      const glint=phase==='recall'||phase==='settle'?1-smooth(.057,.263,jan.age):0
      const blink=smooth(.071,.016,Math.abs(time%4.117-.622))
      const talking=jan.story!==undefined,word=jan.saying
      const syllables=.5+.314*Math.sin(word*18.76)+.186*Math.sin(word*28.119)
      const phrase=talking?smooth(0,.082,word)*smooth(3.67,3.157,word)*
         (1-.982*smooth(.183,.027,Math.abs(word-1.311))):0
      const gesture=phrase*smooth(.051,.482,word)*smooth(1.396,.632,word)
      const fright=phase==='before'?.167+.623*smooth(.719,2.71,word):
         phase==='watch'?.27:phase==='pace'?.089:phase==='leap'?.54:0
      const sway=breath*.01+.028*stomp+.069*happy*Math.sin(time*1.523)
      values.joy.value=happy
      values.fogged.value=jan.hp/3
      values.glint.value=glint
      values.cry.value=talking?.086+phrase*(.093+syllables*(happy?.53:.92)):
         .118+.691*crouch+.633*flying+.41*bow+.13*happy
      values.blink.value=Math.max(blink,.913*glint)
      values.worry.value=clamp(fright+.849*bow+.683*glint)
      values.look.value=talking?-.094+.124*gesture:.147*Math.sin(1.654*time)
      root.position.copy(jan.p)
      root.rotation.y=jan.yaw
      body.scale.set(1+.081*crouch-.079*flying+.129*bow,
         1-.184*crouch+.119*flying-.578*bow+.016*breath,1+.054*crouch+.113*bow)
      body.position.set(-sway,-.156*bow+.054*Math.abs(stomp)+.031*flying,0)
      body.rotation.set(.151*crouch-.151*flying+.061*happy+gesture*(happy?.094:-.111),
         .061*stomp-.09*gesture+(talking&&jan.sentence===1?.132*smooth(0,.79,word):0),sway+.054*gesture)
      leaves.light.value=land?.834+.329*Math.sin(time*7.168):glint*1.463
      leaves.node.rotation.set(.086*Math.sin(time*3.63)+flying*.241-.142*bow,0,.068*breath+.056*stomp)
      for(const {side,hand,foot} of limbs){
         const walk=Math.max(0,side*stomp)
         foot.position.set(side*(.551+.173*crouch+.16*bow),walk*.173+flying*.186,side*stomp*.226+.093)
         foot.rotation.x=walk*.293+flying*.488
         foot.rotation.y=side*(.297+.113*happy)
         foot.scale.y=1-bow*.666-.338*crouch
         hand.position.set(side*1.015,1.315+.126*breath+.136*crouch,.043)
         hand.rotation.set(-.36-side*stomp*.519-.472*crouch-.27*happy-gesture*(side===1?1.24:.39),side*.172,
            side*(.391+.166*crouch+flying*1.747+.194*bow+.57*happy+.057*breath+.47*gesture))
      }
   }
   return {root,pose}
}
