import {TAU,mix,rng} from '../../src/math'
import {boughs,puffs,rooms,type Bough} from '../stage/crown'
import {aloft} from '../stage/heartwood'
import {bees,boarded,eye,gangway,halfAt,knot,nest,pillars,stair,stands,standOf,stepAt,walk,wheels,windRoad} from '../stage/canopy'

// The crown of the great tree as a bird sees it. It hangs over its own isle
// and half of the others, so the chart keeps it thin enough to look through,
// and wherever the wind has opened it one looks all the way down.
type Ink=CanvasRenderingContext2D
type At=(q:number)=>number
const plum='#4b2a48',paper='#fff3e4',walked=new Set([4,8,1,7,9,3])
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function limb(c:Ink,b:Bough,to:number,X:At,Y:At,k:number,tints:[string,string,string]){
   const edge=(grow:number,share:number,slide:number)=>{
      c.beginPath()
      for(const side of [1,-1])for(let i=0;i<=24;i++){
         const s=to*(side>0?i:24-i)/24,o=b.at_(s),q=(o.r*share+grow)*side+slide*o.r
         const x=X(o.x+o.way[1]*q),y=Y(o.n-o.way[0]*q)
         i||side<0?c.lineTo(x,y):c.moveTo(x,y)
      }
      c.closePath()
   }
   edge(1.5/k,1,0);c.fillStyle=tints[0];c.fill()
   edge(0,1,0);c.fillStyle=tints[1];c.fill()
   edge(0,.42,-.22);c.fillStyle=tints[2];c.fill()
}
function swirl(c:Ink,x:number,y:number,awake:boolean){
   c.globalAlpha=awake?1:.5;c.lineWidth=2.1
   for(let k=0;k<3;k++){
      c.strokeStyle=k?'#ffffff':'#ffe9ea';c.beginPath()
      for(let i=0;i<=14;i++){const a=k*TAU/3+i*.24,r=2.2+i*.52,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;i?c.lineTo(px,py):c.moveTo(px,py)}
      c.stroke()
   }
   dot(c,x,y,3.1,awake?'#f19bb0':'#d9b6be');dot(c,x,y,1.3,'#ffe6a4');c.globalAlpha=1
}
export function drawCrown(c:Ink,flags:Set<string>,X:At,Y:At,k:number){
   const has=(id:string)=>flags.has(id),r=rng(311)
   // Its blossom on a sheet of its own, from the lowest heap to the highest.
   const sheet=document.createElement('canvas');sheet.width=sheet.height=930
   const p=sheet.getContext('2d')!,cloud=puffs().sort((a,b)=>a.at.y-b.at.y)
   boughs.forEach((b,i)=>{if(!walked.has(i))limb(p,b,b.length,X,Y,k,['#5b3c40','#7d5a50','#96705f'])})
   for(const o of cloud){
      const x=X(o.at.x),y=Y(-o.at.z),q=o.r*k*.86,high=(o.at.y-82)/44
      const shade=`rgb(${mix(172,214,high)},${mix(104,140,high)},${mix(128,156,high)})`,body=`rgb(${mix(214,240,high)},${mix(140,184,high)},${mix(156,186,high)})`,light=`rgb(${mix(236,252,high)},${mix(178,222,high)},${mix(182,212,high)})`
      // A heap is made of smaller ones, and each of those has its own light.
      for(let i=0;i<9;i++){const a=i*2.39996+o.r,f=i?.62:0,w=q*(i?.5:.74),u=x+Math.cos(a)*q*f,v=y+Math.sin(a)*q*f;dot(p,u+1.6,v+2.6,w,shade);dot(p,u,v,w,body);dot(p,u-w*.2,v-w*.26,w*.58,light)}
      for(let i=0;i<q*1.5;i++){const a=r(0,TAU),f=Math.sqrt(r(0,1))*1.04;dot(p,x+Math.cos(a)*q*f,y+Math.sin(a)*q*f,r(.8,1.8),i%3?light:shade)}
   }
   // The rooms of the wind.
   p.globalCompositeOperation='destination-out';p.lineCap='round'
   for(const [x0,n0,y0,r0,x1,n1,y1,r1] of rooms){
      if(Math.min(y0,y1)>118||Math.max(r0,r1)>12)continue
      for(const [grow,ink] of [[1.25,.18],[1,.34],[.74,.6]] as const){p.strokeStyle=`rgba(0,0,0,${ink})`;p.lineWidth=(r0+r1)*k*grow;p.beginPath();p.moveTo(X(x0),Y(n0));p.lineTo(X(x1)+.1,Y(n1));p.stroke()}
   }
   c.save()
   c.globalAlpha=.20;c.filter='brightness(.3)';c.drawImage(sheet,3,6);c.filter='none';c.globalAlpha=.86;c.drawImage(sheet,0,0);c.globalAlpha=1
   c.lineCap='round'
   // The boughs one walks on, their boards, and a line of dots along each.
   boughs.forEach((b,i)=>{
      if(!walked.has(i))return
      const {from,to}=walk[i],end=Math.min(b.length,to+3)
      limb(c,b,end,X,Y,k,['#43303a','#8a6049','#b08462'])
      if(i===3)return
      for(const o of boarded)if(o.bough===b)for(let s=o.from;s<=o.to;s+=1.5){
         const q=b.at_(s),h=halfAt(b,s)
         c.strokeStyle='#5b3c40';c.lineWidth=3.2;c.beginPath();c.moveTo(X(q.x+q.way[1]*h),Y(q.n-q.way[0]*h));c.lineTo(X(q.x-q.way[1]*h),Y(q.n+q.way[0]*h));c.stroke()
         c.strokeStyle='#e2bd92';c.lineWidth=2;c.stroke()
      }
      c.strokeStyle=paper;c.lineWidth=2.3;c.setLineDash([.5,5.4]);c.beginPath()
      for(let s=from;s<=to;s+=1.5){const q=b.at_(s);s===from?c.moveTo(X(q.x),Y(q.n)):c.lineTo(X(q.x),Y(q.n))}
      c.stroke();c.setLineDash([])
   })
   // Over the hole in the middle of it all lies the deck.
   {
      const a=X(aloft.x-aloft.w),b=Y(aloft.n+aloft.d),w=2*aloft.w*k,d=2*aloft.d*k
      c.fillStyle='#5b3c40';c.fillRect(a-1.5,b-1.5,w+3,d+3);c.fillStyle='#d9b184';c.fillRect(a,b,w,d)
      c.strokeStyle='#b98c68';c.lineWidth=.9;for(let i=1;i<9;i++){c.beginPath();c.moveTo(a,b+d*i/9);c.lineTo(a+w,b+d*i/9);c.stroke()}
      c.strokeStyle='#5b3c40';c.lineWidth=2*gangway.half*k+2;c.beginPath();c.moveTo(X(gangway.x),Y(gangway.n));c.lineTo(X(gangway.to.x),Y(gangway.to.n));c.stroke();c.strokeStyle='#e2bd92';c.lineWidth=2*gangway.half*k;c.setLineDash([1.5,1.4]);c.lineCap='butt';c.stroke();c.setLineDash([]);c.lineCap='round'
   }
   // The road of the wind, with its arrows.
   if(has('windRoad')){
      const pts=Array.from({length:61},(_,i)=>{const q=windRoad.getPointAt(i/60);return [X(q.x),Y(-q.z)] as const})
      const run=(tint:string,width:number)=>{c.strokeStyle=tint;c.lineWidth=width;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
      run('#c9879c66',13);run('#ffffffb8',8.6);run('#ffffff',2.4)
      for(let i=9;i<58;i+=11){const [x,y]=pts[i],[u,v]=pts[i+1],a=Math.atan2(v-y,u-x);c.strokeStyle='#d5788a';c.lineWidth=2.4;c.beginPath();c.moveTo(x-Math.cos(a-.7)*6,y-Math.sin(a-.7)*6);c.lineTo(x,y);c.lineTo(x-Math.cos(a+.7)*6,y-Math.sin(a+.7)*6);c.stroke()}
   }
   for(const o of stands){
      const x=X(o.x),y=Y(o.n),q=Math.max(6.2,o.r*k)
      dot(c,x+.8,y+1.6,q+1.6,'#4b2a4855');dot(c,x,y,q+1.5,'#5b3c40');dot(c,x,y,q,'#d9b184')
      c.strokeStyle='#b98c68';c.lineWidth=1;for(let i=-1;i<=1;i++){const h=Math.sqrt(q*q-(i*q*.5)**2);c.beginPath();c.moveTo(x-h,y+i*q*.5);c.lineTo(x+h,y+i*q*.5);c.stroke()}
   }
   if(has('parasol'))for(const o of pillars)swirl(c,X(o.x),Y(o.n),has(o.needs))
   // The knot with its eye, the red stair round it, and the nest on top.
   {
      const x=X(knot.x),y=Y(knot.n),q=knot.r*k
      dot(c,x+1.4,y+2.4,q+1.8,'#4b2a4866');dot(c,x,y,q+1.6,'#43303a');dot(c,x,y,q,'#7d5644');dot(c,x-q*.16,y-q*.2,q*.66,'#976e56')
      c.strokeStyle='#43303a';c.lineWidth=stair.half*2*k*.62+2.4;c.beginPath();for(let i=0;i<=40;i++){const p=stepAt(i/40);i?c.lineTo(X(p.x),Y(-p.z)):c.moveTo(X(p.x),Y(-p.z))}c.stroke()
      c.strokeStyle='#e2bd92';c.lineWidth-=2.4;c.stroke();c.strokeStyle='#c4485c';c.lineCap='butt';c.setLineDash([2.2,4.6]);c.stroke();c.setLineDash([]);c.lineCap='round'
      const [ex,ey]=[X(eye.at.x),Y(-eye.at.z)]
      if(has('sawEye')){dot(c,ex,ey,6.4,'#43303a');dot(c,ex,ey,5.1,'#fffaf0');dot(c,ex,ey,3.2,'#f0a040');dot(c,ex,ey,1.5,plum)}
      else{dot(c,ex,ey,6,'#43303a');dot(c,ex,ey,4.8,'#976e56');c.strokeStyle='#43303a';c.lineWidth=1.7;c.beginPath();c.arc(ex,ey-1.6,3.6,.35,Math.PI-.35);c.stroke()}
      const u=X(nest.x),v=Y(nest.n),w=nest.r*k
      dot(c,u,v,w+1.4,'#43303a')
      for(let i=0;i<26;i++){const a=i*TAU/26;c.strokeStyle=i%2?'#a9825f':'#7d5a44';c.lineWidth=2;c.beginPath();c.moveTo(u+Math.cos(a)*(w-1.6),v+Math.sin(a)*(w-1.6));c.lineTo(u+Math.cos(a+.4)*(w+2),v+Math.sin(a+.4)*(w+2));c.stroke()}
      dot(c,u,v,w-2.6,'#d9b184')
   }
   for(const o of wheels){
      const x=X(o.at.x),y=Y(-o.at.z),spun=has(o.id)
      dot(c,x,y,7.6,plum)
      for(let i=0;i<8;i++){c.fillStyle=i%2?paper:spun?'#c9423c':'#a08fa6';c.beginPath();c.moveTo(x,y);c.arc(x,y,6.2,i*TAU/8,(i+1)*TAU/8);c.fill()}
      dot(c,x,y,1.8,'#ffd98a')
   }
   if(has('dinnerBell'))for(const [x,n] of bees){const u=X(x),v=Y(n);dot(c,u,v,4.6,plum);dot(c,u,v,3.4,'#f4b63f');c.fillStyle=plum;c.fillRect(u-.8,v-3.2,1.7,6.4)}
   const lamp=(x:number,n:number,lit:boolean)=>{dot(c,X(x),Y(n),5.6,plum);dot(c,X(x),Y(n),4,lit?'#ffcf6a':'#cfc0c4')}
   const perch=standOf.get('perch')!
   lamp(perch.x-1.55,perch.n+.75,has('perchLight'));lamp(24,-7.1,has('eastLight'));lamp(nest.x+1.1,nest.n+1.7,has('light4'))
   c.restore()
}
