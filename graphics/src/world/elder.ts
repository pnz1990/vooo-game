import * as T from 'three'
import {TAU,V,rng} from '../math'
import {Draft} from '../art/mesh'
import {ring,sweep,timber} from '../art/sweep'
import {Crown,leaves} from '../art/foliage'
import {Bilberry} from '../art/bilberry'
import {material} from '../render/surface'
import type {Fields} from '../render/field'
import {stage} from './layout'
import {obstructions} from './basin'
import {ground} from './land'

export const barkPaint=timber+/*glsl*/`
   vec2 trunk=vec2(patchUV.x*2.24,patchUV.y*.701);
   vec3 knife=brush(trunk*vec2(1.92,.523));
   float vertical=texture(randomField,trunk*vec2(2.01,.181)+knife.rg*.068).g;
   // Furrows with a floor and two sides. The line where a noise passes some value looks like spilt oil from near.
   float split=smoothstep(.405,.265,vertical+.10*(skin.g-.5)),plate=smoothstep(.34,.66,vertical+.22*(bark.g-.5));
   float barkDark=1.-.48*split-.24*max(0.,knife.r);
   float flakes=smoothstep(.11,.194,knife.g);
   base=base*barkDark*(.889+.59*knife.r)+vec3(.056,.024,.012)*flakes;
   float ridge=abs(dot(n,normalize(P-cameraPosition)));
   float sunward=smoothstep(.15,.6,dot(normalize(P-cameraPosition),sun));
   float edge=1.-smoothstep(.024,.21,ridge);
   float lit=underLeaf(P+.024*sun,n);
   float light=smoothstep(-.181,.132,dot(n,sun)+.4*knife.b);
   base=base*vec3(1.16,1.13,.867)+vec3(.016,.004,0.);
   // Against the sun its edges glow, and of the rest only what stands out of the bark.
   add=lightColour()*vec3(1.,.772,.39)*(edge*.61+.35*light*(.12+.88*plate)*(.45+.55*sat(barkShade)))*sunward*day*lit*(1.-split*.80);
   add+=day*vec3(.014,.004,.001)*flakes;
   float rimSun=smoothstep(.73,1.,dot(normalize(P-cameraPosition),sun));
   float warmWash=lit*(1.-smoothstep(.09,.41,ridge))*.47;
   add+=day*gold*rimSun*warmWash*vec3(.91,.471,.132)*(.49+knife.g);
`

type Mark=[number,number,number,number]
export function elder(u:Fields){
 const group=new T.Group(),wood=new Draft(),crown=new Crown(),plant=new Bilberry(33114)
 group.name='Mother tree'
 const r=rng(220907)
 const trace=(line:Mark[],groove=.08,segments=12,tint=0x51382b)=>{
    const phase=r(.71,TAU)
    const nodes=line.map(([x,y,d,w])=>ring(stage(x,y,d),w*d/1260))
    sweep(wood,nodes,new T.Color(tint),{sides:segments,divisions:line.length*4,ribs:(a,v)=>
     1+groove*(.81*Math.sin(a*4.0+v*3.22+phase)+.43*Math.sin(9*a-2*v+phase)+.24*Math.sin(19*a+v*4.5)),offset:r(0,2)})
    return nodes
 }
 // The root buttress and four large callused limbs meet within the fork.
 const trunk=trace([[-87,841,4.85,162],[-108,652,4.75,184],[-123,494,4.73,167],[-116,397,4.75,138],[-73,273,4.7,127],
    [7,169,4.72,124],[68,76,4.64,94],[156,-22,4.66,72],[208,-169,4.66,65],[194,-335,4.93,26]],.174,31)
 const p=trunk[1].point
 obstructions.push({meshed:true,x:p.x,z:p.z,top:trunk[4].point.y,bottom:ground(p.x,p.z)-.4,radius:.594})
 trace([[-74,341,4.76,121],[34,211,4.67,79],[93,151,4.63,68],[215,86,4.55,49],[305,33,4.56,40],
    [442,-14,4.55,31],[516,-20,4.55,17],[598,-46,4.65,13],[729,-76,4.73,5]],.157,25,0x574336)
 trace([[109,137,4.66,58],[222,98,4.64,40],[313,102,4.56,28],[394,135,4.48,13],[462,99,4.44,11],[506,92,4.4,7],
    [535,41,4.39,4.2],[607,-33,4.28,1.21]],.136,17)
 trace([[106,157,4.8,41],[179,91,4.74,28],[218,16,4.77,25],[241,-52,4.81,17],[309,-111,4.96,10]],.176,14)
 trace([[-98,384,4.57,46],[-7,216,4.61,57],[107,139,4.49,22],[219,84,4.48,9]],.214,12,0x50392c)
 trace([[-52,539,4.56,42],[-39,402,4.52,33],[-74,290,4.35,26],[2,193,4.29,22],[98,126,4.28,23],[154,99,4.32,9]],.238,17,0x644a34)
 trace([[-86,641,4.64,93],[-21,456,4.56,55],[22,489,4.56,41],[71,512,4.69,33],[114,586,4.79,26],[123,683,4.85,15]],.287,18)
 trace([[146,154,4.7,12],[193,132,4.69,10],[272,118,4.62,6],[337,76,4.68,3]],.19,9)
 trace([[348,7,4.52,26],[451,28,4.55,20],[518,34,4.52,11],[606,13,4.45,8],[718,22,4.39,6],[778,9,4.41,5],[866,-32,4.46,2]],.133,12)
 trace([[472,92,4.45,8],[510,97,4.37,5.6],[560,128,4.27,3],[584,124,4.24,1.7]],.09,10)
 trace([[405,136,4.48,8],[446,147,4.47,6.4],[482,144,4.433,5.3],[526,120,4.31,2.4]],.143,10)
 trace([[532,48,4.38,6],[573,55,4.35,5],[649,31,4.3,3.4],[694,87,4.29,1.72]],.16,9)

 // The reverse side grows around a loose scaffolding and stays above the view.
 const white=new T.Color(1,1,1)
 const crook=trunk[5].point
 for(let j=0;j<14;j++){
   const angle=j*2.39,radius=r(1.24,2.84)
   const end=crook.clone().add(new V(Math.cos(angle)*radius,r(1.73,3.42),Math.sin(angle)*radius))
   const midpoint=crook.clone().lerp(end,.5)
   midpoint.y+=.39
   sweep(wood,[ring(crook,.137),ring(midpoint,.085),ring(end,.033)],new T.Color(0x533a2b),{sides:9,divisions:6})
   for(let k=0;k<4;k++){
     const tip=end.clone().add(new V(r(-.77,.89),r(.21,.86),r(-.96,.89)))
     sweep(wood,[ring(end,.042),ring(tip,.014)],new T.Color(0x695341),{sides:6})
     crown.add(tip,r(.71,1.36),white,r,33,.236,r(.48,1.04))
   }
 }
 for(let j=0;j<7;j++){
    const a=j*.921,radius=r(.94,1.52),foot=p.clone()
    const end=foot.clone().add(new V(Math.cos(a)*radius,0,Math.sin(a)*radius))
    end.y=ground(end.x,end.z)-.094
    const waist=foot.clone().lerp(end,.64)
    waist.y=ground(waist.x,waist.z)+.067
    foot.y+=.369
    sweep(wood,[ring(foot,.183),ring(waist,.137),ring(end,.039)],new T.Color(0x554332),{sides:12,divisions:7})
 }
 const leavesAt=(a:number[],list:number[][],shade=.4)=>{
    const [x,y,d]=a
    const anchor=stage(x,y,d)
    for(const [u,v,w,roll,z] of list){
       const tip=stage(u,v,z||d+r(-.118,.13))
       const base=anchor.clone().lerp(tip,r(.085,.229))
       plant.stem(anchor,anchor.clone().lerp(base,.541),base,.005,0,shade<.49)
       plant.leaf(base,tip,w*tip.z/-1260,roll,shade)
    }
 }
 leavesAt([277,13,4.43],[[282,112,28,-.33],[371,71,31,.51],[391,22,27,-.53],[199,86,21,-.57],[229,5,24,.46]])
 leavesAt([357,-29,4.24],[[381,109,39,.16],[438,81,37,-.38],[485,18,37,.46],[312,42,24,.61]])
 leavesAt([419,9,4.38],[[571,6,28,-.451],[459,72,13,-.67],[512,-69,29,.61]])
 leavesAt([594,25,4.45],[[588,86,18,.29],[663,38,28,.45],[652,-32,27,.2],[701,95,23,-.46],[531,5,22,-.41]])
 leavesAt([632,59,4.31],[[606,118,17,.52],[628,96,18,-.4],[648,140,19,.3],[687,114,23,.32],[672,86,19,-.14],[709,50,19,.42]],.69)
 leavesAt([704,19,4.41],[[654,54,17,.3],[763,96,24,-.21],[709,75,21,.44],[802,41,19,-.46],[736,-44,21,.3]])
 leavesAt([787,13,4.43],[[729,94,24,.42],[793,113,28,.33],[831,63,22,.31],[909,18,23,-.71],[846,-46,27,-.37]],.537)
 leavesAt([459,144,4.39],[[426,213,20,.65],[524,184,19,-.41],[458,97,21,.28],[449,180,13,.57]],.56)
 leavesAt([247,114,4.61],[[369,194,31,-.1],[319,214,24,-.37],[305,265,27,.48],[272,250,21,-.54],[192,185,26,.53],[173,124,19,.46]])
 leavesAt([519,107,4.38],[[557,151,14,.37],[502,113,14,.11],[581,86,14,-.42],[568,134,12,.63]])
 const heavy=stage(252,108,4.58)
 plant.bunch(heavy,[[232,161,4.46],[249,181,4.52],[240,199,4.372],[275,198,4.412],[273,219,4.536]].map(([x,y,d])=>stage(x,y,d)),.061)
 const trail=stage(231,241,4.561)
 plant.stem(heavy,stage(255,175,4.58),trail,.007)
 plant.bunch(trail,[stage(230,288,4.533)],.057)
 leavesAt([231,241,4.561],[[187,259,13,.11],[264,283,13,.29],[256,224,10,-.6]],.62)
 plant.bunch(stage(524,103,4.369),[[532,146,4.23],[575,143,4.283],[549,156,4.24],[552,169,4.309],[566,166,4.198]].map(([x,y,d])=>stage(x,y,d)),.036)

 const plantBush=(foot:V,size:number,shoots:number)=>{
    for(let i=0;i<shoots;i++){
       const a=TAU*i*.618033989
       const spread=size*Math.sqrt((i+.242)/shoots)
       const tip=foot.clone().add(new V(spread*Math.cos(a),size*r(.6,1.21),spread*Math.sin(a)))
       const mid=foot.clone().lerp(tip,.43)
       mid.x+=r(-.17,.162)*size
       plant.stem(foot,mid,tip,size*.012,.009,true)
       for(let j=0;j<6;j++){
         const angle=a+j*2.399
         const len=size*r(.242,.537)
         const point=mid.clone().lerp(tip,j*.163)
         const end=point.clone().add(new V(len*Math.cos(angle),len*r(.12,.76),len*Math.sin(angle)))
         plant.leaf(point,end,len*r(.16,.333),r(-.96,1.13),r(.22,.96),len*.197)
       }
    }
 }
 for(const [x,z,size,count] of [[-2.086,-3.33,.574,15],[-1.842,-3.027,.41,9],[-2.31,-3.82,.49,11],[-2.035,-5.27,.396,8]]){
    plantBush(new V(x,ground(x,z)-.047,z),size,count)
 }
 for(const [u0,v0,d,count,radius] of [[75,661,3.258,6,.037],[168,701,3.29,4,.03],[120,739,3.07,4,.033],[306,793,3.05,3,.026]]){
   const anchor=stage(u0,v0+139,d+.012)
   const stems=[]
   for(let i=0;i<count;i++){
      const v=stage(u0+r(-41,51),v0+r(-17,24),d+r(-.139,.029))
      stems.push(v)
   }
   plant.bunch(anchor,stems,radius,.031)
 }
 // A wind-tilted rowan on the lower terrace. Its foliage sits in the
 // negative space between the low berries and the weathered limestone.
 const fork=stage(99,473,6.76)
 const base=stage(72,845,6.83)
 base.y=ground(base.x,base.z)-.31
 const bow=fork.clone().lerp(base,.29).add(new V(-.178,0,-.047))
 sweep(wood,[ring(base,.134),ring(bow,.081),ring(fork,.046)],new T.Color(0x644926),{sides:14,divisions:10})
 const point=stage(161,416,6.78)
 sweep(wood,[ring(fork,.053),ring(point,.043)],new T.Color(0x614222),{sides:9})
 for(const [x,y,d,s] of [[84,365,6.89,49],[118,338,7.,42],[95,402,7.09,34],[146,346,6.84,35],[172,385,7.14,46],
    [215,392,6.93,44],[159,372,6.59,42],[198,413,6.93,41],[236,428,6.88,29],[182,405,6.729,24]]){
    const tip=stage(x,y,d)
    const start=x<139?fork:point
    const middle=start.clone().lerp(tip,.47).add(new V(-.049,r(-.041,.05),-.061))
    sweep(wood,[ring(start,.023),ring(middle,.016),ring(tip,.007)],new T.Color(0x705031),{sides:6,divisions:4})
    crown.add(tip,s*d/1260,white,r,27,.344,r(.96,1.42))
 }
 const sprays=leaves(u),canopy=new T.InstancedMesh(crown.geometry(),sprays.colour,1)
 canopy.setColorAt(0,new T.Color(0,.83,.3))
 canopy.customDepthMaterial=sprays.cutout
 group.add(wood.mesh(material(u,barkPaint),'Twisted branchwood'),canopy)
 plant.addTo(group,u)
 return group
}
