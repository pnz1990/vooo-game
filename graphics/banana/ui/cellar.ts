import {TAU,fbm,mix,noise} from '../../src/math'
import type {V} from '../../src/math'
import {anchors,alley,bodies,cave,chamber,cradle,deepIn,eastEnd,gantryY,hall,isle,knot,ledge,lobby,northBank,pit,plates,rafts,raftHalf,shore,far,side,sluice,southBank,southEnd,tide,tunnel,westEnd,yard,towers} from '../stage/plan'
import {cog,dot,frame,paper,rose,shut,umber,words,type Ink} from './chart'

// The plan of the cellar, on the back of the other one: the lake in the
// middle, the way over the ground in dashes, and the walk under the ceiling
// as a thin line. In a corner is where one came from.
const scale=8.9,small=2.15
const X=(east:number)=>84+(east-cave.x0)*scale,Y=(north:number)=>856-(north+29.6)*scale
const up=(x:number,n:number):[number,number]=>[60+(x+2)*small,292-(n+31)*small]
// Where something is on this side of the paper.
export const below=(at:V)=>deepIn(at.x,-at.z,at.y+.5)||at.x>pit.x0-1&&at.x<pit.x1+1&&-at.z<pit.n1+1&&at.y<8
export const cellarPin=(at:V):[number,number]=>below(at)?[X(at.x),Y(-at.z)]:up(at.x,-at.z)
const rect=(c:Ink,b:{x0:number;x1:number;n0:number;n1:number},fill:string,line=umber,wide=1.6)=>{const x=X(b.x0),y=Y(b.n1),w=(b.x1-b.x0)*scale,h=(b.n1-b.n0)*scale;c.fillStyle=fill;c.fillRect(x,y,w,h);if(wide){c.strokeStyle=line;c.lineWidth=wide;c.strokeRect(x,y,w,h)}}
export function drawCellar(canvas:HTMLCanvasElement,flags:Set<string>,completed:number){
   canvas.width=canvas.height=930
   const c=canvas.getContext('2d')!;c.lineCap=c.lineJoin='round';c.textAlign='center'
   const size=233,tile=document.createElement('canvas');tile.width=tile.height=size
   const pen=tile.getContext('2d')!,bits=pen.createImageData(size,size)
   for(let j=0;j<size;j++)for(let i=0;i<size;i++){const f=fbm(i*.026,j*.026,4),g=.975+.05*noise(i*.9,j*.9),k=(i+j*size)*4;[mix(196,224,.5+f),mix(166,194,.5+f),mix(128,156,.5+f)].forEach((v,q)=>bits.data[k+q]=v*g);bits.data[k+3]=255}
   pen.putImageData(bits,0,0);c.imageSmoothingEnabled=true;c.drawImage(tile,0,0,930,930)
   // The lake, with its folds.
   rect(c,cave,'#e2a637',umber,0)
   c.save();c.beginPath();c.rect(X(cave.x0),Y(cave.n1),(cave.x1-cave.x0)*scale,(cave.n1-cave.n0)*scale);c.clip()
   for(let k=0;k<17;k++){c.strokeStyle=k%2?'#f3cd6c80':'#b9771d55';c.lineWidth=k%2?3:5;c.beginPath();for(let x=cave.x0;x<=cave.x1;x+=1.2){const n=cave.n0+k*2.4+1.7*noise(x*.11,k*3.1)+.5*Math.sin(x*.4+k);x===cave.x0?c.moveTo(X(x),Y(n)):c.lineTo(X(x),Y(n))}c.stroke()}
   // What lies on its ground.
   c.setLineDash([7,6]);for(const b of bodies.filter(b=>b.id==='causeway')){c.fillStyle='#8a5f2c55';c.fillRect(X(b.x0),Y(b.n1),(b.x1-b.x0)*scale,(b.n1-b.n0)*scale);c.strokeStyle='#6b4318a0';c.lineWidth=1.6;c.strokeRect(X(b.x0),Y(b.n1),(b.x1-b.x0)*scale,(b.n1-b.n0)*scale)}
   c.setLineDash([]);c.restore()
   const stone='#efd9aa',iron='#7c6a5c'
   for(const b of [southBank,{x0:27,x1:southBank.x0,n0:cave.n0,n1:-5},{x0:cave.x0,x1:27,n0:cave.n0,n1:.8},isle,northBank,far,shore])rect(c,b,stone)
   rect(c,ledge,'#cbb48c');rect(c,{x0:southBank.x1,x1:70,n0:-5.9,n1:-3.3},'#b99a6c')
   for(let k=0;k<9;k++){c.strokeStyle='#4a2f2280';c.lineWidth=1.4;c.beginPath();c.moveTo(X(58.8+k*1.25),Y(-5.9));c.lineTo(X(58.8+k*1.25),Y(-3.3));c.stroke()}
   for(const o of rafts){const loose=flags.has(o.id);rect(c,{x0:o.x-raftHalf,x1:o.x+raftHalf,n0:o.n-raftHalf,n1:o.n+raftHalf},loose?'#c98f4c':'#c98f4c66',loose?umber:'#6b431880',1.8);for(let k=1;k<5;k++){c.strokeStyle=loose?'#6b4318':'#6b431855';c.lineWidth=1.2;c.beginPath();c.moveTo(X(o.x-raftHalf),Y(o.n-raftHalf+k*raftHalf*.4));c.lineTo(X(o.x+raftHalf),Y(o.n-raftHalf+k*raftHalf*.4));c.stroke()}}
   // The first rooms, the chamber and the tunnel.
   for(const b of [lobby,{x0:47,x1:53,n0:lobby.n1,n1:cave.n0},{x0:lobby.x1,x1:chamber.x0,n0:side.n0,n1:side.n1},{...chamber,x1:chamber.brink},{x0:tunnel.x0,x1:tunnel.x1,n0:tunnel.n0,n1:tunnel.n1},{x0:tunnel.east,x1:tunnel.x1,n0:tunnel.n1-.2,n1:cave.n0}])rect(c,b,stone,umber,0)
   rect(c,{...chamber,x0:chamber.brink},'#e2a637',umber,0);if(flags.has('tunnel'))rect(c,{x0:chamber.brink,x1:chamber.x1,n0:tunnel.n0+.3,n1:tunnel.n1-.3},'#c98f4c')
   rect(c,pit,'#6d4a36');c.strokeStyle='#d8b480';c.lineWidth=2;c.beginPath();c.moveTo(X(pit.x0),Y(pit.n0));c.lineTo(X(pit.x1),Y(pit.n1));c.moveTo(X(pit.x1),Y(pit.n0));c.lineTo(X(pit.x0),Y(pit.n1));c.stroke()
   // Walls.
   c.strokeStyle=umber;c.lineWidth=6;c.lineCap='butt'
   const line=(...p:[number,number][])=>{c.beginPath();p.forEach(([x,n],i)=>i?c.lineTo(X(x),Y(n)):c.moveTo(X(x),Y(n)));c.stroke()}
   line([47,cave.n0],[cave.x0,cave.n0],[cave.x0,sluice.n0]);line([cave.x0,sluice.n1],[cave.x0,cave.n1],[cave.x1,cave.n1],[cave.x1,cave.n0],[tunnel.x1,cave.n0],[tunnel.x1,tunnel.n0],[tunnel.x0,tunnel.n0],[chamber.x1,chamber.n0],[chamber.x0,chamber.n0],[chamber.x0,side.n0],[lobby.x1,side.n0],[lobby.x1,lobby.n0],[pit.x1,lobby.n0]);line([pit.x0,lobby.n0],[lobby.x0,lobby.n0],[lobby.x0,lobby.n1],[47,lobby.n1],[47,cave.n0])
   line([53,cave.n0],[tunnel.east,cave.n0],[tunnel.east,tunnel.n1],[chamber.x1,tunnel.n1],[chamber.x1,chamber.n1],[chamber.x0,chamber.n1],[chamber.x0,side.n1],[lobby.x1,side.n1],[lobby.x1,lobby.n1],[53,lobby.n1],[53,cave.n0])
   // The walk under the ceiling hangs over everything.
   c.globalAlpha=.80;for(const b of bodies.filter(b=>b.look==='steel'&&b.y1===gantryY))rect(c,b,iron,umber,0);c.globalAlpha=1
   for(const b of [westEnd,alley,{x0:66,x1:84,n0:21.6,n1:cave.n1},eastEnd,southEnd,{x0:84,x1:eastEnd.x0,n0:23.4,n1:25.6}]){c.strokeStyle='#33241c90';c.lineWidth=1.2;c.strokeRect(X(b.x0),Y(b.n1),(b.x1-b.x0)*scale,(b.n1-b.n0)*scale)}
   rect(c,{x0:cradle.x0,x1:cradle.x1,n0:cradle.n0,n1:cradle.n1},'#c98f4c');for(const o of plates)if(flags.has(o.id))rect(c,{x0:o.x-1.35,x1:o.x+1.35,n0:o.n-1.35,n1:o.n+1.35},'#9d8a78',umber,1.4);for(const x of alley.vats)dot(c,X(x),Y((alley.n0+alley.n1)/2),7,'#c4713f')
   // The three thick roots, as long as they hold.
   const held=anchors.filter(o=>!flags.has(o.id))
   for(const o of held)for(const [w,s] of [[8,'#2f3d1c'],[4.6,'#7d9c3f']] as const){c.strokeStyle=s;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(X(knot.x),Y(knot.n));c.quadraticCurveTo(X((knot.x+o.x)/2),Y((knot.n+o.n)/2+(o.n>10?3:-1.5)),X(o.x),Y(o.n));c.stroke()}
   for(const o of anchors){const free=flags.has(o.id);dot(c,X(o.x),Y(o.n),9,umber);dot(c,X(o.x),Y(o.n),6.6,free?'#f0a9b8':'#7d9c3f')}
   if(!flags.has('wheelF'))cog(c,X(knot.x),Y(knot.n),14,'#8fa39a');else for(let k=0;k<5;k++)dot(c,X(knot.x)+11*Math.cos(k*TAU/5),Y(knot.n)+11*Math.sin(k*TAU/5),6.5,'#f0a9b8')
   for(const [x,n] of [[70.5,-18.5]])for(let k=0;k<5;k++)dot(c,X(x)+8*Math.cos(k*TAU/5),Y(n)+8*Math.sin(k*TAU/5),5,flags.has('sword')?'#f0a9b8':'#7d9c3f')
   // The sluice, with its wheel.
   c.strokeStyle='#b23a26';c.lineWidth=5;c.beginPath();c.moveTo(X(cave.x0+.6),Y(sluice.n0));c.lineTo(X(cave.x0+.6),Y(sluice.n1));c.stroke();dot(c,X(24.9),Y(-6.2),8,umber);dot(c,X(24.9),Y(-6.2),5.6,'#b23a26')
   // ---------------------------------------------------- where one came from
   {
      const box=(b:{x0:number;x1:number;n0:number;n1:number},fill:string)=>{const [x,y]=up(b.x0,b.n1);c.fillStyle=fill;c.fillRect(x,y,(b.x1-b.x0)*small,(b.n1-b.n0)*small);c.strokeStyle=umber;c.lineWidth=1.3;c.strokeRect(x,y,(b.x1-b.x0)*small,(b.n1-b.n0)*small)}
      c.fillStyle='#fbeccb90';c.fillRect(42,34,290,272);c.strokeStyle='#6f4a3088';c.lineWidth=1.4;c.strokeRect(42,34,290,272)
      box({x0:0,x1:hall.x1,n0:-hall.n,n1:hall.n},'#d8b480');box({x0:2,x1:44,n0:hall.n+1,n1:42},stone);box(yard,stone);for(const t of Object.values(towers))box(t,stone)
      box(pit,'#6d4a36');words(c,'Up in the hall',up(56,0)[0],up(0,-8)[1],'italic 17px Georgia, serif')
   }
   const f='italic 17px Georgia, serif'
   words(c,'The first room',X(50),Y(-15.4),f);words(c,'The Root Chamber',X(71.4),Y(-24.6),f);words(c,'The island',X(45.8),Y(16),f);words(c,'The basket',X(75),Y(19.4),f);words(c,'The far shore',X(99.4),Y(-3),f);words(c,'The big gate',X(29),Y(10.4),f)
   words(c,'The Underworks',664,120,'bold 38px Georgia, serif');words(c,'under the Banana Factory',664,152,'italic 20px Georgia, serif','#a4532f')
   void completed;void shut;void paper;void tide
   rose(c,842,250);frame(c)
}
