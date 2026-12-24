import {TAU,fbm,mix,noise} from '../../src/math'
import type {V} from '../../src/math'
import {depot,gates,inDepot,inner,lights,loge,outer,place,vault,vents} from '../stage/depot'
import {dot,frame,rose,umber,words,type Ink} from './chart'

// The Shipping Hall as it looks from the hatch under its dome: rings in rings,
// a door for everybody who waits for something, and the big gate in the west.
const scale=15.4,X=(east:number)=>490+(east-depot.x)*scale,Y=(north:number)=>494-(north-depot.n)*scale
export const around=(at:V)=>inDepot(at.x,-at.z,at.y)
export const roundPin=(at:V):[number,number]=>[Math.max(26,X(at.x)),Y(-at.z)]
const at=(g:number,r:number):[number,number]=>{const o=place(g,r);return [X(o.x),Y(o.n)]}
const ring=(c:Ink,r:number,fill:string,line=1.6)=>{c.fillStyle=fill;c.beginPath();c.arc(X(depot.x),Y(depot.n),r*scale,0,TAU);c.fill();if(line){c.strokeStyle=umber;c.lineWidth=line;c.stroke()}}
const doors=['#c8503a','#6d5a9c','#3f8f94','#c9486c','#5f8a58']
const names=['Jan','The Triplets','The harbour','King Pitt','Bramble']
export function drawRound(canvas:HTMLCanvasElement,flags:Set<string>){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!;c.lineCap=c.lineJoin='round';c.textAlign='center'
   const size=310,tile=document.createElement('canvas');tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){const f=fbm(i*.022,j*.022,4),g=.975+.05*noise(i*.9,j*.9),k=(i+j*size)*4;[mix(212,238,.5+f),mix(184,212,.5+f),mix(128,158,.5+f)].forEach((v,q)=>bits.data[k+q]=v*g);bits.data[k+3]=255}
   pen.putImageData(bits,0,0);c.imageSmoothingEnabled=true;c.drawImage(tile,0,0,930,930)
   // The wall of the big hall, and the vault that leads in from there.
   c.fillStyle='#a4583c';c.fillRect(X(vault.x0)-14,18,14,894);c.fillStyle='#d8b480';c.fillRect(0,18,X(vault.x0)-14,894);c.strokeStyle=umber;c.lineWidth=2;c.strokeRect(X(vault.x0)-14,18,14,894)
   c.fillStyle='#a4583c';c.fillRect(X(vault.x0),Y(depot.n+vault.half+1.1),(vault.x1-vault.x0)*scale+20,(vault.half+1.1)*2*scale)
   // Wall, ground, belt and disc.
   ring(c,depot.r+depot.wall,'#a4583c',2.4);ring(c,depot.r,'#dcae72')
   c.fillStyle='#dcae72';c.fillRect(X(vault.x0)-16,Y(depot.n+vault.half-.4),(vault.x1-vault.x0)*scale+26,(vault.half-.4)*2*scale)
   c.strokeStyle='#8f623a55';c.lineWidth=1.1;for(let i=0;i<72;i++){const g=i/72*TAU;c.beginPath();c.moveTo(...at(g,outer));c.lineTo(...at(g,depot.r-.1));c.stroke()}
   ring(c,outer,'#5b9685');c.strokeStyle='#3f746688';for(let i=0;i<60;i++){const g=i/60*TAU;c.beginPath();c.moveTo(...at(g,inner));c.lineTo(...at(g,outer));c.stroke()}
   for(let i=0;i<8;i++){
      const g=i/8*TAU+.2,[x,y]=at(g,(inner+outer)/2);c.save();c.translate(x,y);c.rotate(g+Math.PI/2);c.fillStyle='#e0b04a';c.strokeStyle=umber;c.lineWidth=1.4
      c.beginPath();c.moveTo(-15,30);c.lineTo(-15,2);c.lineTo(-28,2);c.lineTo(0,-28);c.lineTo(28,2);c.lineTo(15,2);c.lineTo(15,30);c.closePath();c.fill();c.stroke();c.restore()
   }
   ring(c,inner,'#c98f55',2);for(const r of [4.4,2.6]){c.strokeStyle='#8f623a88';c.lineWidth=1.3;c.beginPath();c.arc(X(depot.x),Y(depot.n),r*scale,0,TAU);c.stroke()}
   // The gallery up there, as a band of boards, and the windows over it.
   c.strokeStyle='#8f623a';c.setLineDash([9,6]);c.lineWidth=2;c.beginPath();c.arc(X(depot.x),Y(depot.n),loge.r*scale,0,TAU);c.stroke();c.setLineDash([])
   for(const g of lights){c.strokeStyle='#cfe3e2';c.lineWidth=8;c.lineCap='butt';c.beginPath();c.arc(X(depot.x),Y(depot.n),(depot.r+depot.wall*.5)*scale,g-Math.PI/2-.13,g-Math.PI/2+.13);c.stroke();c.lineCap='round'}
   // A door for each of them, and whether they have had what they ordered.
   const sent=['toJan','toTriplets','','toPitt','toBramble']
   gates.forEach((o,i)=>{
      const [x,y]=at(o.g,depot.r+.4);c.save();c.translate(x,y);c.rotate(o.g);c.fillStyle=doors[i];c.strokeStyle=umber;c.lineWidth=2.2;c.beginPath();c.moveTo(-40,15);c.lineTo(-40,-6);c.quadraticCurveTo(0,-34,40,-6);c.lineTo(40,15);c.closePath();c.fill();c.stroke();c.restore()
      const done=sent[i]?flags.has(sent[i]):flags.has('home'),[u,v]=at(o.g,depot.r-1.9);dot(c,u,v,13,umber);dot(c,u,v,10.5,done?'#7fae4c':'#fbeccb')
      if(done){c.strokeStyle='#fbeccb';c.lineWidth=3.2;c.beginPath();c.moveTo(u-5,v);c.lineTo(u-1.4,v+4.4);c.lineTo(u+5.4,v-4.6);c.stroke()}
   })
   // Where the warm air comes out.
   for(const o of vents){
      const x=X(o.x),y=Y(o.n);dot(c,x,y,o.r*scale+1.5,umber);dot(c,x,y,o.r*scale,'#54402f');c.strokeStyle='#8a6b4c';c.lineWidth=1.4;for(let k=0;k<8;k++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(k*TAU/8)*o.r*scale,y+Math.sin(k*TAU/8)*o.r*scale);c.stroke()}
      c.strokeStyle='#fff1cf';c.lineWidth=3;for(const k of [-1,0,1]){const u=x+k*10;c.beginPath();c.moveTo(u,y+12);c.quadraticCurveTo(u-8,y+4,u,y-3);c.quadraticCurveTo(u+8,y-10,u,y-18);c.stroke()}
   }
   // Him, in the middle of it all.
   {
      const x=X(depot.x),y=Y(depot.n),glad=flags.has('mended')
      c.fillStyle=umber;for(const s of [-1,1]){c.beginPath();c.ellipse(x+s*27,y,10,31,0,0,TAU);c.fill()}
      c.fillStyle='#e9b43a';c.strokeStyle=umber;c.lineWidth=2.4;c.beginPath();c.moveTo(x,y-46);c.bezierCurveTo(x+30,y-26,x+28,y+34,x,y+38);c.bezierCurveTo(x-28,y+34,x-30,y-26,x,y-46);c.closePath();c.fill();c.stroke()
      if(glad){c.fillStyle='#2f7f86';c.beginPath();c.ellipse(x,y-2,15,12,0,0,TAU);c.fill();c.strokeStyle='#9ff0ee';c.lineWidth=2.6;for(const s of [-1,1]){c.beginPath();c.arc(x+s*6,y-3,3.4,Math.PI,TAU);c.stroke()}c.beginPath();c.arc(x,y+1,5,.2,Math.PI-.2);c.stroke()}
      else{c.strokeStyle=umber;c.lineWidth=3;for(const s of [-1,1]){c.beginPath();c.moveTo(x+s*3,y-7);c.lineTo(x+s*12,y-11);c.stroke();dot(c,x+s*7,y-1,3,umber)}}
   }
   const f='italic 18px Georgia, serif'
   gates.forEach((o,i)=>{const [x,y]=at(o.g,i===2?depot.r-5.6:depot.r+3.6);words(c,names[i],x,y+6,f)})
   words(c,'The big gate',X(vault.x0)+70,Y(depot.n)+6,f);words(c,'The Shipping Hall',490,64,'bold 38px Georgia, serif');words(c,flags.has('mended')?'Everything goes out again':'He has not stopped for eighty years',490,94,'italic 18px Georgia, serif','#a4532f')
   rose(c,864,864);frame(c)
}
