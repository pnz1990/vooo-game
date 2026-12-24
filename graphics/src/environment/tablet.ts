import {sheer} from '../render/shy'
import * as T from 'three'
import {V,TAU} from '../math'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {panel,piping,petal} from '../cast/form'
import {material} from '../render/surface'
import {celPaint} from '../cast/paint'
import type {Fields} from '../render/field'
import {bronze,honey,indigo,sigil} from '../art/filigree'
import {songFor} from '../../../src/audio/compose/songs'

const turquoise=0x5edfc9,parchment=0xffdf84

export function echoTablet(u:Fields,level=1){
   const group=new T.Group(),stone=new Draft(),trim=new Draft(),music=new Draft()
   const awake=group.userData.awake={value:0}
   group.name='The island’s memory'
   // A little wayside shrine. The gilded stave on its face encodes
   // all three phrases at the same intervals as the lesson.
   panel(stone,new V(0,.961,0),1.486,2.519,.466,.68,.091,0x516776,14)
   panel(trim,new V(0,1.071,.214),1.346,2.116,.126,.606,.019,bronze,12)
   panel(stone,new V(0,1.071,.266),1.254,2.026,.114,.574,.026,indigo,11)
   for(const [y,w,d,h] of [[.115,1.754,.8,.347],[.35,1.68,.701,.194],[.521,1.582,.692,.145]]){
      panel(stone,new V(0,y,.023),w,h,d,.067,.046,0x6c867f)
   }
   panel(trim,new V(0,.444,.026),1.726,.066,.716,.023,.013,honey)
   for(const side of [-1,1]){
      for(let i=0;i<5;i++){
         const leaf=new V(side*(.21+.29*Math.cos(.66*i)),1.308+i*.153,.352)
         petal(trim,leaf,leaf.clone().add(new V(.07*side,.197,0)),new V(.052*side,-.014,.009),0x74bdae)
      }
      const a=new V(side*.28,1.286,.349)
      piping(trim,[a,a.clone().add(new V(.126*side,.149,0)),a.clone().add(new V(.039*side,.419,0))],.012,honey)
   }
   for(let i=0;i<4;i++){
      const line=.74+.077*i
      piping(trim,[new V(-.556,line,.338),new V(.556,line,.338)],.008,bronze,5,1)
   }
   const {notes}=songFor(level)!,phrases=Math.ceil(notes.length/3),step=notes.length>9?.1:.115
   for(const [i,note] of notes.entries()){
      const x=(i-(notes.length-1)/2)*step+(Math.floor(i/3)-(phrases-1)/2)*.046
      const y=.769+.0218*(note.m-64)
      piping(music,[new V(x+.027,y,.362),new V(x+.027,y+.173,.362)],.009,parchment,5,1)
      oval(music,new V(x,y,.36),.041,.031,.021,turquoise,{segments:10,steps:4})
   }
   const sun=new V(0,1.576,.382)
   for(const [w,rad] of [[.016,.334],[.012,.27]]){
      const pts=Array.from({length:29},(_,i)=>sun.clone().add(new V(rad*Math.sin(i*TAU/28),rad*Math.cos(i*TAU/28),0)))
      piping(trim,pts,w,honey)
   }
   sigil(music,sun,.23,parchment)
   oval(music,sun,.098,.096,.082,turquoise)
   for(let i=0;i<3;i++)sigil(trim,new V((i-1)*.466,.226,.456),.097,i===1?honey:indigo)
   const paint=material(u,sheer+`
     vec3 streak=brush(P.xy*.463+P.z*.263);
     base*=.923+streak.g*.74;
     base=mix(base,vec3(.064,.188,.124),.53*smoothstep(.27,.6,streak.b+.18*n.y));
     rim=.148;`)
   group.add(stone.mesh(paint,'Carved slate'),trim.mesh(celPaint(u),'Inlaid brass'))
   const enamel=celPaint(u,`
      float breath=.5+.5*sin(3.44*t-P.y*2.9);
      add=base*(.64+breath*.95+.43*roused);
   `,{roused:awake})
   enamel.fragmentShader='uniform float roused;\n'+enamel.fragmentShader
   const jewel=music.mesh(enamel,'Notes of the song')
   jewel.userData.noShade=true
   group.add(jewel)
   return group
}
