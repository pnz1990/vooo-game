import {clamp,fbm,mix,noise,smooth,TAU} from '../../src/math'
import type {Road} from '../../src/gameplay/atlas'
import {areas} from '../game/route'
import {deckOf,heart,inset,isles,onCap,paths,pond,streams,vestibule} from '../stage/isles'
import {terraces} from '../stage/terraces'
import {leafRoad} from '../game/places'
import {released} from '../game/journal'
import {trees} from '../stage/sakura'
import {amid,drawCutaway,half,low,top} from './cutaway'
import {drawCrown} from './crownmap'
import {drawHeights,ending,heading,summit} from './heights'
import {centre,drawPlan,rim} from './plan'

const scale=3.16
export const mapX=(east:number)=>455+(east-12)*scale
export const mapY=(north:number)=>440-(north+50)*scale
type Ink=CanvasRenderingContext2D
const plum='#4b2a48',paper='#fff3e4',near=isles.filter(s=>!s.far&&!terraces.includes(s))

// Drawn as somebody up there would: every isle from above, a little of its
// rock below, and clouds wherever there is nothing.
function sky(c:Ink){
   const size=310,tile=document.createElement('canvas')
   tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   const low=[226,184,190],mid=[243,214,205],top=[255,238,222],blue=[176,186,214]
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const u=i*.031,v=j*.043,swirl=fbm(u+1.7*fbm(u*.7+3,v*.7,2),v+1.7*fbm(u*.7,v*.7+9,2),4),k=(i+j*size)*4
      // Banks of cloud, each with a lit edge along its top.
      const f=clamp(.5+1.15*swirl),band=smooth(.1,.0,Math.abs(((f*5)%1)-.5)-.36)*.13,grain=.985+.03*noise(i*.9,j*.9)
      const b=smooth(.62,.98,1-j/size+.35*(1-i/size)-.24*f)
      for(let q=0;q<3;q++)bits.data[k+q]=mix(mix(f<.5?mix(low[q],mid[q],f*2):mix(mid[q],top[q],f*2-1),blue[q],.62*b),255,band)*grain
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0)
   c.imageSmoothingEnabled=true
   c.drawImage(tile,0,0,930,930)
}
function outline(c:Ink,s:typeof isles[number],f:number,down=0){
   const q:[number,number]=[0,0]
   c.beginPath()
   for(let i=0;i<=90;i++){onCap(s,i/90*TAU,f,q);const x=mapX(q[0]),y=mapY(q[1])+down;i?c.lineTo(x,y):c.moveTo(x,y)}
   c.closePath()
}
function isle(c:Ink,s:typeof isles[number]){
   const deep=clamp(s.tail*1.15,7,34)
   for(let i=6;i>=0;i--){
      const f=i/6
      outline(c,s,1-.62*f**1.5,deep*f)
      c.fillStyle=`rgb(${mix(128,92,f)},${mix(108,80,f)},${mix(106,98,f)})`;c.fill()
   }
   outline(c,s,1.02);c.fillStyle='#7c8446';c.fill()
   outline(c,s,.93,-1);c.fillStyle='#a3a758';c.fill()
   outline(c,s,.7,-2);c.fillStyle='#b4b468';c.fill()
}
function path(c:Ink,road:Road,tint:string,width:number,dash:number[]=[]){
   c.beginPath()
   road.forEach((p,i)=>i?c.lineTo(mapX(p[0]),mapY(p[1])):c.moveTo(mapX(p[0]),mapY(p[1])))
   c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function words(c:Ink,text:string,x:number,y:number,font:string,fill=plum,halo='#fff3e4e6',wide=6){
   c.font=font;c.lineWidth=wide;c.strokeStyle=halo;c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y)
}
function bell(c:Ink,x:number,y:number,rung:boolean){
   dot(c,x,y,13,plum);dot(c,x,y,10.6,rung?'#ffd98a':'#dfe6ee')
   c.strokeStyle=plum;c.lineWidth=2.4;c.beginPath();c.moveTo(x-5.4,y+3.6);c.quadraticCurveTo(x-3.4,y-7,x,y-7);c.quadraticCurveTo(x+3.4,y-7,x+5.4,y+3.6);c.closePath();c.stroke();dot(c,x,y+5.6,1.9,plum)
}
export function drawChart(canvas:HTMLCanvasElement,flags:Set<string>,completed:number){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!
   c.lineCap=c.lineJoin='round'
   sky(c)
   for(const s of [...near].sort((a,b)=>a.y-b.y))isle(c,s)
   for(const o of streams)path(c,Array.from({length:12},(_,i)=>{const p=o.bed.at(o.bed.length*i/11);return [p.x,-p.z] as [number,number]}),'#f3b7c0',o.isle==='heart'?9:6)
   c.fillStyle='#f0b3bd';c.beginPath();c.ellipse(mapX(pond.x),mapY(pond.n),pond.w*scale,pond.d*scale,0,0,TAU);c.fill();c.strokeStyle='#fff3e4';c.lineWidth=1.6;c.stroke()
   // Every tree is a round of blossom. The great one covers its own isle, so
   // it is only breathed on.
   for(const t of trees)if(!t.far&&t.y<90){const x=mapX(t.x),y=mapY(t.n)-5,r=t.tall*.46*scale*.72;dot(c,x+1,y+3,r,'#7b3f5a55');for(let i=0;i<7;i++){const a=i*2.4;dot(c,x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.4,r*.52,i%2?'#e59aa6':'#f3bcc0')}}
   const inCrown=released>3&&completed>2
   if(!inCrown)for(let i=0;i<46;i++){const a=i*2.39996,r=Math.sqrt(i/46)*31;c.globalAlpha=.32;dot(c,mapX(heart.x+Math.cos(a)*r),mapY(heart.n+Math.sin(a)*r),15,i%3?'#eda9b3':'#f9d2cc')}
   c.globalAlpha=1
   dot(c,mapX(0),mapY(0),25,'#6b4838');dot(c,mapX(0),mapY(0),19,'#9a6e52');for(const r of [14,9,4]){c.strokeStyle='#6b4838';c.lineWidth=1.3;c.beginPath();c.arc(mapX(0),mapY(0),r,0,TAU);c.stroke()}
   const road=(r:Road)=>{path(c,r,'#5b3a42c8',8);path(c,r,paper,4.4)}
   road(paths.first.road);road(paths.store.road);road(deckOf.get('deckStair')!.road.road)
   for(const a of areas){if(a.route.length)road(a.route);for(const b of a.branches)road(b)}
   path(c,deckOf.get('cloudWay')!.road.road,flags.has('cloudBell')?'#ffffff':'#ffffffa0',7,flags.has('cloudBell')?[]:[2,11])
   path(c,leafRoad.road,'#ffffff',3.4,[2,8])
   path(c,[[vestibule.x,vestibule.from-4],[vestibule.x,vestibule.to]],paper,5)
   // The petal stream, down from the lookout.
   path(c,[[-1.5,-168.4],[9.4,-126],[3.4,-72],[-4.6,-52],[-20.4,-41.6],[-50.4,-56.4],[-62,-74]].map(p=>p as [number,number]),'#e87f93',3,[1,9])
   // Whoever has climbed the tree sees it as the birds do.
   if(inCrown)drawCrown(c,flags,mapX,mapY,scale)
   const higher=released>4&&completed>3
   if(higher)drawHeights(c,flags,completed)
   c.textAlign='center'
   const below=flags.has('sawHollows')||completed>1,within=released>2&&(flags.has('sawTrunk')||completed>2)
   for(const [id,x,n] of [['cloudBell',58.7,-65.6],['pondBell',43,-44.4],['highBell',58.2,-23.2]] as const)bell(c,mapX(x),mapY(n),flags.has(id))
   if(inCrown)bell(c,mapX(18.6),mapY(-1.9),flags.has('dinnerBell'))
   for(const [i,a] of areas.entries()){
      // Once there is a window on the hollows, their name is its title.
      const titled=i===1&&below,tall=i===2&&within,over=i===4&&higher,last=i===5&&higher,x=over?ending[0]:last?summit.badge[0]:mapX(a.mark[0]),y=over?ending[1]:last?summit.badge[1]:mapY(a.mark[1]),lx=titled?centre[0]+3:tall?amid:over?heading[0]:mapX(a.label[0]),ly=titled?centre[1]-rim-15:tall?top-16:over?heading[1]:mapY(a.label[1]),here=i<released
      dot(c,x+1,y+2,18,'#4b2a4866');dot(c,x,y,16.5,paper);dot(c,x,y,14,completed>i||last&&flags.has('home')?'#3e8f86':here?'#c4485c':'#a08fa6')
      words(c,String(i+1),x,y+7,'bold 20px Georgia, serif','#fff3e4','#0000',0)
      if(last){words(c,'The King’s',summit.name[0]+1,summit.name[1],'bold 15px Georgia, serif',plum,'#fff3e4d8',4);words(c,'Court',summit.name[0]+1,summit.name[1]+17,'bold 15px Georgia, serif',plum,'#fff3e4d8',4);continue}
      words(c,a.name,lx,ly,here?'bold 23px Georgia, serif':'italic 20px Georgia, serif',here?plum:'#7c6582')
   }
   if(below){
      // From the gate to the window on what lies below it.
      const x=mapX(vestibule.x),y=mapY(vestibule.from)
      c.beginPath();c.moveTo(x-6,y+4);c.bezierCurveTo(x-60,y+150,x-120,y+240,centre[0]+rim*.86,centre[1]-rim*.42)
      c.strokeStyle='#4b2a48b0';c.lineWidth=2.4;c.setLineDash([3,8]);c.stroke();c.setLineDash([])
      drawPlan(c,flags)
   }
   if(within){
      c.beginPath();c.moveTo(mapX(0)+20,mapY(0)+4);c.bezierCurveTo(mapX(0)+120,mapY(0)+40,amid-150,low-300,amid-half-7,low-250)
      c.strokeStyle='#4b2a48b0';c.lineWidth=2.4;c.setLineDash([3,8]);c.stroke();c.setLineDash([])
      drawCutaway(c,flags,completed)
   }
   const f=isles.find(s=>s.id==='first')!
   words(c,'The Lookout',mapX(f.x)+92,mapY(f.n)+7,'italic 21px Georgia, serif')
   words(c,'C H E R R Y   S K Y',704,842,'bold 30px Georgia,serif');words(c,'Blossom Waltz',704,874,'italic 20px Georgia,serif','#a3485e')
   c.save();c.translate(92,94)
   for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);c.fillStyle=i%2?plum:'#d5788a'
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,i%2?-38:-24);c.lineTo(6,0);c.fill()
   }
   dot(c,0,0,5,plum);dot(c,0,0,3,paper)
   words(c,'N',0,-44,'bold 17px Georgia, serif');c.restore()
   c.strokeStyle='#8c5a72aa';c.lineWidth=2;c.strokeRect(12,12,906,906)
   c.lineWidth=1;c.strokeRect(17,17,896,896)
}
export const covers=(x:number,n:number)=>near.some(s=>inset(s,x,n)>0)
