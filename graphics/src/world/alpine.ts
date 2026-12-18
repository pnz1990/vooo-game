import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,clamp,smooth,TAU,noise,fbm,profile,mix,rng} from '../math'
import {stage} from './layout'
import {globals,type Fields} from '../render/field'

// Skyline knots are picked at major changes of slope. The buttresses below
// the crest spread down-slope and the gullies carve across the broken strata.
const massif=[
 [-552,188],[-92,219],[111,279],[192,308],[316,319],[416,305],[488,323],
 [532,302],[548,286],[557,280],[582,287],[610,267],[623,265],[636,253],[664,260],[682,256],
 [699,261],[719,244],[748,230],[768,236],[790,245],[827,226],[859,215],[886,192],[908,203],
 [935,183],[960,164],[976,168],[995,148],[1018,163],[1043,138],[1053,126],[1067,127],[1086,146],[1101,155],
 [1119,123],[1139,96],[1156,118],[1168,89],[1183,66],[1190,68],[1201,39],[1222,17],[1233,20],[1249,40],
 [1265,68],[1276,61],[1286,54],[1303,73],[1317,83],[1329,82],[1347,99],[1368,93],[1381,79],
 [1400,81],[1412,72],[1436,78],[1467,102],[1506,119],[1537,134],[1589,122],[1612,143],[1676,142],[1920,79],[2150,122]
]
const beyond=[
 [-809,61],[-327,94],[-50,251],[96,249],[147,249],[201,266],[237,265],[295,290],
 [341,283],[403,306],[462,282],[487,289],[524,296],[557,294],[582,290],[607,307],
 [747,271],[852,216],[909,249],[994,228],[1066,233],[1212,230],[1290,163],[1389,165],[1583,186],[1700,248],[2130,146]
]
const spur=[
 [-396,326],[440,374],[565,339],[654,337],[721,315],[775,334],[854,311],[938,279],[1009,277],
 [1055,223],[1094,204],[1107,206],[1128,186],[1166,211],[1212,209],[1261,181],[1330,216],[1433,212],[1593,164],[1736,170],[1843,259],[2088,244]
]
const foothills=[
 [-492,246],[-40,312],[37,282],[100,301],[148,312],[183,315],[256,339],[321,346],
 [414,335],[492,353],[543,362],[602,337],[668,323],[694,343],[721,353],[869,337],[918,303],[973,325],
 [1039,277],[1111,269],[1153,299],[1280,255],[1359,251],[1388,254],[1566,239],[1822,174],[2221,297]
]
const slopeVertex=/*glsl*/`
 attribute vec3 mask;
 varying vec3 P, N, info;
 void main(){
  P=position; N=normal; info=mask;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }
`
const slopeFragment=globals+/*glsl*/`
 varying vec3 P,N,info;
 void main(){
   if(isMirror>.5&&P.y<-.05)discard;
   vec3 delta=P-cameraPosition;
   vec3 direction=normalize(delta);
   float distanceToEye=length(delta);
   float level=info.x;
   float front=info.y;
   float green=info.z;
   vec3 n=normalize(N);
   vec3 f=normalize(cross(dFdx(P),dFdy(P)));
   if(dot(n,direction)>.01)n*=-1.;
   vec2 q=P.xy*vec2(.15,.035)+vec2(.052,.067)*P.z;
   q.x-=q.y*.43;
   vec4 crag=texture(randomField,q*.06);
   vec4 drape=texture(randomField,q*.017);
   vec2 ridges=((crag.gb-.5)*.21+(drape.gb-.5)*.37)*detail;
   vec3 face=normalize(mix(n,f,.18)+vec3(ridges.x,ridges.y,0.));
   vec3 L=normalize(vec3(keyLight.x*1.53-.48*gold,keyLight.y*.5,-.54));
   float diffuse=dot(face,L);
   float sunFace=smoothstep(.014,.36,diffuse);
   float rock=crag.r*.56+drape.r*.44;
   float base=dot(n,L);
   float strength=clamp((.61*sunFace+.42*max(0.,base))*(.72-rock*.36+front*.87)*smoothstep(-.43,.20,base),0.,1.);
   float sight=sunward(direction);
   float warmth=gold*exp(-sight*sight*12.9);
   float rim=exp(-sight*sight*45.)*gold;
   float dust=sat(1.-exp(-haze*.00285*distanceToEye))*(1.-.42*smoothstep(45.,150.,P.y));
   float fog=sat((dust*.186+.505*(1.-smoothstep(-.07,.152,direction.y)))*(.41+level*.62));
   float veins=clamp(rock*.73+max(0.,face.y)*.34+front*.1,0.,1.);
   vec3 shadowed=mix(vec3(.182,.237,.382),vec3(.374,.52,.686),veins);
   shadowed=mix(shadowed,vec3(.235,.405,.376),green*.36*smoothstep(.36,.75,face.y));
   vec3 bounce=vec3(.43,.544,.731)*(.45+.36*veins);
   vec3 lit=mix(vec3(.676,.726,.794),vec3(1.16,.613,.339),gold);
   float sunShadow=smoothstep(.21,.81,front+rock*.84-.40)*(.04+.96*smoothstep(.37,.78,front));
   float factor=sunShadow*(.335+front*.323+.144*sunFace)*sunlight*(1.-.59*wetness);
   vec3 colour=mix(shadowed,lit,strength*factor);
   colour=mix(colour,bounce,dust*.428);
   colour=mix(colour,vec3(.928,.566,.491),.54*warmth);
   colour=mix(colour,vec3(1.,.676,.476),rim*.34);
   vec3 farLight=mix(vec3(.64,.735,.89),vec3(.971,.704,.636),warmth);
   colour=mix(colour,farLight,sat(fog*atmosphere));
   colour=mix(colour,farLight,smoothstep(.89,1.,level)*.73);
   colour=mix(vec3(.046,.076,.162)+colour*.095,colour,day);
   vec3 strokes=brush(vec2(P.x-.31*P.z-P.y*.42,P.y*.47+P.z*.068)*.036);
   colour+=detail*day*(strokes.rgb*.031+strokes.r*.133+strokes.b*.055)*(1.-fog)*.91;
   vec3 hdr=dye(colour);
   hdr+=vec3(.814,.217,.022)*gold*exp(-sight*30.)*(.85+.62*level);
   gl_FragColor=vec4(hdr,1.);
 }
`
function ridge(knots:number[][],width:number,rows:number,depth:number,seed:number,level:number){
 const draft=new Draft(),random=rng(seed),white=new T.Color()
 const first=knots[0][0],last=knots.at(-1)![0]
 const scratch=new Float32Array((width+1)*(rows+1))
 for(let j=0;j<=rows;j++)for(let i=0;i<=width;i++){
    const t=(i+(i===0||i===width?0:random(-.32,.32)))/width
    const u=t<.14?mix(first,528,t/.14):t<.9?mix(528,1520,(t-.14)/.76):mix(1520,last,(t-.9)/.10)
    const v=j===0?0:(j+random(-.27,.27))/rows
    const top=profile(knots,u,1,.95)
    const relief=clamp((382-top)/247,.3,1.24)
    const peak=top+fbm(u*.115,seed,4)*6.7*relief+fbm(u*.22,seed-9,3)*3.4+fbm(u*.034,seed+28)*4.1
    const vspan=(435-peak)
    const run=Math.pow(v,1.14)*vspan
    const lead=peak+run
    const sweep=run*(.039+.053*smooth(90,228,lead))
    const grainX=(u-sweep-510)+lead*(.28+.09*noise((u-sweep)/97,seed))
    const seam=fbm(grainX*.054,lead*.024+seed,3)
    const x=grainX+.9*seam*2.+fbm(grainX*.18,lead*.067,2)
    const drain=fbm(x*.025,lead*.016+seed,4)
    const chute=fbm(x*.115,lead*.046+seed*7,3)
    const tooth=fbm(x*.301,lead*.186-seed,2)
    const z=depth*(1+.024*fbm((u-sweep)/291,seed+13,2))
    const side=fbm(grainX*.016,lead*.013+seed,3)
    const shape=(side*23+drain*16+chute*6.1+tooth*3.05)*(.62+.38*relief)
    const d=z-depth/1260*((lead-110)*(.415+lead*.0013)+shape+Math.min(23,run*.14))
    const crest=stage(u-sweep+fbm(u*.085,lead*.05+seed)*.47,lead,d)
    scratch[draft.count]=crest.y
    draft.point(crest,white,u,v,level,clamp(.26+shape*.017+chute*.21+.5*(1-v)),smooth(170,36,crest.y))
 }
 // One constrained thermal relaxation in lower scree only. Keep the skyline intact.
 for(let j=1;j<rows;j++)for(let i=1;i<width;i++){
   const a=i+j*(width+1)
   const across=.5*(scratch[a-1]+scratch[a+1])
   const slope=across-scratch[a]
   draft.p[3*a+1]+=.29*smooth(.32,.85,j/rows)*slope
 }
 draft.join(0,width,rows,true)
 return draft.geometry()
}

// Overlap the forward ranges with two continuous watersheds. The first
// saddle drops behind the arch to avoid a cut at the edge of the stage.
function hinterland(group:T.Group,material:T.Material){
 const start=.391,end=TAU-.234,wedges=17,width=81,rows=32
 const white=new T.Color()
 for(let band=0;band<2;band++)for(let section=0;section<wedges;section++){
   const b=new Draft(),seed=31+band*223
   for(let i=0;i<=width;i++){
     const angle=mix(start,end,(section+i/width)/wedges)
     const ramp=smooth(start,.887,angle)*smooth(end,TAU-.841,angle)
     const high=noise(angle*6,seed)
     const spire=1-Math.abs(fbm(angle*12,seed+7,5))
     const crest=fbm(angle*47,seed+8,5)*22+fbm(angle*108,seed,4)*8
     const top=(31+121*high*high+spiralRidge(spire,angle,seed)+crest)*(band?.58:1)
     for(let j=0;j<=rows;j++){
       const v=j/rows,fall=Math.pow(v,1.29),u=angle+.043*fall
       const drain=fbm(27*u,seed+v*2,4),crag=fbm(68*u+drain*.95,v*4+seed,3)
       const cut=35*drain+16*crag+fbm(133*u,v*9+seed,2)*6
       const d=(band?412:676)-(band?152:218)*fall+cut+(high-.5)*62
       const h=mix(-52,mix(top+cut*.41,-61,fall),ramp)
       const p=new V(d*Math.sin(angle),h,-d*Math.cos(angle))
       b.point(p,white,i/width,v,band?.54:.785,clamp(.48+cut*.014+.29*(1.-v)),band?.81:.13)
     }
   }
   b.join(0,rows,width)
   group.add(b.mesh(material,'Lateral ridges'))
 }
}

function spiralRidge(spire:number,a:number,seed:number){
  return 72*spire*smooth(.22,.815,noise(a*3.2,seed+18)) + fbm(a*18,seed)*39
}

export function alpine(fields:Fields){
 const mat=new T.ShaderMaterial({uniforms:fields,side:T.DoubleSide,vertexShader:slopeVertex,fragmentShader:slopeFragment})
 const group=new T.Group()
 group.name='Watershed'
 for(const [knots,width,rows,depth,seed,level] of [
  [beyond,316,16,692,458,.99],[massif,1130,84,520,64,.71],[spur,694,30,372,331,.54],[foothills,456,22,294,917,.37]
 ] as const){
  const m=new T.Mesh(ridge(knots,width,rows,depth,seed,level),mat)
  m.name='Glacial ridge '+seed
  group.add(m)
 }
 hinterland(group,mat)
 return group
}
