import {upDoor} from './tower'
import * as T from 'three'
import {V,TAU,mix} from '../../src/math'
import type {Fields} from '../../src/render/field'
import type {Paints} from '../../src/render/factory'
import {Smith,at,brick,copper,dark,iron,ink,steel,stone} from './smith'
import {skylight} from './roofs'
import {quoins} from '../../src/environment/decks'
import {halfColumn,jamb as stones,voussoirs} from '../../src/environment/walls'
import {plaster} from '../../src/render/plaster'
import {door,eavesAt,gable,hall,mouth,pit,portico,windows} from './plan'

// The hall itself: four walls of brick, eleven tall windows, a roof on iron
// trusses and a strip of glass along the ridge. The inside and the outside
// are two different pieces, because nobody ever sees both at once except
// through the loading door.
export const rise=1.9,archSteps=14
const {x0,x1,n:N,wall:W,eaves,ridge}=hall
type Hole=[number,number,number,number]
// A flat wall in the plane z=const or x=const, with rectangles cut out.
export function sheet(d:Smith,where:(u:number,y:number)=>V,u0:number,u1:number,y0:number,y1:number,holes:readonly Hole[],colour:number,flip:boolean){
   const cut=(a:number,b:number,l:number[])=>[...new Set([a,...l.filter(v=>v>a&&v<b),b])].sort((p,q)=>p-q)
   const us=cut(u0,u1,holes.flatMap(h=>[h[0],h[1]])),ys=cut(y0,y1,holes.flatMap(h=>[h[2],h[3]])),tone=ink(colour)
   for(let j=1;j<ys.length;j++)for(let i=1;i<us.length;i++){
      const mu=(us[i]+us[i-1])/2,my=(ys[j]+ys[j-1])/2
      if(holes.some(h=>mu>h[0]&&mu<h[1]&&my>h[2]&&my<h[3]))continue
      const k=d.count
      for(const [u,y] of [[us[i-1],ys[j-1]],[us[i],ys[j-1]],[us[i],ys[j]],[us[i-1],ys[j]]] as const)d.point(where(u,y),tone,u,y,1,0,0)
      d.quad(k,k+1,k+2,k+3,flip)
   }
}
export interface Opening{mid:number;half:number;y0:number;y1:number}
export const archY=(o:Opening,u:number,r=rise)=>o.y1+r*Math.sqrt(Math.max(0,1-((u-o.mid)/o.half)**2))
// Wall above and beside an arched window, between u0 and u1.
export function bay(d:Smith,where:(u:number,y:number)=>V,o:Opening,u0:number,u1:number,top:(u:number)=>number,colour:number,flip:boolean,r=rise){
   const tone=ink(colour)
   const column=(a:number,b:number,lo:(u:number)=>number)=>{
      const k=d.count
      for(const [u,y] of [[a,lo(a)],[b,lo(b)],[b,top(b)],[a,top(a)]] as const)d.point(where(u,y),tone,u,y,1,0,0)
      d.quad(k,k+1,k+2,k+3,flip)
   }
   column(u0,o.mid-o.half,()=>o.y0);column(o.mid+o.half,u1,()=>o.y0)
   for(let i=0;i<archSteps;i++){const a=o.mid-o.half*Math.cos(i/archSteps*Math.PI),b=o.mid-o.half*Math.cos((i+1)/archSteps*Math.PI);column(a,b,u=>archY(o,u,r))}
}
// The inside of the opening, and a ring of bricks set on edge round its top.
export function reveal(d:Smith,face:(u:number,y:number,deep:number)=>V,o:Opening,colour:number,deep:number,proud:number,flip:boolean,rise_=rise){
   const tone=ink(colour).clone().multiplyScalar(.84),line:[number,number][]=[[o.mid-o.half,o.y0]]
   for(let i=0;i<=archSteps;i++){const u=o.mid-o.half*Math.cos(i/archSteps*Math.PI);line.push([u,archY(o,u,rise_)])}
   line.push([o.mid+o.half,o.y0])
   for(let i=1;i<line.length;i++){
      const k=d.count
      for(const [p,q] of [[line[i-1],0],[line[i],0],[line[i],deep],[line[i-1],deep]] as const)d.point(face(p[0],p[1],q),tone,q,p[1],q?.8:1,0,0)
      d.quad(k,k+1,k+2,k+3,flip)
   }
   const light=ink(colour).clone().multiplyScalar(1.16),ring=.62
   let far=0,first=d.count
   for(let i=0;i<=archSteps*2;i++){
      const g=i/(archSteps*2)*Math.PI,c=-Math.cos(g),s=Math.sin(g),a=o.mid+c*o.half,y=o.y1+s*rise_,b=o.mid+c*(o.half+ring),z=o.y1+s*(rise_+ring)
      if(i)far+=Math.hypot(o.half*Math.sin(g),rise_*Math.cos(g))*Math.PI/(archSteps*2)
      for(const [u,v,q,w] of [[a,y,0,0],[a,y,-proud,0],[b,z,-proud,ring],[b,z,0,ring]] as const)d.point(face(u,v,q),light,w,far,1,-1,0)
   }
   for(let i=0;i<archSteps*2;i++)for(let k=0;k<3;k++){const p=first+4*i+k;d.quad(p,p+1,p+5,p+4,flip)}
}
// The iron in a window and the panes between it.
export function glazing(iron_:Smith,glass:Smith,face:(u:number,y:number,deep:number)=>V,o:Opening,across:number,deep:number,outer:number){
   const bar=(a:V,b:V,w:number)=>iron_.beam(a,b,w,.13,dark,{skip:'ew'})
   const tall=o.y1+rise-o.y0,rows=Math.round((o.y1-o.y0)/1.18)
   for(let i=1;i<across;i++){const u=o.mid-o.half+2*o.half*i/across;bar(face(u,o.y0,deep),face(u,archY(o,u)-.02,deep),i%2?.07:.10)}
   for(let j=1;j<=rows;j++){const y=o.y0+(o.y1-o.y0)*j/rows;bar(face(o.mid-o.half,y,deep),face(o.mid+o.half,y,deep),j===rows?.14:.07)}
   const rim:V[]=[face(o.mid-o.half+.05,o.y0,deep)]
   for(let i=0;i<=10;i++){const u=o.mid-(o.half-.05)*Math.cos(i/10*Math.PI);rim.push(face(u,archY(o,u)-.05,deep))}
   rim.push(face(o.mid+o.half-.05,o.y0,deep))
   for(let i=1;i<rim.length;i++)bar(rim[i-1],rim[i],.12)
   bar(face(o.mid-o.half,o.y0+.05,deep),face(o.mid+o.half,o.y0+.05,deep),.12)
   // One pane for every gap, each with a number of its own.
   for(let i=0;i<across;i++)for(let j=0;j<=rows;j++){
      const a=o.mid-o.half+2*o.half*i/across,b=o.mid-o.half+2*o.half*(i+1)/across,y=j<rows?o.y0+(o.y1-o.y0)*j/rows:o.y1,z=(u:number)=>j<rows?o.y0+(o.y1-o.y0)*(j+1)/rows:archY(o,u),k=glass.count,id=glass.dice()
      for(const [u,v] of [[a,y],[b,y],[b,z(b)],[a,z(a)]] as const)glass.point(face(u,v,deep+.03),ink(0xffffff),u,v,id,outer,0)
      glass.quad(k,k+1,k+2,k+3)
   }
   void tall
}
// The frame of a doorway in a thick wall: stone on all sides, and an arch
// over it on the face that people see first.
export function threshold(d:Smith,n0:number,n1:number){
   const {x0:a,x1:b,y0,y1}=upDoor,lo=Math.min(n0,n1),hi=Math.max(n0,n1),m=(a+b)/2
   for(const [p,q] of [[a-.34,a+.02],[b-.02,b+.34]] as const)d.box(p,q,lo-.10,hi+.10,y0-.12,y1,stone)
   d.box(a-.5,b+.5,lo-.14,hi+.14,y1,y1+.42,0xc4b08c);d.box(m-.3,m+.3,lo-.2,hi+.2,y1-.06,y1+.56,0xd0bd98)
   d.box(a-.02,b+.02,lo,hi,y0-.35,y0+.004,0x9c8a70)
}
const sandstone=[0xc9b792,0xbda883,0xd3c4a2,0xb79f7c] as const
export class House{
   readonly inner=new T.Group();readonly outer=new T.Group()
   // The end wall behind the title camera, and what hides the well from it.
   readonly behind=new T.Group();readonly front=new T.Group()
   constructor(u:Fields,paint:Paints){
      // Tiles as in the round hall, cream above them, and the green of banana
      // leaves up to the roof.
      const coat=plaster(u,{floor:12,tiles:14.02,tones:[[12,'vec3(.60,.445,.255)'],[20.62,'vec3(.545,.375,.185)'],[27.3,'vec3(.215,.330,.245)'],[42.4,'vec3(.085,.185,.255)']],
         frieze:{y:25.95,inks:['vec3(.70,.43,.08)','vec3(.52,.17,.075)','vec3(.10,.30,.28)','vec3(.24,.35,.12)'],line:'vec3(.52,.17,.075)'},
         signs:{y:17.35,first:7,every:14,size:2.5,inks:['vec3(.66,.40,.075)','vec3(.56,.20,.10)','vec3(.16,.33,.27)']},wear:.555})
      const wall=new Smith(3),frame=new Smith(5),glass=new Smith(9),ribs=new Smith(11),lid=new Smith(13),back=new Smith(17),outside=new Smith(19),sills=new Smith(21),coping=new Smith(27),facade=new Smith(33)
      const north=(u:number,y:number)=>at(u,N,y),south=(u:number,y:number)=>at(u,-N,y),farN=(u:number,y:number)=>at(u,N+W,y),farS=(u:number,y:number)=>at(u,-N-W,y)
      const doors:Hole[]=[[door.x0,door.x1,door.y0,door.y1],[mouth.x0,mouth.x1,mouth.y0,mouth.y1]]
      const sill=windows[0].y0,top=eaves+.6
      sheet(wall,north,x0,x1,-3,sill,doors,brick,false)
      sheet(facade,farN,x0-W,x1+W,-3,sill,doors,brick,true)
      sheet(wall,south,x0,x1,-3,sill,[],brick,true);sheet(outside,farS,x0-W,x1+W,-3,sill,[],brick,false)
      windows.forEach((w,i)=>{
         const o={mid:w.x,half:w.half,y0:w.y0,y1:w.y1},a=14*i,b=a+14
         for(const s of [1,-1]){
            const inner=s>0?north:south,face=(u:number,y:number,q:number)=>at(u,s*(N+q),y),out=(u:number,y:number,q:number)=>at(u,s*(N+W-q),y)
            // High up in the south there is one more door, over to the tower.
            const gate=s<0&&i===3,to=gate?upDoor.y0-.1:top
            bay(wall,inner,o,a,b,()=>to,brick,s<0)
            bay(s>0?facade:outside,s>0?farN:farS,o,i?a:x0-W,i<7?b:x1+W,()=>to,brick,s>0)
            if(gate){const hole:Hole[]=[[upDoor.x0,upDoor.x1,upDoor.y0-.2,upDoor.y1]];sheet(wall,inner,a,b,to,top,hole,brick,true);sheet(outside,farS,a,b,to,top,hole,brick,false);threshold(sills,-N,-N-W)}
            reveal(wall,face,o,brick,W*.5,.07,s>0);reveal(s>0?facade:outside,out,o,brick,W*.5,.09,s<0)
            // On the side of the harbour each has a frame of dressed stone.
            if(s>0){voussoirs(coping,at(w.x,N+W+.02,w.y1),new V(1,0,0),new V(0,0,-1),w.half+.02,rise+.02,sandstone,{many:13,thick:.58,deep:.36,key:1.35});for(const k of [-1,1])stones(coping,at(w.x+k*(w.half+.28),N+W+.02,w.y0+.02),new V(1,0,0),new V(0,0,-1),w.y1-w.y0-.06,[.26,.17],sandstone,{every:.64,proud:.16})}
            // The south side looks at the hill, and no sun ever shines in there.
            glazing(frame,glass,face,o,6,W*.55,s>0?1:.9)
            sills.box(w.x-w.half-.45,w.x+w.half+.45,s>0?N-.32:-N-W*.6,s>0?N+W*.6:-N+.32,w.y0-.42,w.y0+.02,stone)
            coping.box(w.x-w.half-.5,w.x+w.half+.5,s>0?N+W*.5:-N-W-.34,s>0?N+W+.34:-N-W*.5,w.y0-.45,w.y0,stone)
         }
      })
      // The end wall in the east, up into the gable.
      const east=(u:number,y:number)=>at(x1,u,y),farE=(u:number,y:number)=>at(x1+W,u,y),low=gable[0].y0
      {
         // With the biggest gate of the house in it.
         const {n:m,half:w,spring}=portico,r=w,top=spring+r+.3,tone=ink(brick);sheet(wall,east,-N,N,-3,low,[[m-w,m+w,12,top]],brick,true)
         for(let i=0;i<20;i++){const a=m-w*Math.cos(i/20*Math.PI),b=m-w*Math.cos((i+1)/20*Math.PI),k=wall.count,y=(u:number)=>spring+Math.sqrt(Math.max(0,r*r-(u-m)**2));for(const [u,v] of [[a,y(a)],[b,y(b)],[b,top],[a,top]] as const)wall.point(east(u,v),tone,u,v,1,0,0);wall.quad(k,k+1,k+2,k+3,true)}
      }
      sheet(outside,farE,-N-W,N+W,-3,low,[],brick,false)
      gable.forEach((g,i)=>{
         const o={mid:g.n,half:g.half,y0:g.y0,y1:g.y1},a=i?g.n-7.5:-N,b=i<2?g.n+7.5:N,face=(u:number,y:number,q:number)=>at(x1+q,u,y),out=(u:number,y:number,q:number)=>at(x1+W-q,u,y)
         bay(wall,east,o,a,b,()=>eaves,brick,true);bay(outside,farE,o,i?a:-N-W,i<2?b:N+W,()=>eaves,brick,false)
         reveal(wall,face,o,brick,W*.5,.07,false);reveal(outside,out,o,brick,W*.5,.09,true)
         glazing(frame,glass,face,o,6,W*.55,.9)
         sills.box(x1-.32,x1+W*.6,g.n-g.half-.45,g.n+g.half+.45,g.y0-.42,g.y0,stone)
         // Outside, every window has its arch and its sill of stone.
         const y=(u:number)=>archY(o,u),rise=y(g.n)-y(g.n-g.half),foot=y(g.n-g.half),e=new V(0,0,-1),o_=new V(1,0,0)
         voussoirs(coping,at(x1+W+.02,g.n,foot),e,o_,g.half+.02,rise+.02,sandstone,{many:13,thick:.58,deep:.36,key:1.35})
         for(const k of [-1,1])stones(coping,at(x1+W+.02,g.n+k*(g.half+.28),g.y0+.02),e,o_,foot-g.y0-.06,[.26,.17],sandstone,{every:.64,proud:.16})
         coping.box(x1+W*.5,x1+W+.34,g.n-g.half-.5,g.n+g.half+.5,g.y0-.45,g.y0,stone)
      })
      for(const k of [-1,1])quoins(coping,x1+W,k*(N+W),-1,eaves,1,k,sandstone,{size:.95,every:.85,out:.16})
      for(const y of [21,41.2])coping.box(x1+W,x1+W+.24,-N-W,N+W,y,y+.52,0xc4ab80,{skip:'w',soft:.12})
      const pointed=(d:Smith,where:(u:number,y:number)=>V,flip:boolean)=>{const k=d.count,t=ink(brick);for(const [u,y] of [[-N-W,eaves],[N+W,eaves],[0,ridge+.4]] as const)d.point(where(u,y),t,u,y,1,0,0);flip?d.triangle(k,k+1,k+2):d.triangle(k,k+2,k+1)}
      pointed(wall,east,true);pointed(outside,farE,false)
      // The west end is behind whoever looks into the hall for the first time.
      sheet(back,(u,y)=>at(x0,u,y),-N,N,-3,eaves,[],brick,false);pointed(back,(u,y)=>at(x0,u,y),false)
      const front=new Smith(31)
      sheet(front,(u,y)=>at(x0-W,u,y),-N-W,N+W,-3,eaves,[],brick,true);pointed(front,(u,y)=>at(x0-W,u,y),true)
      // Towards the open sea: corners of stone, a round window under the ridge,
      // and what is left of the largest sign on the coast.
      {
         const x=x0-W,out=new V(-1,0,0),along=new V(0,0,1)
         for(const k of [-1,1])quoins(coping,x,k*(N+W),-1,eaves,-1,k,sandstone,{size:.95,every:.85,out:.16})
         for(const y of [21,40.2])coping.box(x-.24,x,-N-W,N+W,y,y+.52,0xc4ab80,{skip:'e',soft:.12})
         for(let i=0;i<28;i++){const s=i%2?1:-1,g=(Math.floor(i/2)+.5)/14*Math.PI,p=(a:number)=>at(x-.04,Math.cos(a)*3.0,48.2+s*Math.sin(a)*3.0),a=p(g-Math.PI/28),b=p(g+Math.PI/28),t=new V().subVectors(b,a),l=t.length();t.normalize();coping.solid(a.add(b).multiplyScalar(.5),t,new V().crossVectors(out,t),out,l/2-.012,.30,.24,sandstone[i%4],{soft:.09})}
         for(const y of [-1.4,0,1.4])frame.beam(at(x-.06,-Math.sqrt(8-y*y),48.2+y),at(x-.06,Math.sqrt(8-y*y),48.2+y),.09,.12,dark);for(const n of [-1.4,0,1.4])frame.beam(at(x-.06,n,48.2-Math.sqrt(8-n*n)),at(x-.06,n,48.2+Math.sqrt(8-n*n)),.09,.12,dark)
         const k=glass.count;glass.point(at(x-.03,0,48.2),ink(0xffffff),0,48.2,.4,1.8,0);for(let i=0;i<=24;i++){const g=i/24*TAU;glass.point(at(x-.03,Math.cos(g)*2.86,48.2+Math.sin(g)*2.86),ink(0xffffff),Math.cos(g),48,.4,1.8,0)}for(let i=0;i<24;i++)glass.triangle(k,k+i+1,k+i+2)
         void along
      }
      // Pilasters, a stone foot for each, and a cornice all round.
      for(let x=0;x<=x1;x+=14)for(const s of [1,-1]){
         // Round, as thick as three people can reach, on a foot of stone.
         const foot=at(x,s*N,0),out=new V(0,0,s),shaft=(from:number,to:number,step=0xa35a3c)=>{const line:[number,number][]=[[.72,from]];for(let y=from+6;y<to-3;y+=6)line.push([.72,y]);line.push([.72,to]);halfColumn(wall,foot,out,line,step,{flat:.80,bricks:true})}
         const base=(y:number,k=1)=>halfColumn(sills,foot,out,[[.99*k,y-.1],[.99*k,y+.42],[.95*k,y+.52],[.88*k,y+.58],[.90*k,y+.95],[.86*k,y+1.02],[.90*k,y+1.10],[.90*k,y+1.24],[.80*k,y+1.34],[.72,y+1.40]],stone,{flat:.86,foot:.7})
         const ring_=(y:number)=>halfColumn(sills,foot,out,[[.70,y-.02],[.82,y+.03],[.86,y+.16],[.82,y+.29],[.70,y+.34]],0xc4ab80,{flat:.84})
         // One of them makes room for the gear board.
         if(x===42&&s<0){shaft(-3,24.3);shaft(31.4,eaves-1.7)}else shaft(-3,eaves-1.7)
         if(x>x0)base(12);if(x>=14&&x<=28&&s>0)base(21)
         for(const y of [20.5,27.1])if(!(x===42&&s<0&&y>25)&&(s<0||y>21))ring_(y)
         ring_(38.4)
         halfColumn(sills,foot,out,[[.70,eaves-1.75],[.80,eaves-1.68],[.80,eaves-1.52],[.72,eaves-1.44],[.78,eaves-1.2],[.96,eaves-.98],[1.10,eaves-.90],[1.10,eaves-.55],[1.02,eaves-.45]],stone,{flat:.84})
         {
            const f=at(x,s*(N+W),0),o=new V(0,0,-s),line:[number,number][]=[];for(let y=-3;y<eaves+.4;y+=6)line.push([.9,y]);line.push([.9,eaves+.4])
            halfColumn(s>0?facade:outside,f,o,line,brick,{flat:.68,bricks:true})
            if(s>0){
               halfColumn(coping,f,o,[[1.16,20.9],[1.16,21.44],[1.06,21.56],[1.10,21.72],[1.10,21.96],[.96,22.08],[.9,22.12]],stone,{flat:.72,foot:.7})
               for(const y of [26.45,38.8])halfColumn(coping,f,o,[[.88,y],[1.02,y+.06],[1.06,y+.30],[1.02,y+.58],[.88,y+.66]],0xc4ab80,{flat:.72})
               halfColumn(coping,f,o,[[.88,eaves-1.5],[1.0,eaves-1.42],[1.0,eaves-1.22],[.92,eaves-1.12],[1.0,eaves-.8],[1.24,eaves-.42],[1.24,eaves+.2],[1.1,eaves+.42]],stone,{flat:.74})
            }
         }
         coping.box(x-1.1,x+1.1,s>0?N+W:-N-W-.85,s>0?N+W+.85:-N-W,eaves+.4,eaves+.9,stone)
      }
      for(const s of [1,-1]){
         for(const y of [20.4,27.05])if(s<0||y>21)sills.box(x0,x1,s>0?N-.16:-N,s>0?N:-N+.16,y,y+.42,0x8f6a52,{skip:s>0?'n':'s'})
         if(s<0)outside.box(x0-W,x1+W,-N-W-.22,-N-W,26.5,27.1,0x8f6a52,{skip:'n'})
         else{coping.box(x0-W,x1+W,N+W,N+W+.24,26.5,27.02,0xc4ab80,{skip:'s',soft:.12});coping.box(x0-W,x1+W,N+W,N+W+.16,41.2,41.5,0xc4ab80,{skip:'s',soft:.08})}
      }
      // Lintels and jambs of the two openings in the north wall.
      const jamb=(o:typeof door,d:Smith)=>{
         d.box(o.x0-.02,o.x0+.16,N-.06,N+W+.06,o.y0,o.y1,steel,{skip:'bw'});d.box(o.x1-.16,o.x1+.02,N-.06,N+W+.06,o.y0,o.y1,steel,{skip:'be'})
         d.box(o.x0-.4,o.x1+.4,N-.14,N+W+.14,o.y1-.1,o.y1+.55,iron)
      }
      jamb(door,frame);jamb({...mouth},frame)
      frame.drum(at(door.x0-.3,N-.42,door.y1+.95),at(door.x1+.3,N-.42,door.y1+.95),.46,steel,{sides:14});frame.box(door.x0-.5,door.x0-.3,N-.95,N,door.y1+.4,door.y1+1.5,iron);frame.box(door.x1+.3,door.x1+.5,N-.95,N,door.y1+.4,door.y1+1.5,iron)
      // Two more shutters that nobody has opened for years.
      for(const [a,b,y,h] of [[23.2,27.2,21,4.3],[58.6,65.4,12,6.2],[86.6,93.4,12,6.2]] as const){
         frame.box(a-.25,a,N-.2,N,y,y+h+.1,iron);frame.box(b,b+.25,N-.2,N,y,y+h+.1,iron)
         for(let k=0;k<h/.28;k++)frame.box(a,b,N-.10-.04*(k%2),N-.02,y+k*.28,y+(k+1)*.28,steel,{skip:'newtb'})
         frame.drum(at(a-.3,N-.36,y+h+.3),at(b+.3,N-.36,y+h+.3),.42,steel,{sides:12})
      }
      // --------------------------------------------------------------- roof
      const slope=(d:Smith,s:number,from:number,to:number,drop:number,colour:number,flip:boolean)=>{
         const n=22,t=ink(colour)
         for(let i=0;i<n;i++){const a=mix(x0,x1,i/n),b=mix(x0,x1,(i+1)/n),k=d.count;for(const [x,q] of [[a,from],[b,from],[b,to],[a,to]] as const)d.point(at(x,s*q,eavesAt(q)-drop),t,x-(a+b)/2,q-(from+to)/2,1,(b-a)/2,(to-from)/2);d.quad(k,k+1,k+2,k+3,flip)}
      }
      const strip=4.6,wing=[skylight.x0,skylight.x1],above=new Smith(29)
      for(const s of [1,-1]){
         slope(lid,s,strip,N+.3,0,0x5e4c44,s>0)
         for(let i=0;i<=14;i++){const x=x0+8*i;if(x>wing[0]&&x<wing[1])continue;ribs.beam(at(x,s*.12,ridge-.1),at(x,s*strip,eavesAt(strip)-.1),.12,.16,dark,{skip:'ew'})}
         // Between 90 and 102 it opens, and there is nothing in the way.
         for(const x of wing)ribs.beam(at(x,s*.12,ridge-.12),at(x,s*strip,eavesAt(strip)-.12),.2,.34,dark,{skip:'ew'})
         for(const q of [.12,1.6,3.1,strip])for(const [a,b] of q===strip?[[x0,x1]]:[[x0,wing[0]],[wing[1],x1]])ribs.beam(at(a,s*q,eavesAt(q)-.08),at(b,s*q,eavesAt(q)-.08),q===strip?.24:.1,q===strip?.34:.12,dark,{skip:'ew'})
         for(let q=strip+3.6;q<N;q+=3.7)ribs.beam(at(x0,s*q,eavesAt(q)-.2),at(x1,s*q,eavesAt(q)-.2),.16,.3,iron,{skip:'ew'})
         for(let i=0;i<56;i++)for(let j=0;j<3;j++){const a=2*i,q0=j*strip/3,q1=(j+1)*strip/3,k=above.count,id=above.dice();if(a>=wing[0]&&a<wing[1])continue;for(const [x,q] of [[a,q0],[a+2,q0],[a+2,q1],[a,q1]] as const)above.point(at(x,s*q,eavesAt(q)+.02),ink(0xffffff),x,q,id,2,0);above.quad(k,k+1,k+2,k+3)}
      }
      // Nine trusses, each as wide as the hall.
      for(const x of [14,28,42,56,70,86.6,105.4]){
         const c=.34
         ribs.truss(at(x,-N,43.2),at(x,N,43.2),2.6,16,c,iron)
         for(const s of [1,-1]){
            ribs.beam(at(x,s*N,eaves-.35),at(x,0,ridge-.45),c,.42,iron,{skip:'ew'})
            for(const [a,b] of [[20,14],[14,8]] as const)ribs.beam(at(x,s*a,45.9),at(x,s*b,eavesAt(b)-.5),.18,.18,iron,{skip:'ew'})
            for(const q of [20,14,8])ribs.beam(at(x,s*q,45.9),at(x,s*q,eavesAt(q)-.5),.16,.16,iron,{skip:'ew'})
            ribs.beam(at(x,s*(N-.2),38.6),at(x,s*(N-4.4),43.1),.22,.26,iron,{skip:'ew'})
            ribs.box(x-.3,x+.3,s>0?N-1.3:-N,s>0?N:-N+1.3,42.6,43,iron)
         }
         ribs.beam(at(x,0,45.9),at(x,0,ridge-.5),.24,.24,iron,{skip:'ew'})
      }
      // Ledges for the wheels of the overhead crane.
      for(const s of [1,-1])ribs.girder(at(x0,s*(N-1.5),33.6),at(x1,s*(N-1.5),33.6),.5,.62,iron)
      for(let x=0;x<=x1;x+=14)for(const s of [1,-1])ribs.beam(at(x,s*N,32),at(x,s*(N-1.8),33.3),.24,.26,iron)
      const put=(d:Smith,m:T.Material,name:string,g:T.Group)=>{const o=d.mesh(m,name);o.receiveShadow=true;g.add(o);return o}
      put(wall,coat,'Hall walls',this.inner);put(sills,paint.slab,'Hall stone',this.inner);put(frame,paint.iron,'Window iron',this.inner);put(ribs,paint.iron,'Trusses',this.inner)
      put(lid,paint.board,'Roof boards',this.inner)
      const panes=put(glass,paint.pane,'Panes',this.inner);panes.userData.noShade=true;put(above,paint.pane,'Panes of the roof',this.inner).userData.noShade=true
      // Both sides see the same glass and the same iron.
      const bars=this.inner.children.find(o=>o.name==='Window iron') as T.Mesh
      for(const o of [panes,bars]){const twin=new T.Mesh(o.geometry,o.material);twin.name=o.name+' from outside';twin.userData.noShade=true;this.outer.add(twin)}
      put(back,coat,'West wall',this.behind);this.inner.add(this.behind)
      put(front,plaster(u,{floor:4,tiles:4.1,tones:[[4,'vec3(.60,.455,.265)'],[21.3,'vec3(.205,.365,.330)'],[40.5,'vec3(.60,.455,.265)']],signs:{y:30.9,first:-2000,every:2000,size:8.2,inks:['vec3(.98,.68,.15)','vec3(.8,.5,.1)','vec3(.8,.5,.1)']},where:[[21.3,45]],wear:.572}),'West front',this.front);this.outer.add(this.front);put(outside,paint.brick,'Outer walls',this.outer);put(coping,paint.slab,'Outer trim',this.outer)
      // Towards the harbour it was painted once: tiles where the carts go by,
      // cream up to the windows, and a frieze under the eaves for the ships.
      put(facade,plaster(u,{floor:21,tiles:22.24,tones:[[21,'vec3(.62,.475,.285)'],[30,'vec3(.225,.385,.345)']],frieze:{y:43.55,half:1.15,every:2.2,inks:['vec3(.74,.47,.10)','vec3(.66,.52,.28)','vec3(.70,.40,.10)','vec3(.62,.47,.22)'],line:'vec3(.66,.50,.24)'},
         where:[[21,26.5],[41.5,46]],wear:.545}),'Harbour front',this.outer)
      void copper;void TAU;void pit
   }
}
