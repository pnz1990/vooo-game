import {sheer} from '../render/shy'
import * as T from 'three'
import {V,TAU} from '../math'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {blade} from '../art/petals'
import {panel,piping} from '../cast/form'
import {material} from '../render/surface'
import {celPaint} from '../cast/paint'
import type {Fields} from '../render/field'
import {bronze,honey,indigo,sigil,wheat} from '../art/filigree'
import {songFor} from '../../../src/audio/compose/songs'

const turquoise=0x4be2cf,parchment=0xffd36b
// One leaf for each island: berry, ember, cherry, banana, grape.
const patina=[0x65c6a0,0xde7a4f,0xe895ac,0xe8b055,0xab8fdc]

// Chamfered inlay seen from the front of the tablet. An open pipe or a
// full torus would spend most of its triangles behind the slate.
function bezel(b:Draft,p:V,r:number,w:number,n=36){
   const k=b.count
   for(const [radius,z,c] of [[r+w,0,bronze],[r+w*.51,.012,honey],[r-w*.69,.012,wheat],[r-w,0,bronze]]){
      for(let i=0;i<=n;i++){
         const a=i*TAU/n
         b.point(new V(radius*Math.sin(a),radius*Math.cos(a),z).add(p),new T.Color(c))
      }
   }
   b.join(k,n,3,true)
}

export function echoTablet(u:Fields,level=1){
   const group=new T.Group(),stone=new Draft(),trim=new Draft(),music=new Draft()
   const awake=group.userData.awake={value:0}
   group.name='The island’s memory'
   // Recess the face behind the gold lip. The base sits on three dressed
   // stone courses, with a darker wash below each overhang.
   panel(stone,new V(0,.961,0),1.486,2.519,.466,.68,.08,0x647877,9)
   panel(trim,new V(0,1.071,.229),1.346,2.116,.168,.606,.021,bronze,9)
   panel(stone,new V(0,1.071,.273),1.262,2.034,.10,.58,.024,indigo,9)
   for(const [y,w,d,h,c] of [[.088,1.738,.801,.32,0x4f6864],[.315,1.601,.739,.17,0x364d4e],[.475,1.725,.809,.182,0x79908a]]){
      panel(stone,new V(0,y,0),w,h,d,.066,.035,c,2)
   }
   panel(trim,new V(0,.394,0),1.69,.043,.802,.019,.01,honey,2)
   panel(trim,new V(0,.199,.411),1.514,.109,.041,.05,.014,0x283d43,3)
   for(const s of [-1,1]){
      piping(trim,[new V(s*.086,.2,.439),new V(s*.66,.2,.439)],.009,honey,5,1)
      for(const i of [0,1,2]){
         const x=s*(.246+.141*i)
         for(const v of [-1,1])blade(trim,new V(x,.2,.442),new V(x+s*.096,.2+.033*v,.442),
            new V(),new V(.006,-v*s*.014,0),new T.Color(bronze),new T.Color(wheat),{rows:3})
      }
   }
   sigil(trim,new V(0,.194,.447),.108,honey)
   const sun=new V(0,1.58,.353)
   bezel(trim,sun,.31,.019)
   bezel(trim,sun,.263,.009)
   // Two sprigs of local leaves follow the curve without crossing the
   // rosette or the borders. The dark side of each fold catches the sky.
   for(const side of [-1,1]){
      const stem=[new V(.072*side,1.186,.341),new V(.317*side,1.28,.341),new V(.414*side,1.56,.341),new V(.325*side,1.826,.341)]
      piping(trim,stem,.011,honey,5,4)
      for(let i=0;i<5;i++){
         const a=-.9+i*.39
         const S=Math.sin(a),C=Math.cos(a)
         const from=new V(side*.412*C,1.578+.397*S,.343)
         const tip=new V(side*(.548*C-.083*S),1.578+.464*S+.112*C,.345)
         blade(trim,from,tip,new V(.006*side,.023,.01),new V(-side*S*.043,C*.045,0),
            new T.Color(0x296e69),new T.Color(patina[level-1]??turquoise),{rows:5,crease:side*.3})
      }
   }
   sigil(music,sun,.219,parchment)
   oval(music,sun,.076,.074,.052,turquoise,{segments:14,steps:6})
   // Space each real lesson across the same inset even for the longer
   // march. Encode order in the mask so light can travel across the notes.
   const {notes}=songFor(level)!,phrases=Math.ceil(notes.length/3)
   const step=Math.min(.128,.956/(notes.length-1+.4*(phrases-1)))
   const low=Math.min(...notes.map(o=>o.m)),high=Math.max(...notes.map(o=>o.m))
   const spacing=Math.min(.032,.202/Math.max(1,high-low))
   const middle=(high+low)/2
   for(let i=0;i<5;i++){
      const y=.704+.065*i
      piping(trim,[new V(-.558,y,.329),new V(.558,y,.329)],.0059,bronze,5,1)
   }
   for(const [i,note] of notes.entries()){
      const x=step*(i-(notes.length-1)/2+.4*(Math.floor(i/3)-(phrases-1)/2))
      const y=.814+spacing*(note.m-middle),first=music.count
      piping(music,[new V(x+.026,y,.347),new V(x+.026,y+.159,.347)],.0088,parchment,5,1)
      oval(music,new V(x,y,.35),.037,.029,.018,turquoise,{segments:9,steps:4})
      for(let k=first;k<music.count;k++){
         music.mask[k*3+1]=(i+.5)/notes.length
         music.mask[k*3+2]=1
      }
   }
   const paint=material(u,sheer+`
      vec3 streak=brush(P.xy*.89+P.z*.278);
      vec3 roughs=texture(randomField,P.xy*.39+P.z*.16).rgb;
      float fleck=smoothstep(.63,.77,roughs.g+streak.b*.48);
      base*=.778+streak.g*.59+.391*roughs.r;
      base=mix(base,vec3(.118,.236,.151),.46*fleck);
      n=normalize(n+(roughs-.5)*.19);
      rim=.144;`)
   group.add(stone.mesh(paint,'Carved slate'),trim.mesh(celPaint(u,sheer+'rim=.16;'),'Inlaid brass'))
   const enamel=celPaint(u,sheer+`
      float wave=fract(.247*t)*1.28-.14;
      float sweep=1.-smoothstep(.025,.143,abs(wave-A.y));
      float pulse=mix(.38+.1*sin(3.44*t),.23+.47*sweep,A.z);
      float strength=mix(.28+.08*sin(t*1.8-P.y),.44+pulse,roused);
      add=base*strength;
      rim=.159;
   `,{roused:awake})
   enamel.fragmentShader='uniform float roused;\n'+enamel.fragmentShader
   const jewel=music.mesh(enamel,'Notes of the song')
   jewel.userData.noShade=true
   group.add(jewel)
   return group
}
