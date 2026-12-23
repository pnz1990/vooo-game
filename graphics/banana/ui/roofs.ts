import {TAU,fbm,mix,noise} from '../../src/math'
import type {V} from '../../src/math'
import {indoors} from '../stage/plan'
import {backWide} from '../stage/emblem'
import {balcony,boards,breath,camp,dormers,dovecote,east,eave,flues,glass,hub,palms,skylight,starDeck,stacks,stays,tank,tip,wagon,west,whistleDeck} from '../stage/roofs'
import {tower} from '../stage/tower'
import {cog,dot,frame,rose,umber,words,type Ink} from './chart'
import {within} from './shaft'

// The rooftops as a bird would draw them. North is up, as on the plan of the
// factory, and the harbour lies all round the baskets.
const scale=5.94,X=(east_:number)=>465+(east_-56)*scale,Y=(north:number)=>24+(91-north)*scale
export const aloft=(at:V)=>at.y>45&&!within(at)&&!indoors(at.x,-at.z,at.y)
export const roofPin=(at:V):[number,number]=>[X(at.x),Y(-at.z)]
const box=(c:Ink,x0:number,x1:number,n0:number,n1:number,fill:string,line=1.5)=>{c.fillStyle=fill;c.fillRect(X(x0),Y(n1),(x1-x0)*scale,(n1-n0)*scale);if(line){c.strokeStyle=umber;c.lineWidth=line;c.strokeRect(X(x0),Y(n1),(x1-x0)*scale,(n1-n0)*scale)}}
const disc=(c:Ink,x:number,n:number,r:number,fill:string,line=1.5)=>{dot(c,X(x),Y(n),r*scale+line,umber);dot(c,X(x),Y(n),r*scale,fill)}
export function drawRoofs(canvas:HTMLCanvasElement,flags:Set<string>,angle:number){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!;c.lineCap=c.lineJoin='round';c.textAlign='center'
   const night=flags.has('nightShift')&&!flags.has('whistle'),size=310,tile=document.createElement('canvas');tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const f=fbm(i*.021,j*.021,4),wave=.5+.5*Math.sin(j*.42+2.6*noise(i*.03,j*.03)),g=.975+.05*noise(i*.9,j*.9),k=(i+j*size)*4,land=j*3>770?1:0
      const sea=[mix(142,170,.5+f)+8*wave,mix(180,200,.5+f)+7*wave,mix(176,190,.5+f)+4*wave],hill=[mix(168,196,.5+f),mix(184,206,.5+f),mix(122,148,.5+f)]
      for(let q=0;q<3;q++)bits.data[k+q]=(land?hill[q]:sea[q])*g;bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0);c.imageSmoothingEnabled=true;c.drawImage(tile,0,0,930,930)
   // The tower, seen from above, with its clock towards us.
   box(c,tower.x0-2,tower.x1+2,-70,tower.n1+2,'#5b9685',2);c.strokeStyle='#3f7466';c.lineWidth=1.2;for(const u of [-1,1]){c.beginPath();c.moveTo(X(tower.x),Y(-62));c.lineTo(X(tower.x+u*17),Y(tower.n1+2));c.stroke()}
   disc(c,balcony.x,balcony.n,balcony.r,'#ead7ac');box(c,balcony.x-6.6,balcony.x+6.6,tower.n1-.2,tower.n1+2.4,'#5b9685',0);c.strokeStyle=umber;c.lineWidth=1.5;c.beginPath();c.moveTo(X(tower.x0-2),Y(tower.n1+2));c.lineTo(X(tower.x1+2),Y(tower.n1+2));c.stroke()
   // The roof: two slopes of zinc, and glass along the middle.
   for(const s of [1,-1]){
      const g=c.createLinearGradient(0,Y(0),0,Y(s*eave));g.addColorStop(0,'#a9bcb4');g.addColorStop(1,'#7f988f');c.fillStyle=g;c.fillRect(X(-1.9),Math.min(Y(0),Y(s*eave)),115.8*scale,eave*scale)
      c.strokeStyle='#4f6a6240';c.lineWidth=1;for(let x=0;x<113;x+=1.9){c.beginPath();c.moveTo(X(x),Y(s*glass));c.lineTo(X(x),Y(s*eave));c.stroke()}
   }
   c.strokeStyle=umber;c.lineWidth=2.4;c.strokeRect(X(-1.9),Y(eave),115.8*scale,2*eave*scale)
   box(c,-1.9,113.9,-glass,glass,night?'#f3cf83':'#cfe3e2',1.2);c.strokeStyle='#4f6a6266';c.lineWidth=1;for(let x=2;x<113;x+=4){c.beginPath();c.moveTo(X(x),Y(glass));c.lineTo(X(x),Y(-glass));c.stroke()}
   if(flags.has('whistle')){box(c,skylight.x0,skylight.x1,-glass,glass,'#5a3a2a',2);words(c,'↓',X(96),Y(0)+9,'bold 26px Georgia, serif','#fbeccb','#4a2f22')}
   box(c,boards.x0,camp.x0,-boards.half,boards.half,'#c08a4c',1.2);box(c,camp.x1,boards.x1,-boards.half,boards.half,'#c08a4c',1.2);box(c,103.4,112,-boards.half,boards.half,'#c08a4c',1.2)
   box(c,camp.x0,camp.x1,-camp.n,camp.n,'#d8a562',2);c.strokeStyle='#8f6a4066';c.lineWidth=1;for(let x=camp.x0+1;x<camp.x1;x+=1.2){c.beginPath();c.moveTo(X(x),Y(camp.n));c.lineTo(X(x),Y(-camp.n));c.stroke()}
   for(const o of dormers){disc(c,o.x,o.n,.9,'#9db3aa',1.1)}
   // Chimneys and their galleries.
   for(const o of stacks)disc(c,o.x,o.n,3.4,'#a4583c');for(const o of [starDeck,whistleDeck]){disc(c,o.x,o.n,o.r1,'#c08a4c');disc(c,o.x,o.n,2.9,'#a4583c');dot(c,X(o.x),Y(o.n),1.7*scale,'#4a2f22')}dot(c,X(stacks[2].x),Y(stacks[2].n),1.7*scale,'#4a2f22')
   // The house of glass, the pigeons, the wagon, the tank.
   disc(c,palms.x,palms.n,palms.r,'#bfe0c4',2);for(let i=0;i<16;i++){const g=i/16*TAU;c.strokeStyle='#3f7f6e';c.lineWidth=1.3;c.beginPath();c.moveTo(X(palms.x),Y(palms.n));c.lineTo(X(palms.x)+Math.sin(g)*palms.r*scale,Y(palms.n)+Math.cos(g)*palms.r*scale);c.stroke()}for(let i=0;i<5;i++)dot(c,X(palms.x+Math.sin(i*1.26)*3.2),Y(palms.n+Math.cos(i*1.26)*3.2),5,night?'#eef0ff':'#5f9440')
   disc(c,dovecote.x,dovecote.n,dovecote.r+.8,'#9a5f40',2);for(let i=0;i<12;i++){const g=i/12*TAU;c.strokeStyle='#6f3f2866';c.lineWidth=1.2;c.beginPath();c.moveTo(X(dovecote.x),Y(dovecote.n));c.lineTo(X(dovecote.x)+Math.sin(g)*24,Y(dovecote.n)+Math.cos(g)*24);c.stroke()}dot(c,X(dovecote.x),Y(dovecote.n),3,umber)
   box(c,wagon.x0,wagon.x1,wagon.n0,wagon.n1,'#3f8f84',2);c.fillStyle='#e3b04b';c.fillRect(X(73.1),Y(wagon.n0)-3,1.8*scale,5)
   disc(c,tank.x,tank.n,tank.r,'#a07a4c',2);if(flags.has('draft'))cog(c,X(tank.x+1.1),Y(tank.n-2.3),7,'#e0b04a');else cog(c,X(tank.x+1.1),Y(tank.n-2.3),7,'#d9503a')
   // Warm air, by day.
   flues.forEach(o=>{
      const live=!night&&(!o.needs||flags.has(o.needs));disc(c,o.x,o.n,o.r*.72,o.needs&&!flags.has(o.needs)?'#7f988f':'#4a2f22',1.6)
      if(!live)return
      c.strokeStyle='#fff1cf';c.lineWidth=2.4;for(const k of [-1,0,1]){const x=X(o.x)+k*6,y=Y(o.n);c.beginPath();c.moveTo(x,y+7);c.quadraticCurveTo(x-5,y+2,x,y-2);c.quadraticCurveTo(x+5,y-6,x,y-11);c.stroke()}
   })
   // The lines, with an arrow wherever they go.
   for(const [l,ink] of [[west,'#a4532f'],[east,'#2f6f86']] as const){
      const p={x:0,n:0,y:0},q={x:0,n:0,y:0};c.globalAlpha=night?1:.62
      for(const [w,s] of [[6.5,'#fbeccbd0'],[3,ink]] as const){c.strokeStyle=s;c.lineWidth=w;c.beginPath();for(let s0=0;s0<=l.long;s0+=1.5){l.at(s0,p);s0?c.lineTo(X(p.x),Y(p.n)):c.moveTo(X(p.x),Y(p.n))}c.closePath();c.stroke()}
      for(let s0=4;s0<l.long;s0+=13){l.at(s0,p);l.at(s0+.6,q);const a=Math.atan2(q.x-p.x,q.n-p.n),x=X(p.x),y=Y(p.n);c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#e0b04a';c.strokeStyle=umber;c.lineWidth=1.4;c.beginPath();c.arc(0,0,6.4,0,TAU);c.fill();c.stroke();c.fillStyle=umber;c.beginPath();c.moveTo(0,-4.4);c.lineTo(3.2,2.4);c.lineTo(-3.2,2.4);c.fill();c.restore()}
      c.globalAlpha=1
   }
   // The banana, as it lies in the wind just now, and what still holds it.
   for(const s of stays)if(!flags.has(s.id)){c.strokeStyle='#7a5432';c.lineWidth=2.2;c.setLineDash([5,4]);c.beginPath();c.moveTo(X(hub.x+s.u*Math.cos(angle)),Y(hub.n+s.u*Math.sin(angle)));c.lineTo(X(s.x),Y(s.n));c.stroke();c.setLineDash([]);dot(c,X(s.x),Y(s.n),6.5,umber);dot(c,X(s.x),Y(s.n),4.6,'#d9503a')}
   c.save();c.translate(X(hub.x),Y(hub.n));c.rotate(-angle);c.beginPath();for(let i=0;i<=24;i++){const u=mix(-tip,tip,i/24);c.lineTo(u*scale,-backWide(u)*scale*1.5)}for(let i=24;i>=0;i--){const u=mix(-tip,tip,i/24);c.lineTo(u*scale,backWide(u)*scale*1.5)}c.closePath();c.fillStyle='#f0c232';c.fill();c.strokeStyle=umber;c.lineWidth=2;c.stroke();c.restore();disc(c,hub.x,hub.n,1.9,'#c08a4c')
   // Where one starts the next shift.
   for(const [x,n] of [[53.4,-43.6],[56.2,-3.4],[hub.x+1,hub.n+.6],[tank.x-1.6,tank.n+1.4]] as const){const x_=X(x),y=Y(n);dot(c,x_,y,8.6,umber);c.fillStyle='#8fc3d6';c.beginPath();c.arc(x_,y,6.8,Math.PI/2,Math.PI*1.5);c.fill();c.fillStyle='#2b3a63';c.beginPath();c.arc(x_,y,6.8,-Math.PI/2,Math.PI/2);c.fill();dot(c,x_-2.8,y,2,'#f2c23e');dot(c,x_+2.8,y,1.6,'#f4ecd2')}
   const f='italic 17px Georgia, serif'
   words(c,'The clock',X(50),Y(-52),f);words(c,'The camp',X(51.5),Y(6.6),f);words(c,'The house of glass',X(18.4),Y(-23.8),f);words(c,'The pigeons',X(63),Y(20.4),f);words(c,'The night watch',X(75),Y(-26.8),f);words(c,'The water tank',X(101),Y(12),f);words(c,'The big banana',X(33),Y(11.4),f);words(c,'The whistle',X(84),Y(-58.6),f)
   words(c,'The western line',X(29),Y(64),f,'#a4532f');words(c,'The eastern line',X(86),Y(55),f,'#2f6f86')
   words(c,'The Rooftops',704,66,'bold 38px Georgia, serif');words(c,night?'Night shift: flowers, baskets, and everybody snores':'Day shift: warm air, and guards who are awake',704,96,'italic 18px Georgia, serif','#a4532f')
   rose(c,62,868);frame(c);void breath
}
