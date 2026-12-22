import {TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {carpet} from '../stage/court'
import type {Isle} from '../stage/isles'
import {trees} from '../stage/sakura'
import {aloftHere,bells,belfry,court,crane,forecourt,grand,landing,pairs,roost,steps,terraces,tier,walls} from '../stage/terraces'

// The King's Terraces hang one above the other, so the chart looks at them
// from the side: right is east, and up is up.
const left=670,right=905,top=54,foot=280,scale=2.88,west=48.6,floor=95.6
const px=(x:number)=>left+4+(x-west)*scale,py=(y:number)=>foot-(y-floor)*scale
export const heading=[(left+right)/2,top-13] as const
// The end of the stair, for the badge of this chapter.
export const ending=[px(forecourt.x)-13,py(forecourt.y)+43] as const
// The last badge, and its name in the bit of sky beside the court.
export const summit={badge:[px(court.x)-55,py(court.y)+3],name:[px(court.x)-113,py(court.y)-8]} as const
type Ink=CanvasRenderingContext2D
const plum='#4b2a48',paper='#fff3e4'
export function upThere(x:number,n:number,y:number):[number,number]|undefined{
   if(!aloftHere(x,n,y))return
   return [clamp(px(x),left+8,right-8),clamp(py(y+1),top+9,foot-9)]
}
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
// A plate with its corners notched, like the screens in a ballroom.
function frame(c:Ink,pad:number){
   const a=left-pad,b=right+pad,t=top-pad,f=foot+pad,q=17
   c.beginPath();c.moveTo(a+q,t);c.lineTo(b-q,t);c.arc(b,t,q,Math.PI,Math.PI/2,true);c.lineTo(b,f-q);c.arc(b,f,q,-Math.PI/2,Math.PI,true);c.lineTo(a+q,f);c.arc(a,f,q,0,-Math.PI/2,true);c.lineTo(a,t+q);c.arc(a,t,q,Math.PI/2,0,true);c.closePath()
}
function rock(c:Ink,s:Isle){
   const r=rng(s.seed*97+3),x=px(s.x),y=py(s.y),w=s.w*scale,deep=Math.min(s.tail*.86,s.w*1.45)*scale,many=Math.max(5,Math.round(w/4.2))
   // Teeth below, each with a lit side and a dark one.
   const line=Array.from({length:many*2+1},(_,i)=>{const f=i/many-1,d=deep*Math.max(.12,(1-Math.abs(f)**1.5))*(i%2?1:.72)*r(.86,1.08);return [x+f*w*.96,y+d] as const})
   c.fillStyle='#4f414c';c.beginPath();c.moveTo(x-w,y);for(const [a,b] of line)c.lineTo(a,b);c.lineTo(x+w,y);c.closePath();c.fill()
   for(let i=1;i<line.length-1;i+=2){const [a0]=line[i-1],[a1,b1]=line[i],[a2]=line[i+1];c.fillStyle='#8a7370';c.beginPath();c.moveTo(a0,y);c.lineTo(a1,b1-2);c.lineTo(a1+.8,y);c.closePath();c.fill();c.fillStyle='#67545a';c.beginPath();c.moveTo(a1+.8,y);c.lineTo(a1,b1-2);c.lineTo(a2,y);c.closePath();c.fill()}
   c.fillStyle='#6d7540';c.beginPath();c.ellipse(x,y+1.4,w+1.6,3.6,0,0,TAU);c.fill()
   for(let i=0;i<many*1.6;i++){const a=x+r(-1,1)*w*.97;c.strokeStyle='#7c8446';c.lineWidth=1.3;c.beginPath();c.moveTo(a,y+2);c.lineTo(a,y+r(4,8));c.stroke()}
   c.fillStyle='#a9ac5c';c.beginPath();c.ellipse(x,y,w+.6,2.9,0,0,TAU);c.fill()
   for(let i=0;i<w*.5;i++)dot(c,x+r(-.8,.8)*w,y+r(-1.4,1.4),.8,i%2?'#f3bcc0':'#e59aa6')
}
export function drawHeights(c:Ink,flags:Set<string>,completed:number){
   const has=(id:string)=>flags.has(id)
   c.save()
   c.translate(2,4);frame(c,7);c.fillStyle='#4b2a4855';c.fill();c.translate(-2,-4)
   frame(c,5);c.fillStyle=paper;c.fill();frame(c,1);c.fillStyle=plum;c.fill()
   frame(c,0);c.clip()
   const w=right-left,h=foot-top,shot=document.createElement('canvas');shot.width=w;shot.height=h
   const pen=shot.getContext('2d')!,bits=pen.createImageData(w,h)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const v=j/h,k=4*(i+j*w),swirl=noise(i*.031+4,j*.058)+.5*noise(i*.083,j*.13),bank=smooth(.78,1.06,swirl+.34*v-.10),grain=.985+.03*noise(i*.9,j*.9)
      const sky=[mix(152,240,v**.8),mix(168,206,v**.8),mix(208,204,v**.8)],cloud=[mix(236,252,1-v),mix(214,236,1-v),mix(214,228,1-v)]
      for(let q=0;q<3;q++)bits.data[k+q]=clamp(mix(sky[q],cloud[q],bank*.82)*grain,0,255)
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0);c.drawImage(shot,left,top)
   c.lineCap=c.lineJoin='round'
   const wood=(o:typeof trees[number])=>{const x=px(o.x),y=py(o.y),t=o.tall*scale*.92;c.strokeStyle='#5b3c40';c.lineWidth=Math.max(1.5,t*.09);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+t*.10,y-t*.3,x,y-t*.56);c.stroke()
      for(const [a,b,q] of [[-.36,.60,.24],[.36,.62,.24],[-.12,.82,.28],[.18,.78,.25],[0,.62,.26]])dot(c,x+a*t+.8,y-b*t+1.4,q*t,'#b06f82')
      for(const [a,b,q] of [[-.36,.60,.24],[.36,.62,.24],[-.12,.82,.28],[.18,.78,.25],[0,.62,.26]]){dot(c,x+a*t,y-b*t,q*t,'#e8a0ae');dot(c,x+a*t-q*t*.2,y-b*t-q*t*.28,q*t*.58,'#f8d0cf')}}
   const lane=(pts:(readonly [number,number])[],dash:number[]=[1,5])=>{for(const [tint,width] of [['#5b3a42b0',5],[paper,2.6]] as const){c.strokeStyle=tint;c.lineWidth=width;c.setLineDash(dash.length&&tint===paper?dash:dash.length?[1,1e6]:[]);c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(px(x),py(y)):c.moveTo(px(x),py(y)));c.stroke()}c.setLineDash([])}
   // Whatever is further north lies behind.
   for(const s of [...terraces].sort((a,b)=>b.n-a.n)){
      for(const o of trees)if(Math.abs(o.y-s.y)<4&&Math.hypot((o.x-s.x)/s.w,(o.n-s.n)/s.d)<1.1&&o.n>s.n)wood(o)
      rock(c,s)
      if(s===court){
         const x=px(s.x),y=py(s.y);c.strokeStyle='#8f3f36';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-33);c.stroke()
         // Open for good, once there is dancing under it again.
         if(has('king')){
            const wide=29,rim=y-23.5,crest=y-33
            for(let i=0;i<8;i++){const a=wide*Math.sin((i/8-.5)*Math.PI),b=wide*Math.sin(((i+1)/8-.5)*Math.PI);c.fillStyle=i%2?'#f6dcc4':'#e99aa6';c.beginPath();c.moveTo(x,crest);c.quadraticCurveTo(x+a*.55,crest+2.2,x+a,rim);c.quadraticCurveTo(x+(a+b)/2,rim-1.6,x+b,rim);c.quadraticCurveTo(x+b*.55,crest+2.2,x,crest);c.closePath();c.fill()}
            c.strokeStyle='#c4485c';c.lineWidth=1.6;c.beginPath();c.moveTo(x-wide,rim);c.quadraticCurveTo(x,rim-1.4,x+wide,rim);c.stroke()
            for(const f of [-.98,-.6,-.2,.2,.6,.98])dot(c,x+wide*f,rim+3.4,1.5,'#ffcf6a')
         }else for(let i=0;i<6;i++){const a=(i/6-.5)*15,b=((i+1)/6-.5)*15;c.fillStyle=i%2?'#f6dcc4':'#e99aa6';c.beginPath();c.moveTo(x,y-31);c.lineTo(x+a,y-1.5);c.lineTo(x+b,y-1.5);c.closePath();c.fill()}
         if(!has('king')){c.strokeStyle='#c4485c';c.lineWidth=2;c.beginPath();c.moveTo(x-7.4,y-2);c.lineTo(x+7.4,y-2);c.stroke()}dot(c,x,y-33.6,1.8,'#e0ab52')
      }
      if(s===belfry){
         const a=px(walls[1].b[0]),b=px(walls[0].a[0]),y=py(s.y);c.fillStyle='#8f3f36';c.fillRect(a-1,y-15,2.2,15);c.fillRect(b-1.4,y-10,2.2,10)
         c.fillStyle='#e6d3bb';c.beginPath();c.moveTo(a,y);c.lineTo(a,y-12);c.lineTo(a+8,y-15);c.lineTo(a+15,y-13);c.lineTo(b-5,y-9);c.lineTo(b,y-8);c.lineTo(b,y);c.closePath();c.fill()
         c.fillStyle='#4f6076';c.beginPath();c.moveTo(a-4,y-15);c.quadraticCurveTo(a+4,y-19,a+7,y-22);c.lineTo(a+14,y-21);c.quadraticCurveTo(a+15,y-17,a+18,y-15.4);c.closePath();c.fill()
      }
      if(s===forecourt){const x=px(120.2),y=py(s.y);
         // Paper doors with a tune on them, or the carpet that lay behind.
         if(has('songGate')){for(const [tint,wide] of [['#5b2a35',4.6],['#c4485c',2.8]] as const){c.strokeStyle=tint;c.lineWidth=wide;c.beginPath();for(let i=0;i<=16;i++){const p=carpet.at(carpet.length*i/16);if(i)c.lineTo(px(p.x),py(p.y));else c.moveTo(px(p.x),py(p.y))}c.stroke()}}
         else{c.fillStyle='#fff3e4';c.fillRect(x-5.6,y-9.4,11.2,9.4);c.strokeStyle='#b8503f';c.lineWidth=.8;for(const q of [-2.8,0,2.8]){c.beginPath();c.moveTo(x+q,y-9);c.lineTo(x+q,y);c.stroke()}}
         c.strokeStyle='#b8503f';c.lineWidth=2;c.beginPath();c.moveTo(x-6,y);c.lineTo(x-5.4,y-13);c.moveTo(x+6,y);c.lineTo(x+5.4,y-13);c.moveTo(x-8.5,y-10);c.lineTo(x+8.5,y-10);c.stroke();c.strokeStyle='#3c3540';c.lineWidth=2.6;c.beginPath();c.moveTo(x-10,y-15);c.quadraticCurveTo(x,y-12.6,x+10,y-15);c.stroke()}
      for(const o of trees)if(Math.abs(o.y-s.y)<4&&Math.hypot((o.x-s.x)/s.w,(o.n-s.n)/s.d)<1.1&&o.n<=s.n)wood(o)
   }
   // The stones that dance, two by two.
   for(const o of pairs)for(const [k,tint] of [[-1,'#f0a0b0'],[1,'#f2c46e']] as const){const x=px(o.at.x)+k*3.6,y=py(o.at.y)-k*3;c.fillStyle='#4f414c';c.beginPath();c.moveTo(x-4.4,y);c.lineTo(x,y+5);c.lineTo(x+4.4,y);c.fill();c.fillStyle=tint;c.beginPath();c.ellipse(x,y,4.8,1.9,0,0,TAU);c.fill()}
   // The great crane in her bed.
   {
      const x=px(crane.x),y=py(roost.y)-1.4,up=has('crane')
      c.fillStyle='#b08c55';c.beginPath();c.ellipse(x,y,11,3,0,0,TAU);c.fill()
      c.fillStyle='#fffaf4';c.beginPath();c.ellipse(x+1,y-4,8.4,4.4,0,0,TAU);c.fill()
      c.fillStyle='#322d3c';c.beginPath();c.moveTo(x+2,y-7.4);c.quadraticCurveTo(x+10,y-6,x+13,y-1.4);c.quadraticCurveTo(x+7,y-.6,x+3,y-3.4);c.closePath();c.fill()
      c.strokeStyle='#fffaf4';c.lineWidth=2.6;c.beginPath();c.moveTo(x-5,y-5);if(up)c.bezierCurveTo(x-10,y-11,x-3,y-14,x-7,y-20);else c.bezierCurveTo(x-8,y-15,x-13,y-14,x-13.6,y-6);c.stroke()
      const [hx,hy]=up?[x-7.4,y-20.4]:[x-13.8,y-5];dot(c,hx,hy,2.4,'#322d3c');dot(c,hx+.4,hy-1.6,1.5,'#c4382e');c.strokeStyle='#8a7a4e';c.lineWidth=1.5;c.beginPath();c.moveTo(hx-2,hy+.4);c.lineTo(hx-7,hy+(up?.8:4));c.stroke()
   }
   // Up the grand stair, as far as it has been called.
   const flight=Array.from({length:25},(_,i)=>{const p=grand.at(grand.length*i/24);return [p.x,p.y] as const})
   if(has('grandStair')){lane(flight,[]);c.fillStyle='#8c7d78';c.beginPath();c.ellipse(px(landing.x),py(landing.y),7,2,0,0,TAU);c.fill()}
   else for(let i=0;i<flight.length;i+=2){const [x,y]=flight[i],a=i*2.4;c.save();c.translate(px(x)+4*Math.sin(a),py(y)+5*Math.cos(a*1.3));c.rotate(.5*Math.sin(a*2));c.fillStyle='#a8938a';c.fillRect(-3.4,-1.2,6.8,2.6);c.restore()}
   {c.fillStyle='#4f414c';c.beginPath();c.moveTo(px(tier.x)-6,py(tier.y));c.lineTo(px(tier.x),py(tier.y)+9);c.lineTo(px(tier.x)+6,py(tier.y));c.fill();c.fillStyle='#a9ac5c';c.beginPath();c.ellipse(px(tier.x),py(tier.y),6.4,2,0,0,TAU);c.fill()}
   bells.forEach((o,i)=>{const x=px(o.at.x),y=py(o.at.y)+(i?0:1),s=3+1.6*o.size,rung=has('grandStair');c.strokeStyle='#4f414c';c.lineWidth=1;c.beginPath();c.moveTo(x,y-s*2.2);c.lineTo(x,y-s);c.stroke();dot(c,x,y,s+1.4,plum);dot(c,x,y,s,rung?'#ffd98a':'#dfe6ee');dot(c,x,y+s*.45,1,plum)})
   for(const [id,x,s] of [['stepsLight',57.2,steps],['bellLight',86.2,belfry],['light5',123.2,forecourt]] as const){const a=px(x),b=py(s.y)-6;dot(c,a,b,4.8,plum);dot(c,a,b,3.4,has(id)||id==='light5'&&completed>4?'#ffcf6a':'#cfc0c4')}
   c.restore()
}
