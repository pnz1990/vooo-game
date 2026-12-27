import {clamp,fbm,mix,noise,smooth} from '../../src/math'
import type {Road} from '../../src/gameplay/atlas'
import {begin,compass,dot,frame,road,survey,type Pen} from '../../shell/ui/cartography'
import {areas,highRoad,bellRoad} from '../game/route'
import {promontory} from '../stage/gardens'
import {lava,relief,roomAt} from '../stage/mountain'

const scale=3.016,across=3.53
export const mapX=(east:number)=>471+east*across
export const mapY=(north:number)=>559-north*scale
const gold='#ffe9ad',ink='#2b161b'
const low=[74,42,44],high=[214,160,108],fire=[255,128,32],pale=[255,222,130]

// The chart is inked from the terrain itself, so it can never disagree
// with the mountain. Contours every two metres, hollows in violet.
const land=(c:Pen)=>survey(c,(u,w,out)=>{
      const x=(u-471)/across,n=(559-w)/scale
      // The gardens' bluffs run on past the line where the old plain begins.
      const bluff=n> -14&&n<13?promontory(x,n):-4,isle=bluff>2.4,y=isle?bluff:relief(x,n)
      const r=Math.hypot(x,n-90),wash=.9+.16*fbm(x*.13,n*.13,3)+.05*noise(x*1.9,n*1.9)
      const light=clamp((relief(x+.7,n)-y)*.32+(y-relief(x,n+.7))*.2,-.36,.36)
      const contour=smooth(.13,.02,Math.abs((y/2+100)%1-.5))*.12
      const f=clamp(y/38),burn=lava(x,n)>y?1:0
      const cave=roomAt(x,n,.2)?.62:0
      const water=smooth(2.4,-.6,y)
      const coast=mix(smooth(103,148,r),smooth(82,118,Math.hypot(x+29,n+52)),smooth(8,-50,n))
      // The skirts of the mountain run on as an empty plain. On paper they
      // end in a coast, drawn a little way outside the roads.
      const shore=Math.hypot(x/66,(n-78)/91)+.17*fbm(x*.047+8,n*.043,3)+.035*noise(x*.31,n*.29)
      const far=Math.max(coast,water,n> -14&&!isle?smooth(.96,1.02,shore):0)
      for(let q=0;q<3;q++){
         let v=mix(low[q],high[q],f)*(1+light-contour)
         v=mix(v,[104,78,142][q]*(.7+.5*f),cave)
         if(burn)v=mix(fire[q],pale[q],noise(x*.9,n*.9)**2)
         v=mix(v,mix([105,45,47][q],[183,72,36][q],noise(x*.137,n*.153)),far)
         if(n< -5||isle){
            const screen=shore>1&&(isle||n<= -14)?1:smooth(-6,-23,n)
            const ivy=mix([44,58,57][q],[166,161,78][q],clamp(.51+light+.33*noise(x*.1,n*.1)-contour))
            const mist=mix([105,45,47][q],[183,72,36][q],noise(x*.137,n*.153))
            v=mix(v,y>5?ivy:mist,screen*(1-far))
         }
         out[q]=v*wash
      }
})
const path=(c:Pen,line:Road,tint:string,width:number,dash?:number[])=>road(c,{mapX,mapY},line,tint,width,dash)
export function drawChart(canvas:HTMLCanvasElement,flags:Set<string>,completed:number){
   const c=begin(canvas)
   land(c)
   for(const a of areas){
      path(c,a.route,'#2b161bb0',8.6);path(c,a.route,'#c98a4c',6);path(c,a.route,gold,3.6)
      for(const b of a.branches)path(c,b,gold,2.8,[3,6.4])
   }
   for(const road of [highRoad,bellRoad]){
      path(c,road,'#241427b5',8)
      path(c,road,gold,3.7)
   }
   for(const ride of [[[-24,-65],[-34.7,-55.2]],[[-38.2,-52.4],[-33.45,-49.57],[-12.21,-27.85],[-11.6,-26.6]]] as const)
      path(c,ride,'#fff4ca',3.5,[2,7])
   for(const [i,[id,x,n]] of ([['sunBell',-18.48,-69.82],['duskBell',-68.36,-44.69],['lowDrum',-35.38,-50.41]] as const).entries()){
      const u=mapX(x),v=mapY(n)
      dot(c,u,v,13,'#301729')
      dot(c,u,v,10,flags.has(id)?'#7df7cb':'#f7b453')
      c.fillStyle='#341927';c.font='bold 15px system-ui';c.fillText(i===2?'♬':'♪',u,v+5)
   }
   c.font='italic 25px Georgia, serif';c.strokeStyle=ink;c.lineWidth=6;c.fillStyle=gold
   c.strokeText('Hanging Gardens',196,786);c.fillText('Hanging Gardens',196,786)
   for(const [i,a] of areas.entries()){
      const x=mapX(a.mark[0]),y=mapY(a.mark[1]),lx=mapX(a.label[0]),ly=mapY(a.label[1])
      dot(c,x+1,y+2,19,'#1b0d1093');dot(c,x,y,17,'#ffc979');dot(c,x,y,14.5,'#4a211f');dot(c,x,y,12.6,completed>i?'#116258':'#b4452a')
      c.font='bold 20px Georgia, serif';c.fillStyle=gold;c.fillText(String(i+1),x,y+7)
      c.lineWidth=6;c.strokeStyle='#2b161bde';c.font='bold 23px Georgia, serif'
      c.strokeText(a.name,lx,ly);c.fillText(a.name,lx,ly)
   }
   c.fillStyle=gold
   c.font='bold 28px Georgia,serif';c.fillText('S T R A W B L A Z E',740,812)
   c.font='bold 22px Georgia,serif';c.fillText('V O L C A N O',740,843)
   c.fillStyle='#ffc178';c.font='italic 19px Georgia,serif';c.fillText('Ember Call',740,876)
   compass(c,{ink,paper:gold},92,94,'#c4622f');frame(c,'#ffe09c9e')
}
