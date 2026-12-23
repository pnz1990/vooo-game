import {TAU,clamp,fbm,mix,noise,smooth} from '../../src/math'
import {areas} from '../game/route'
import {bodies,boilers,cells,chute,crates,hall,hung,lane,lobby,mast,mouth,pit,press,slabs,slopeOf,stairs,towers,train,vents,ways,yard,type Body} from '../stage/plan'

// The factory as its first foreman drew it: brown ink on ochre paper, every
// deck in its place, and the harbour in the north.
const scale=6.55
export const mapX=(east:number)=>26+(east+12)*scale
export const mapY=(north:number)=>846-(north+33)*scale
export type Ink=CanvasRenderingContext2D
export const umber='#4a2f22',paper='#fbeccb',shut='#a98f6d'
function sheet(c:Ink){
   const size=310,tile=document.createElement('canvas');tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=(i*3-26)/scale-12,n=(846-j*3)/scale-33,k=(i+j*size)*4,wet=smooth(29,33,n+1.2*noise(x*.09,3)),f=fbm(i*.021,j*.021,4),wave=.5+.5*Math.sin(n*2.6+2.2*noise(x*.13,n*.21)),grain=.975+.05*noise(i*.9,j*.9)
      const dry=[mix(214,238,.5+f),mix(178,206,.5+f),mix(122,152,.5+f)],sea=[mix(150,176,.5+f)+9*wave,mix(178,196,.5+f)+8*wave,mix(166,178,.5+f)+4*wave]
      for(let q=0;q<3;q++)bits.data[k+q]=clamp(mix(dry[q],sea[q],wet)*grain,0,255)
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0);c.imageSmoothingEnabled=true;c.drawImage(tile,0,0,930,930)
}
const rect=(c:Ink,b:{x0:number;x1:number;n0:number;n1:number},fill:string,line=umber,wide=1.6)=>{const x=mapX(b.x0),y=mapY(b.n1),w=(b.x1-b.x0)*scale,h=(b.n1-b.n0)*scale;c.fillStyle=fill;c.fillRect(x,y,w,h);if(wide){c.strokeStyle=line;c.lineWidth=wide;c.strokeRect(x,y,w,h)}}
export function words(c:Ink,text:string,x:number,y:number,font:string,fill=umber,halo='#fbeccbe8',wide=6){c.font=font;c.lineWidth=wide;c.strokeStyle=halo;c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y)}
export function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
export function cog(c:Ink,x:number,y:number,r:number,tint:string){
   const n=Math.round(r*1.1);c.beginPath()
   for(let i=0;i<n*4;i++){const a=i/(n*4)*TAU,q=i%4<2?r+2.4:r-1.4;i?c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
   c.closePath();c.fillStyle=tint;c.fill();c.strokeStyle=umber;c.lineWidth=1.4;c.stroke();dot(c,x,y,r*.28,umber)
}
const tone=(b:Body)=>{const f=smooth(10,34,b.y1);return `rgb(${mix(196,246,f)|0},${mix(156,224,f)|0},${mix(112,178,f)|0})`}
function road(c:Ink,id:string,fill:string,running?:number){
   const s=slopeOf.get(id)!,{from:a,to:b,half}=s.way,w=half*2*scale
   c.lineCap='butt';c.beginPath();c.moveTo(mapX(a.x),mapY(-a.z));c.lineTo(mapX(b.x),mapY(-b.z));c.strokeStyle=umber;c.lineWidth=w+3.4;c.stroke();c.strokeStyle=fill;c.lineWidth=w;c.stroke()
   if(running)for(let d=2.4;d<s.long-1;d+=3.4){const p=s.point(d),x=mapX(p.x),y=mapY(-p.z),k=running*5;c.strokeStyle='#fbeccb';c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(x-s.dx*k-s.dn*k*.8,y+s.dn*k-s.dx*k*.8);c.lineTo(x,y);c.lineTo(x-s.dx*k+s.dn*k*.8,y+s.dn*k+s.dx*k*.8);c.stroke()}
   c.lineCap='round'
}
// A compass, and a line all round.
export function rose(c:Ink,x:number,y:number){
   c.save();c.translate(x,y);for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillStyle=i%2?umber:'#c0482f';c.beginPath();c.moveTo(-6,0);c.lineTo(0,i%2?-38:-24);c.lineTo(6,0);c.fill()}dot(c,0,0,5,umber);dot(c,0,0,3,paper);words(c,'N',0,-44,'bold 17px Georgia, serif');c.restore()
}
export function frame(c:Ink){
   c.strokeStyle='#6f4a30aa';c.lineWidth=2;c.strokeRect(12,12,906,906);c.lineWidth=1;c.strokeRect(17,17,896,896)
}
export function drawChart(canvas:HTMLCanvasElement,flags:Set<string>,completed:number){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!;c.lineCap=c.lineJoin='round';c.textAlign='center'
   sheet(c)
   // A grid, as on any plan.
   c.strokeStyle='#4a2f2222';c.lineWidth=1;for(let x=-10;x<=120;x+=10){c.beginPath();c.moveTo(mapX(x),24);c.lineTo(mapX(x),906);c.stroke()}for(let n=-30;n<=90;n+=10){c.beginPath();c.moveTo(24,mapY(n));c.lineTo(906,mapY(n));c.stroke()}
   // The ship, waiting.
   c.save();c.translate(mapX(mast.x),mapY(54));c.beginPath();c.moveTo(0,-122);c.quadraticCurveTo(38,-84,34,0);c.quadraticCurveTo(32,60,20,76);c.lineTo(-20,76);c.quadraticCurveTo(-32,60,-34,0);c.quadraticCurveTo(-38,-84,0,-122);c.fillStyle='#8f5a3f';c.fill();c.strokeStyle=umber;c.lineWidth=2.4;c.stroke();c.fillStyle='#c9966a';c.beginPath();c.moveTo(0,-104);c.quadraticCurveTo(27,-74,25,0);c.lineTo(18,66);c.lineTo(-18,66);c.lineTo(-25,0);c.quadraticCurveTo(-27,-74,0,-104);c.fill();c.restore()
   dot(c,mapX(mast.x),mapY(mast.n),8.5,umber);dot(c,mapX(mast.x),mapY(mast.n),6,'#f2d9a6')
   rect(c,{x0:0,x1:hall.x1,n0:-hall.n,n1:hall.n},'#d8b480',umber,0)
   for(const b of [...bodies].filter(b=>['stone','steel','plank'].includes(b.look)&&b.y1>11&&b.y1<40).sort((a,b)=>a.y1-b.y1))rect(c,b,tone(b),'#4a2f22a0',1.2)
   rect(c,pit,'#6d4a36');c.strokeStyle='#d8b480';c.lineWidth=2;c.beginPath();c.moveTo(mapX(pit.x0),mapY(pit.n0));c.lineTo(mapX(pit.x1),mapY(pit.n1));c.moveTo(mapX(pit.x1),mapY(pit.n0));c.lineTo(mapX(pit.x0),mapY(pit.n1));c.stroke()
   // What hangs under the roof, and the gutter down from it.
   const trace=(line:readonly {x:number;z:number}[],wide:number,fill:string)=>{for(const [w,s] of [[wide*scale+3,umber],[wide*scale,fill]] as const){c.lineWidth=w;c.strokeStyle=s;c.lineCap='butt';c.beginPath();line.forEach((p,i)=>i?c.lineTo(mapX(p.x),mapY(-p.z)):c.moveTo(mapX(p.x),mapY(-p.z)));c.stroke()}}
   if(flags.has('lift'))rect(c,lobby,'#9c7250','#4a2f22a0',1.2)
   for(const [i,q] of slabs.entries()){rect(c,q,'#e6c98f');for(let k=0;k<=i;k++)dot(c,mapX((q.x0+q.x1)/2)+(k-i/2)*11,mapY((q.n0+q.n1)/2),4,'#a4532f')}
   rect(c,{x0:press.x0,x1:press.x1,n0:press.n0,n1:press.n1},'#8a7767');for(const x of press.stamps)rect(c,{x0:x-press.half,x1:x+press.half,n0:press.n0+.6,n1:press.n1-.6},'#c0482f',umber,1)
   for(const v of vents){dot(c,mapX(v.x),mapY(v.n),12,umber);dot(c,mapX(v.x),mapY(v.n),10,'#c4713f');dot(c,mapX(v.x),mapY(v.n),6,'#fbeccb')}
   trace(hung,2.2,'#e9d3a2');trace(chute,1.7,'#c98f4c')
   for(const q of crates)if(q.y<13||q.y>20)rect(c,{x0:q.x-q.s/2,x1:q.x+q.s/2,n0:q.n-q.s/2,n1:q.n+q.s/2},'#c98f4c','#4a2f22',1)
   // Walls, with the door and the mouth of the great belt left open.
   c.strokeStyle=umber;c.lineWidth=8;c.lineCap='butt';c.beginPath();const y=mapY(hall.n+.6),z=mapY(-hall.n-.6)
   c.moveTo(mapX(16),y);c.lineTo(mapX(-.6),y);c.lineTo(mapX(-.6),z);c.lineTo(mapX(hall.x1+.6),z);c.lineTo(mapX(hall.x1+.6),y);c.lineTo(mapX(mouth.x1),y);c.moveTo(mapX(mouth.x0),y);c.lineTo(mapX(21),y);c.stroke()
   c.strokeStyle='#cfe3df';c.lineWidth=3;for(let i=0;i<8;i++)for(const w of [y,z]){c.beginPath();c.moveTo(mapX(4+14*i),w);c.lineTo(mapX(10+14*i),w);c.stroke()}
   const feed=flags.has('feed')
   for(const w of ways.filter(w=>w.belt==='main'))road(c,w.id,feed?'#a4532f':'#8a7767',feed?1:0)
   road(c,'beltA','#7a5a44',1);road(c,'beltB','#7a5a44',1);road(c,'lane','#c98f4c')
   road(c,'feedRamp','#d9ab6b');road(c,stairs.id,'#b99a6c')
   for(const b of boilers){dot(c,mapX(b.x),mapY(b.n),b.r*scale+1.6,umber);dot(c,mapX(b.x),mapY(b.n),b.r*scale-.6,b.copper?'#c4713f':'#a98a5c');dot(c,mapX(b.x),mapY(b.n),b.r*scale*.34,umber)}
   for(const w of train)cog(c,mapX(w.x),mapY(w.n),w.r*scale*.52,'#e0b04a')
   cog(c,mapX(5.4),mapY(16),20,'#94745a');cog(c,mapX(5.2),mapY(-17),17,'#94745a')
   // Painted squares in the yard.
   c.strokeStyle='#c4812f';c.lineWidth=1.4;for(let i=0;i<=cells.wide;i++){c.beginPath();c.moveTo(mapX(cells.x-1.5+i*3),mapY(cells.n-1.5));c.lineTo(mapX(cells.x-1.5+i*3),mapY(cells.n+13.5));c.stroke()}for(let j=0;j<=cells.deep;j++){c.beginPath();c.moveTo(mapX(cells.x-1.5),mapY(cells.n-1.5+j*3));c.lineTo(mapX(cells.x+16.5),mapY(cells.n-1.5+j*3));c.stroke()}
   // The two switches: a green light for each that is on.
   for(const [id,x,n] of [['westSwitch',19,76.4],['eastSwitch',94.6,66.3]] as const){const a=mapX(x),b=mapY(n),on=flags.has(id);dot(c,a,b,12,umber);dot(c,a,b,9.6,on?'#8fd08a':'#f2d9a6');c.strokeStyle=umber;c.lineWidth=3;c.beginPath();c.moveTo(a,b+(on?-4:4));c.lineTo(a+(on?4:-4),b+(on?4:-4));c.stroke()}
   for(const [i,a] of areas.entries()){
      const here=completed===i,done=completed>i,x=mapX(a.mark[0]),y=mapY(a.mark[1])
      dot(c,x+1,y+2,18,'#4a2f2255');dot(c,x,y,16.5,paper);dot(c,x,y,14,done?'#3f8a7c':here?'#c0482f':shut);words(c,String(i+1),x,y+7,'bold 20px Georgia, serif',paper,'#0000',0)
      words(c,a.name,x,y+38,here?'bold 22px Georgia, serif':'italic 18px Georgia, serif',here||done?umber:'#6f5540')
   }
   if(completed>0){const f='italic 15px Georgia, serif';words(c,'Stamping line',mapX(79),mapY(12.6),f);words(c,'The floors that trade places',mapX(95),mapY(-16.6),f);words(c,'The hung walk',mapX(64),mapY(-27.2),f);words(c,'Gear board',mapX(38.5),mapY(-32.4),f)}
   words(c,'The crane yard',mapX((yard.x0+yard.x1)/2),mapY(49),'italic 17px Georgia, serif');words(c,'The towers',mapX(82),mapY(70.4),'italic 19px Georgia, serif')
   words(c,'B A N A N A   F A C T O R Y',652,858,'bold 30px Georgia,serif');words(c,'Gearwork March',652,888,'italic 20px Georgia,serif','#a4532f')
   rose(c,842,116);frame(c)
}
void lane;void towers
