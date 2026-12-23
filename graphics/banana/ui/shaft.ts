import {TAU,fbm,mix,noise} from '../../src/math'
import type {V} from '../../src/math'
import {arm,crown,drip,eastEnd,eastLoft,flaps,inTower,ledgeA,northDeck,office,parcels,reception,ring,shelf,south,span,spine,steps,street,tower,tubes,westDeck,westLoft,type Label} from '../stage/tower'
import {cog,dot,frame,umber,words,type Ink} from './chart'

// The sorting tower, cut open like a doll's house: up on the paper is up in
// the tower, and east is on the right, as on every other map.
const scale=10.3,X=(east:number)=>262+(east-tower.x)*scale,Y=(high:number)=>886-(high-22)*scale
export const within=(at:V)=>inTower(at.x,-at.z,at.y,.4)
export const shaftPin=(at:V):[number,number]=>within(at)?[X(at.x),Y(at.y+.6)]:[X(tower.x1+2.6),Y(42.4)]
const tones:Record<Label,string>={0:'#c9a878',1:'#e3aa2c',2:'#c8503a',3:'#5f9440'}
function sign(c:Ink,m:Label,x:number,y:number,r:number,ink=tones[m]){
   c.save();c.translate(x,y);c.fillStyle=ink;c.strokeStyle=umber;c.lineWidth=1.2;c.beginPath()
   if(m===1){c.moveTo(-r,-r*.35);c.quadraticCurveTo(-r*.1,r*1.35,r,-r*.45);c.quadraticCurveTo(r*.1,r*.45,-r,-r*.35)}
   else if(m===2)for(let i=0;i<10;i++){const a=i/10*TAU,q=i%2?r*.48:r;c.lineTo(Math.sin(a)*q,-Math.cos(a)*q)}
   else if(m===3){c.moveTo(0,r);c.quadraticCurveTo(-r*1.05,r*.1,0,-r);c.quadraticCurveTo(r*1.05,r*.1,0,r)}
   else c.arc(0,0,r*.55,0,TAU)
   c.closePath();c.fill();c.stroke();if(m===3){c.beginPath();c.moveTo(0,r*1.3);c.lineTo(0,-r*.6);c.stroke()}
   c.restore()
}
export function drawShaft(canvas:HTMLCanvasElement,flags:Set<string>,label:Label){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!;c.lineCap=c.lineJoin='round';c.textAlign='center'
   const size=233,tile=document.createElement('canvas');tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){const f=fbm(i*.026,j*.026,4),g=.975+.05*noise(i*.9,j*.9),k=(i+j*size)*4;[mix(222,244,.5+f),mix(196,220,.5+f),mix(150,178,.5+f)].forEach((v,q)=>bits.data[k+q]=v*g);bits.data[k+3]=255}
   pen.putImageData(bits,0,0);c.imageSmoothingEnabled=true;c.drawImage(tile,0,0,930,930)
   const {x0,x1,foot,ceil,floor,top,peak,wall:W}=tower
   // The walls as they are painted: brick, cream, green, and a sky with stars.
   const band=(a:number,b:number,s:string)=>{c.fillStyle=s;c.fillRect(X(x0),Y(b),(x1-x0)*scale,(b-a)*scale)}
   band(foot-1,41,'#b98468');band(41,52,'#ecd9ae');band(52,63,'#b9c49a');band(63,ceil,'#6f8ea0');band(ceil,top,'#ead7ac')
   for(let i=0;i<34;i++)dot(c,X(mix(x0+.6,x1-.6,(i*.618)%1)),Y(mix(64,78,(i*.381)%1)),i%3?1.8:2.8,'#efc868')
   // Pigeonholes and windows.
   for(const m of [-12,-4,4,12])for(const [a,b,s] of [[42.4,48.4,'#9a704a'],[53.6,59,'#9a704a'],[64.6,74.2,'#f6e2a4']] as const){
      const x=X(tower.x+m),w=2.8*scale;c.fillStyle=s;c.beginPath();c.moveTo(x-w,Y(a));c.lineTo(x-w,Y(b));c.ellipse(x,Y(b),w,1.8*scale,0,Math.PI,TAU);c.lineTo(x+w,Y(a));c.closePath();c.globalAlpha=.62;c.fill();c.globalAlpha=1
      c.strokeStyle='#4a2f2240';c.lineWidth=1;for(let k=1;k<6;k++){c.beginPath();c.moveTo(x-w+2*w*k/6,Y(a));c.lineTo(x-w+2*w*k/6,Y(b));c.stroke()}for(let k=1;k<(b-a)/1.2;k++){c.beginPath();c.moveTo(x-w,Y(a+k*1.2));c.lineTo(x+w,Y(a+k*1.2));c.stroke()}
   }
   // A mountain of letters.
   c.fillStyle='#e2cf9f';c.strokeStyle=umber;c.lineWidth=1.4;c.beginPath();c.moveTo(X(x0),Y(foot-1));for(let i=0;i<=24;i++)c.lineTo(X(mix(x0,x1,i/24)),Y(foot+1.5*Math.abs(i/12-1)**5+.2*noise(i*.7,2)));c.lineTo(X(x1),Y(foot-1));c.closePath();c.fill();c.stroke()
   for(let i=0;i<40;i++){const x=X(mix(x0+.6,x1-.8,(i*.618)%1)),y=Y(foot-.3)-(i%3)*3;c.save();c.translate(x,y);c.rotate((i*1.7)%1-.5);c.fillStyle=['#fbf0d2','#efc3ad','#bcd0d4'][i%3];c.fillRect(-7,-4.5,14,9);c.strokeStyle='#6b432899';c.lineWidth=.9;c.strokeRect(-7,-4.5,14,9);c.beginPath();c.moveTo(-7,-4.5);c.lineTo(0,1);c.lineTo(7,-4.5);c.stroke();c.restore()}
   // Walls, roof and clock.
   c.fillStyle='#a4583c';c.strokeStyle=umber;c.lineWidth=2
   for(const [a,b] of [[x0-W,x0],[x1,x1+W]])for(const [l,h] of a>60?[[foot-2,41],[44.2,top]]:[[foot-2,top]]){c.fillRect(X(a),Y(h),(b-a)*scale,(h-l)*scale);c.strokeRect(X(a),Y(h),(b-a)*scale,(h-l)*scale)}
   c.fillStyle='#5b9685';c.beginPath();c.moveTo(X(x0-3),Y(top));c.quadraticCurveTo(X(tower.x-5),Y(top+3),X(tower.x),Y(Math.min(peak,104.8)));c.quadraticCurveTo(X(tower.x+5),Y(top+3),X(x1+3),Y(top));c.closePath();c.fill();c.stroke()
   dot(c,X(tower.x),Y(87.6),5.7*scale,umber);dot(c,X(tower.x),Y(87.6),5.3*scale,'#fff3d0');for(let i=0;i<12;i++){const g=i/12*TAU;c.strokeStyle=umber;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(X(tower.x)+Math.sin(g)*42,Y(87.6)-Math.cos(g)*42);c.lineTo(X(tower.x)+Math.sin(g)*49,Y(87.6)-Math.cos(g)*49);c.stroke()}
   for(const [g,l] of [[2*Math.PI/3,38],[Math.PI*22/18,26]]){c.lineWidth=4.5;c.beginPath();c.moveTo(X(tower.x),Y(87.6));c.lineTo(X(tower.x)+Math.sin(g)*l,Y(87.6)-Math.cos(g)*l);c.stroke()}
   // Tubes: a pale line with a dark rim.
   for(const t of tubes){const live=!t.needs||flags.has(t.needs);for(const [w,s] of [[11,live?'#4a2f22c0':'#4a2f2270'],[8,live?'#f3efe2':'#d8ccb4']] as const){c.strokeStyle=s;c.lineWidth=w;c.beginPath();t.line.forEach(([x,,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));c.stroke()}}
   // Lofts. What lies in the south is further away, and paler.
   const loft=(o:{x0:number;x1:number;y:number},s='#c08a4c',far=false)=>{c.globalAlpha=far?.72:1;c.fillStyle=s;c.strokeStyle=umber;c.lineWidth=1.5;const x=X(o.x0),w=(o.x1-o.x0)*scale;c.fillRect(x,Y(o.y),w,7);c.strokeRect(x,Y(o.y),w,7);c.globalAlpha=1}
   c.fillStyle='#8a9aa055';c.strokeStyle=umber;c.lineWidth=1.4;c.beginPath();c.roundRect(X(street.x0),Y(street.roof),(street.x1-street.x0)*scale,(street.roof-street.y)*scale,14);c.fill();c.stroke()
   loft({...street,y:street.y},'#6d6a62',true);loft({x0,x1:street.x0,y:street.y},'#c08a4c',true);loft(eastEnd);loft(arm)
   for(const f of flaps.filter(f=>f.id.startsWith('gate'))){c.fillStyle=tones[f.mark];c.fillRect(X(f.x)-3.5,Y(f.y+4.2),7,4.2*scale);c.strokeRect(X(f.x)-3.5,Y(f.y+4.2),7,4.2*scale)}
   // The chain of trays.
   const on=flags.has('spineOn');for(const k of [-1,1]){c.strokeStyle=on?'#7a5a24':'#7a5a2490';c.lineWidth=3;c.setLineDash([6,4]);c.beginPath();c.moveTo(X(spine.x+k*spine.off),Y(spine.low));c.lineTo(X(spine.x+k*spine.off),Y(spine.high));c.stroke()}c.setLineDash([])
   for(let y=spine.low+3;y<spine.high;y+=6.2){for(const k of [-1,1]){c.fillStyle=on?'#e0b04a':'#b99a6c';c.fillRect(X(spine.x+k*spine.off)-11,Y(y+(k>0?0:2.6)),22,5);c.strokeStyle=umber;c.lineWidth=1.1;c.strokeRect(X(spine.x+k*spine.off)-11,Y(y+(k>0?0:2.6)),22,5)}}
   for(const y of [spine.low,spine.high])cog(c,X(spine.x),Y(y),24,on?'#e0b04a':'#b99a6c')
   for(const o of [reception,westLoft,ledgeA,eastLoft,crown,shelf])loft(o)
   // The ring, seen a little from above.
   {const x=X(ring.x),y=Y(ring.y)+3;for(const [r,s] of [[ring.r1,umber],[ring.r1-.18,'#c9954f'],[ring.r0+.18,umber],[ring.r0,'#b9c49a']] as const){c.fillStyle=s;c.beginPath();c.ellipse(x,y,r*scale,r*scale*.17,0,0,TAU);c.fill()}
      for(const o of [westDeck,northDeck,south]){c.strokeStyle='#b8862f';c.lineWidth=1.4;const w=(o.x1-o.x0)*scale,a=o===south?.6:1;c.globalAlpha=a;for(let k=0;k<=8;k++){c.beginPath();c.moveTo(X(o.x0)+w*k/8,Y(o.y));c.lineTo(X(o.x0)+w*k/8,Y(o.y+3.2));c.stroke()}c.beginPath();c.moveTo(X(o.x0),Y(o.y+3.2));c.quadraticCurveTo(X((o.x0+o.x1)/2),Y(o.y+5),X(o.x1),Y(o.y+3.2));c.stroke();c.globalAlpha=1}}
   // Presents, shut or folded out.
   for(const p of parcels){const open=flags.has(p.id),x=X(p.x),y=Y(p.y),s='#'+p.ribbon.toString(16).padStart(6,'0');c.strokeStyle='#8a6a3c';c.lineWidth=1.2;c.beginPath();c.moveTo(x-12,y);c.lineTo(x,y-46);c.lineTo(x+12,y);c.stroke();c.strokeStyle=umber;c.lineWidth=1.3;c.fillStyle='#cfa56c'
      if(open){c.fillRect(x-34,y-2,68,5);c.strokeRect(x-34,y-2,68,5);c.fillStyle=s;c.fillRect(x-4,y-2,8,5)}else{c.fillRect(x-13,y-26,26,26);c.strokeRect(x-13,y-26,26,26);c.fillStyle=s;c.fillRect(x-3,y-26,6,26);c.beginPath();c.ellipse(x-6,y-30,6,4,.5,0,TAU);c.ellipse(x+6,y-30,6,4,-.5,0,TAU);c.fill()}}
   c.fillStyle='#8a4a34';c.strokeStyle=umber;c.lineWidth=1.5;c.fillRect(X(office.x0),Y(office.top),(office.x1-office.x0)*scale,(office.top-office.y)*scale);c.strokeRect(X(office.x0),Y(office.top),(office.x1-office.x0)*scale,(office.top-office.y)*scale);c.fillStyle='#f4c66a';c.fillRect(X(56),Y(28.4),20,24)
   c.fillStyle='#7fb6bd';c.strokeStyle='#4a7f88';for(let k=0;k<4;k++){c.beginPath();c.ellipse(X(drip.x),Y(28.4+k*2.6),2.4,4.4,0,0,TAU);c.fill()}
   c.fillStyle='#b9a47c';c.strokeStyle=umber;c.fillRect(X(x0),Y(floor),(x1-x0)*scale,scale);c.strokeRect(X(x0),Y(floor),(x1-x0)*scale,scale);c.strokeStyle='#7a5432';c.lineWidth=6;c.beginPath();c.moveTo(X(steps.x-.6),Y(shelf.y));c.lineTo(X(steps.x+1),Y(floor));c.stroke()
   // The bridge comes in from the north. On this paper that is towards us.
   c.fillStyle='#c08a4c';c.strokeStyle=umber;c.lineWidth=1.6;c.fillRect(X(x1+W),Y(41),66,8);c.strokeRect(X(x1+W),Y(41),66,8);void span
   // The three valves.
   for(const [id,x,y] of [['airA',65.1,ledgeA.y],['airB',52.2,south.y],['airC',65.1,eastEnd.y]] as const){const o=flags.has(id);dot(c,X(x),Y(y+1.1),10,umber);dot(c,X(x),Y(y+1.1),7.6,o?'#8fd08a':'#d9503a')}
   const f='italic 17px Georgia, serif',put=(t:string,x:number,y:number)=>{c.textAlign='left';words(c,t,x,y,f);c.textAlign='center'},right=X(x1+W)+16
   words(c,'The letters',X(43),Y(31.4),f);words(c,'Reception',X(43),Y(42.2)+1,f)
   put('Over the bridge to the hall',right,Y(39.2)+12);put('Dead letters',right,Y(28.6));put('First valve',right,Y(48));put('The walking stamps',right,Y(52.6));put('Third valve',right,Y(58.6));put('The stamping street',right,Y(61.4));put('The trays end here',right,Y(70.4));put('Up to the clock',right,Y(77.4))
   // ------------------------------------------------- and how it all works
   {
      const x=606,y=222;c.fillStyle='#fbeccbb0';c.strokeStyle='#6f4a3088';c.lineWidth=1.5;c.beginPath();c.roundRect(x,y,288,252,12);c.fill();c.stroke()
      words(c,'Where the labels go',x+144,y+36,'bold 22px Georgia, serif')
      ;([[1,'West: the presents'],[2,'East: the walking stamps'],[3,'South: the street']] as const).forEach(([m,t],i)=>{const yy=y+78+i*46,dim=m===3&&!flags.has('airB');c.globalAlpha=dim?.5:1;sign(c,m,x+34,yy,15);c.textAlign='left';words(c,t,x+62,yy+6,'italic 19px Georgia, serif');c.textAlign='center';c.globalAlpha=1})
      const t=['We wear no label','We wear a banana','We wear a star','We wear a leaf'][label];words(c,t,x+144,y+226,'bold 18px Georgia, serif','#a4532f')
   }
   words(c,'The Sorting Tower',718,122,'bold 38px Georgia, serif');words(c,'of the Banana Factory',718,156,'italic 20px Georgia, serif','#a4532f')
   frame(c)
}
