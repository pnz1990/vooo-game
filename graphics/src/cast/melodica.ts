import * as T from 'three'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {V} from '../math'
import {panel,petal,piping} from './form'
import {celPaint} from './paint'
import type {Fields} from '../render/field'

// From the instrument in src/render/art/music-art.ts. F3 is MIDI 53.
export const reeds=Array.from({length:32},(_,j)=>53+j)
export const isBlack=(key:number)=>[1,3,6,8,10].includes(key%12)
export const naturals=reeds.filter(n=>!isBlack(n))
export const accidentals=reeds.filter(isBlack)
const ivory=0xe6e4dc,navy=0x13263d,gold=0xe9ae56

export function melodica(u:Fields){
 const body=new Draft(),keys=new Draft(),vents=new Draft(),tube=new Draft()
 panel(body,new V(0,0,-.003),.494,.129,.032,.026,.0052,0x1a5599,9)
 panel(body,new V(0,0,.009),.496,.131,.004,.026,.0016,0x123458,9)
 panel(body,new V(0,0,.019),.497,.13,.0175,.026,.0051,0x1681c9,9)
 panel(body,new V(.002,-.0138,.028),.429,.083,.007,.0081,.0028,navy,5)
 const start=-.2096,unit=.4232/19,y=-.01331,z=.03573
 let whiteCount=0
 for(const key of reeds){
    const black=isBlack(key)
    const x=start+unit*(whiteCount+(black?0:.5))
    if(black){
      panel(keys,new V(x,y+.016,z+.00699),unit*.598,.0454,.0098,.002,.00139,0x101721,3)
    }else{
      panel(keys,new V(x,y,z),unit-.00094,.074,.00828,.00184,.00088,ivory,3)
      whiteCount++
    }
 }
 // Recessed outlets along both end cheeks, rivets, and brass maker's stamp.
 for(const x of [-.233,.232]){
   for(let i=0;i<4;i++){
     panel(vents,new V(x-.0046,(-.0261+.0105*i),.02792),.0093-.0006*Math.abs(i-1),.0035,.0009,.00136,.00031,0x124475,3)
   }
   for(const y of [-.048,.0477])oval(vents,new V(x*.967,y,.02837),.0037,.0037,.0015,gold,{segments:10,steps:5})
   for(let i=0;i<2;i++)oval(vents,new V(x*.936,.045+i*.006,.02839),.0014,.0014,.0011,0x9b6828,{steps:4,segments:8})
 }
 for(let i=0;i<24;i++){
    const h=i%4===3?.0046:.00961
    panel(vents,new V(-.113+.0094*i,.044,.02786),.0032,h,.00113,.00136,.00027,0x09548c,2)
 }
 const seal=new V(-.181,.0393,.02824)
 for(const f of [-1,0,1]){
    petal(vents,seal,seal.clone().add(new V(f*.014,.017-.006*Math.abs(f),0)),new V(.00278,-.0022*f,0),gold)
 }
 oval(vents,new V(.19,.039,.0287),.007, .00416,.00141,gold,{steps:6,segments:14})
 piping(vents,[new V(.196,.039,.02876),new V(.196,.054,.02876)],.00123,gold)
 piping(vents,[new V(.196,.054,.02876),new V(.204,.051,.02876)],.00123,gold)
 // Back grip and fastening plates.
 panel(body,new V(0,0,-.0201),.263,.042,.005,.006,.00061,0x12305a)
 panel(body,new V(0,0,-.025),.238,.035,.007,.006,.0013,0x214370)
 for(const x of [-.116,.116]){
    panel(vents,new V(x,0,-.03),.013,.041,.004,.003,.00083,gold)
    oval(vents,new V(x,0,-.032),.0031,.0031,.00146,navy,{segments:8,steps:5})
 }
 // Ferrule and curved white mouthpiece. The end hole is cut as a dark lip.
 const ivoryTube=new T.Color(0xf3f6eb),nickel=new T.Color(0xbcdaec)
 const path=[new V(-.239,-.012,.0002),new V(-.266,-.012,.0002),new V(-.306,.001,.001),
    new V(-.331,.031,-.009),new V(-.337,.068,-.027),new V(-.313,.108,-.033)]
 sweep(tube,path.map((v,i)=>ring(v,.00867+i*.000057)),ivoryTube,{sides:14,divisions:29})
 sweep(tube,[ring(path[0],.0141),ring(path[1],.0141)],nickel,{sides:15})
 for(let j=0;j<3;j++){
   const p=new V(-.25-.006*j,-.012,.0002)
   sweep(tube,[ring(p,.01486),ring(p.clone().add(new V(-.002,0,0)),.01486)],new T.Color(j===1?0x78aeca:0xeef5fc),{sides:16})
 }
 const end=path.at(-1)!,tip=end.clone().add(new V(.0216,.014,-.004))
 sweep(tube,[ring(end,.0109),ring(tip,.0081,.0141)],ivoryTube,{sides:12})
 sweep(tube,[ring(tip,.005,.00974),ring(tip.clone().lerp(end,-.039),.004,.00971)],new T.Color(0x755339),{sides:12})
 const mat=celPaint(u,'rim=.113;wrap=.056;')
 const m=new T.Group()
 m.name='Theo’s melodica • F3–C6'
 m.add(body.mesh(mat,'Blue case'),keys.mesh(mat,'19 white and 13 black keys'),vents.mesh(mat,'Stamp and outlets'),tube.mesh(mat,'Ivory tube'))
 return m
}
