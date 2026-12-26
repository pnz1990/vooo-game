import {moving} from '../render/shadow'
import * as T from 'three'
import { V, TAU, mix, rng, smooth } from '../math'
import { Draft } from '../art/mesh'
import { Carpenter,joinery } from '../art/joinery'
import { loft,oval,axes } from '../art/loft'
import { blade,flower } from '../art/petals'
import { petal,piping } from '../cast/form'
import { celPaint } from '../cast/paint'
import type { Fields } from '../render/field'

const walnut=0x744325,flax=0xf4c669,cream=0xfff3c8,brass=0xf4a643,indigo=0x1e4865

// Tight turns with a diagonal end tucked under the last winding. Match the
// rounded square section of the post, including its actual width at this y.
function binding(b:Draft,y:number,w:number,r:number,x=0){
   const square=(a:number)=>Math.sign(a)*Math.abs(a)**.26
   const wrap=Array.from({length:37},(_,i)=>{
      const a=TAU*i/12-.13
      return new V(x+w*square(Math.sin(a)),y+2*r*i/12+.005*Math.sin(a-.6),w*square(Math.cos(a)))
   })
   piping(b,wrap,r,0xbb783b,4,1)
   piping(b,[new V(x-w*.35,y-r,w-r*.76),new V(x*.99,y+r*2,w+r*1.6),new V(x+w*.42,y+r*5,w+r*1.46),new V(x+w*.55,y+r*6,w-r*.86)],r*.88,flax,5,2)
}

function woodSign(u:Fields,n:number){
 const board=new Carpenter(87381+n),marks=new Draft(),root=new T.Group()
 board.beam(new V(0,-.28,0),new V(.014,.584,0),.073,.069,walnut,.025,1)
 binding(marks,.442,.072,.012,.009)

 // Cut the silhouette with the grain. Old posts used two sticks with an
 // empty line of air right through the middle of the direction mark.
 const left=n===3||n===4,right=n===0||n===4
 const shape=[
    [.379,.16],[.126,.172],[.063,.164],[-.227,.168],[-.391,.16],
    ...left?[[-.496,.008],[-.398,-.143]]:[[-.423,.11],[-.414,.057],[-.374,.047],[-.42,.042],[-.422,-.119],[-.39,-.151]],
    [-.061,-.16],[.213,-.156],[.22,-.139],[.238,-.155],[.38,-.151],
    ...right?[[.444,-.062],[.429,-.056],[.453,-.053],[.493,.006]]:[[.406,-.119],[.415,.029],[.377,.04],[.416,.044],[.411,.12]]
 ]
 const position=(x:number,y:number,z:number)=>new V(x,.737+y+.031*x,z)
 const rim=board.count,cedar=new T.Color(0xa7572c)
 for(const [z,r,gain] of [[-.064,.932,1.27],[-.049,1,.71],[.049,1,.83],[.064,.932,1.38]]){
    for(const [x,y] of shape)board.point(position(x*r,y*r,z),cedar.clone().multiplyScalar(gain),y+z*.5,x+.5)
 }
 for(let j=0;j<3;j++)for(let i=0;i<shape.length;i++){
    const a=rim+j*shape.length+i,b=rim+j*shape.length+(i+1)%shape.length
    board.quad(a,b,b+shape.length,a+shape.length)
 }
 // Paint both faces with the same world direction. Separate flat sets of
 // vertices stop the bevel's normals from shading across the entire board.
 for(const side of [-1,1]){
    function paint(path:number[][],z:number,tint:number,mesh:Draft=marks){
       const k=mesh.count,c=new T.Color(tint)
       for(const [x,y] of path)mesh.point(position(x,y,z*side),c,(y+.1)*1.58,x+.5)
       const tris=T.ShapeUtils.triangulateShape(path.map(([x,y])=>new T.Vector2(x,y)),[])
       for(const [a,b,d] of tris){
          if(side===1)mesh.triangle(k+a,k+b,k+d)
          else mesh.triangle(k+a,k+d,k+b)
       }
    }
    paint(shape.map(([x,y])=>[x*.932,y*.932]),.064,0x905032,board)
    for(const s of [-1,1]){
       paint([[-.326,.122*s],[-.204,.135*s],[.328,.124*s],[.168,.113*s],[-.119,.119*s]],.0653,0xedac52)
       const cap=position(.332*s,.002,side*.066)
       oval(marks,cap,.034,.034,.012,0x492c21,{segments:8,steps:3})
       cap.z+=side*.009
       oval(marks,cap,.021,.021,.014,brass,{segments:7,steps:3})
    }
    // 0 right, 1 stomp, 2 jump twice, 3 left, 4 both ways, 5 three seals.
    const arrow=(way:number,x:number,vertical=false)=>{
       for(const s of [1.25,1]){
          const tail=n===4?[[-.108,.028],[-.072,.095],[-.212,.006],[-.069,-.096],[-.101,-.03]]:[[-.17,.031],[-.212,.006],[-.168,-.03]]
          const path=[[.213,0],[.075,.096],[.099,.028],...tail,[.103,-.026],[.073,-.095]]
          paint(path.map(([a,b])=>vertical?[x-b*s*.894,way*a*s*.455]:[way*a*s+x,b*s]),s===1?.069:.066,s===1?cream:indigo)
       }
    }
    if(n===5){
       for(const x of [-.175,0,.175])for(const [r,c,z] of [[.085,indigo,.065],[.065,cream,.067],[.036,0xac5329,.069]]){
          paint(Array.from({length:10},(_,j)=>[x+Math.sin(TAU*j/10)*r,Math.cos(TAU*j/10)*r]),z,c)
       }
    }else if(n===1)arrow(-1,0,true)
    else if(n===2)for(const x of [-.106,.106])arrow(1,x,true)
    else arrow(n===3?-1:1,0)
 }

 // A sprig tucked through the lashings, clear of the writing.
 const sprig=new V(-.045,.471,.072)
 for(const [x,y,w] of [[-.272,.478,.053],[-.17,.562,.04],[-.184,.363,.045]]){
    blade(marks,sprig,new V(x,y,.122),new V(-.025,.035,.046),new V(.012,w,.008),new T.Color(0x1a604a),new T.Color(0xbac862),{rows:4})
 }
 flower(marks,new V(-.102,.469,.129),new V(0,.247,.97).normalize(),.065,6,0xf39b35,0xffe2a5,.14,.32)
 oval(marks,new V(-.102,.469,.135),.026,.026,.018,brass,{segments:7,steps:3})
 root.add(board.mesh(joinery(u),'Fingerpost'),marks.mesh(celPaint(u,'add=base*(.085+.29*(1.-day));rim=.138;'),'Waymark'))
 root.rotation.y=-.32
 return root
}

export function lanternKit(u:Fields){
 const wood=new Carpenter(629),body=new Draft(),flame=new Draft()
 wood.beam(new V(0,-.49,0),new V(0,.911,0),.144,.138,walnut,.015,.87)
 binding(body,.342,.137,.022)
 // The lens stops right behind one, so the outlines are round from a hand away. What lies inside them needs no more
 // corners than it always had: at every lantern one looks at all of this twice, once as a shadow.
 const dark=0x133142,blue=0x225267,leaf=0x328575
 loft(body,[[-.14,.298,.298],[.046,.29,.29],[.092,.264,.264],[.102,.21,.21],[.164,.179,.179],[.17,.131,.131]],0x827462,
   {segments:24,steps:1,flatten:.51,pigment:(c,a,y)=>c.multiplyScalar((.93+.166*Math.sin(a*3))*(y<.08?.62:1))})
 // A cast cup, the little brass step, and the scalloped eaves. A vertical
 // dark-to-light wash makes each rolled edge read from the follow camera.
 loft(body,[[.624,.125,.125],[.649,.176,.176],[.744,.172,.172],[.774,.197,.197],
    [.858,.293,.293],[.893,.305,.305],[.927,.294,.294],[.953,.223,.223],[.98,.21,.21]],blue,
    {segments:26,steps:1,pigment:(c,a,y)=>c.multiplyScalar(mix(.56,1.13,smooth(.80,.91,y))+.08*Math.cos(6*a))})
 for(const [y,r] of [[.65,.179],[.756,.187],[.916,.302],[.966,.226],[1.31,.224]]){
    loft(body,[[y-.014,r-.006,r-.006],[y+.006,r,r],[y+.016,r-.011,r-.011]],brass,
      {segments:22,steps:1,pigment:(c,_a,h)=>c.multiplyScalar(mix(.57,1.13,smooth(y-.008,y+.006,h)))})
 }
 const scallop=(p:V,a:number,y:number)=>{p.y+=.022*Math.cos(a*6)*Math.max(0,(1.45-y)/.126)}
 loft(body,[[1.318,.215,.215],[1.334,.368,.368],[1.37,.336,.336],[1.421,.229,.229],[1.53,.128,.128],[1.564,.087,.087]],blue,
   {segments:36,steps:2,deform:scallop,pigment:(c,a,y)=>c.multiplyScalar(mix(.39,1.23,smooth(1.32,1.36,y))+.22*Math.cos(a*6))})
 loft(body,[[1.321,.336,.336],[1.329,.37,.37],[1.346,.366,.366],[1.355,.343,.343]],brass,
   {segments:36,steps:1,deform:scallop,pigment:(c,_a,y)=>c.multiplyScalar(mix(.62,1.26,smooth(1.318,1.342,y)))})
 loft(body,[[1.516,.133,.133],[1.549,.134,.134],[1.578,.091,.091],[1.614,.07,.07]],brass,
   {segments:18,steps:1,pigment:(c,_a,y)=>c.multiplyScalar(mix(.53,1.08,smooth(1.52,1.56,y)))})
 for(let i=0;i<6;i++){
    const a=i*TAU/6,s=Math.sin(a),c=Math.cos(a)
    const place=(y:number,r:number)=>new V(r*s,y,r*c)
    piping(body,[place(.951,.203),place(1.023,.232),place(1.154,.254),place(1.245,.242),place(1.344,.188)],.014,dark,5,2)
    blade(body,place(1.54,.105),place(1.386,.35),new V(-s*.02,.006,-c*.02),new V(c*.044,0,-s*.044),
       new T.Color(leaf),new T.Color(0x82bcc1),{rows:9,cols:2,crease:.36,fine:true})
    blade(body,place(.791,.217),place(.917,.307),new V(.045*s,0,.045*c),new V(.053*c,0,-.053*s),
       new T.Color(0x248072),new T.Color(0x76c598),{rows:7,cols:2,crease:-.12,fine:true})
 }

 // Milk glass darkens towards the socket. The colour is baked around the
 // six stays so it never slides when the player circles or moves a lamp.
 const amber=new T.Color(0xdb3e16)
 loft(flame,[[.948,.18,.18],[.997,.21,.21],[1.065,.232,.232],[1.156,.248,.248],[1.242,.232,.232],[1.302,.205,.205],[1.354,.163,.163]],0xffcf78,
    {segments:28,steps:1,pigment:(c,a,y)=>{
       const edge=Math.abs(y-1.144)/.21
       c.lerp(amber,Math.min(1,.068+.86*edge*edge+.13*Math.cos(a*6)))
       c.multiplyScalar((1-.52*edge*edge)*(.861-.137*Math.cos(a*6)))
    }})
 // Lit lanterns have an ivory seed above a collar of unfolding leaves.
 loft(flame,[[1.581,.017,.017],[1.65,.078,.078],[1.695,.074,.074],[1.776,.026,.026],[1.8,0,0]],0xffcf58,
    {segments:18,steps:3,mask:()=>[1,1,0]})
 for(let i=0;i<5;i++){
    const a=i*TAU/5,s=Math.sin(a),c=Math.cos(a)
    blade(flame,new V(s*.053,1.553,c*.053),new V(s*.128,1.734,c*.128),
       new V(s*.014,.019,c*.014),new V(.058*c,0,-.058*s),
       new T.Color(0x247c69),new T.Color(0xb5e9a2),{rows:10,cols:2,weight:1,fine:true})
 }
 const post=wood.mesh(joinery(u),'Hearth post')
 const copper=body.mesh(celPaint(u,'rim=.159;wrap=.15;spice=.14;'),'Copper and slate')
 const glass=flame.geometry()
 return ()=>{
   const root=new T.Group(),lit={value:0}
   const wick=celPaint(u,`
      float breathe=.048*sin(t*3.2+P.y*5.)+.031*sin(t*5.4);
      float strength=.42+.67*lit+breathe;
      rim=.13;
      base*=mix(.67,.93,lit);
      add=C*vec3(1.,.82,.56)*strength;
      if(A.y>.5){
         base=mix(vec3(.027,.26,.21),C,lit);
         add=mix(vec3(.005,.066,.051),vec3(1.49,1.12,.52),lit)*(1.+breathe);
      }
      if(A.z>.5){base=C;add=C*(.09+.31*lit);}
   `,{lit},'if(A.z>.5)P.xz+=(mat3(modelMatrix)*vec3(position.x,0.,position.z)).xz*(lit*.45*patchUV.y);')
   wick.fragmentShader='uniform float lit;\n'+wick.fragmentShader
   wick.vertexShader='uniform float lit;\n'+wick.vertexShader
   const pane=new T.Mesh(glass,wick)
   pane.name='Lantern glass'
   root.add(post.clone(),copper.clone(),pane)
   root.userData.lit=lit
   return root
 }
}
function lantern(u:Fields){return lanternKit(u)()}

function spring(u:Fields){
 const b=new Draft(),dots=new Draft(),root=new T.Group(),r=rng(27812)
 loft(b,[[-.236,.351,.319],[.041,.367,.367],[.182,.279,.277],[.391,.213,.226],[.422,.239,.247],
   [.435,.377,.393],[.479,.779,.78],[.506,.849,.848],[.561,.836,.836]],0xffdf97,
 {segments:54,steps:2,pigment:(c,a,y)=>c.multiplyScalar(.78+.139*Math.cos(a*25)+.22*Math.cos(y*10))})
 loft(b,[[.49,.806,.806],[.505,.871,.871],[.552,.904,.904],[.607,.846,.846],
    [.691,.66,.66],[.751,.4,.4],[.77,0,0]],0xe94e29,
    {segments:56,steps:2,pigment:(c,a,y)=>c.multiplyScalar(.883+.11*Math.sin(7*a)+.26*Math.sin((y-.5)*6.04))})
 for(let j=0;j<2;j++)for(let i=0;i<(j?11:6);i++){
    const a=i*TAU/(j?11:6)+r(-.163,.163),radius=j?.713:.41
    const centre=new V(radius*Math.sin(a),j?.662:.745,radius*Math.cos(a))
    const w=r(.058,.106)
    oval(dots,centre,w,.015,w,cream,{steps:5,segments:14,rotation:axes(new V(centre.x*.594,1,centre.z*.594))})
 }
 for(let i=0;i<5;i++){
    const a=i*TAU/5
    petal(dots,new V(0,.776,0),new V(.263*Math.sin(a),.762,.263*Math.cos(a)),new V(.057*Math.cos(a),0,-.057*Math.sin(a)),cream)
 }
 for(let i=0;i<14;i++){
    const a=i*TAU/14
    blade(b,new V(0,0,0),new V(.757*Math.sin(a),.007,.757*Math.cos(a)),new V(0,.198,0),new V(.23*Math.cos(a),0,-.23*Math.sin(a)),new T.Color(0x375130),new T.Color(0xa1aa4f))
 }
 root.add(b.mesh(celPaint(u,'wrap=.172;rim=.179;'),'Spring cap'),dots.mesh(celPaint(u),'Inlaid stars'))
 return moving(root)
}

export const roadside={woodSign,lantern,spring}
