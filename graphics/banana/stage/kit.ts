import * as T from 'three'
import {V,TAU,clamp,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {clothOf} from '../../src/art/cloth'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Vines,barkOf,leafOf} from '../../src/art/vines'
import {ironPaint,brickPaint} from '../../src/render/buildings'
import {sheer} from '../../src/render/shy'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import type {Paints} from '../../src/render/factory'
import {enamelPaint,glassOf} from './mailroom'
import {Smith,at,ink} from './smith'

// What the rooftops are made of. Everything is hewn, turned or woven: nothing
// up here ever had a machine cut it straight.
//
// Zinc is laid in sheets as wide as two arms, and every one of them is a little
// older or younger than its neighbour. mask.y says it is a roof, and not only a
// gutter or a hood. On the side of the clock somebody once painted a sign on it
// that can be read from the balcony.
export const zincPaint=/*glsl*/`
   vec2 w=vec2(P.x,abs(P.z)+P.y*.2);
   vec4 slow=texture(randomField,w*.0131+.2),quick=texture(randomField,w*.083+slow.gb*.05),fine=texture(randomField,w*.47);
   vec3 stroke=brush(w*vec2(.11,.17)+.06*slow.gb)*detail;
   float away=distance(cameraPosition,P);
   float col=w.x/1.9,id=floor(col),f_=(col-id-.5)*1.9,lap=(w.y+2.15*mod(id,2.)+1.3*fract(sin(id*12.7)*43.7))/4.3,row=floor(lap),g_=(lap-row)*4.3;
   vec2 h_=fract(sin(vec2(id*7.13+row*3.7,id*2.9+row*11.3))*vec2(437.5,219.7));
   vec3 tone=mix(C,C*vec3(.80,.98,.93),step(.70,h_.x));
   tone=mix(tone,vec3(.235,.150,.105),step(.955,h_.y)*.75);tone=mix(tone,C*vec3(1.22,1.18,1.10),step(h_.x,.13));
   tone*=mix(1.,.86+.28*h_.y,A.y);
   base=mix(C,tone,A.y)*(.80+.30*quick.r+.44*stroke.x-.16*stroke.z);
   // Rain has run down it for eighty years.
   float run=texture(randomField,vec2(P.x*.37,w.y*.021)).g,wet=smoothstep(.50,.70,run);
   base=mix(base,base*vec3(1.16,1.22,1.18)+.012,wet*.42);
   base=mix(base,vec3(.20,.105,.055)*(.7+.6*quick.g),smoothstep(.60,.72,quick.b*.62+run*.38)*.55);
   float soft=.012+.8*fwidth(w.y),line=smoothstep(.0,.05+soft,g_),lip=smoothstep(.16,.05,g_);
   base*=1.-A.y*(.42*(1.-line)*min(1.,.05/soft)-.12*lip*line);
   if(A.y>.5&&P.z>0.){
      // A banana in the sun, as large as a house. Most of it is still there.
      vec2 q=(vec2(P.x-37.,w.y-19.5))/7.4;float r=length(q),a=atan(q.x,-q.y),wide=fwidth(q.x)*1.3+.012;
      float body=max(length(q-vec2(0.,-.18))-.72,.62-length(q-vec2(0.,-.62))),sun_=step(.93,r)*step(r,1.14)*smoothstep(-.14,.14,cos(a*20.)),ringed=smoothstep(.035+wide,.035,abs(r-.88));
      float old_=1.-smoothstep(.50,.66,slow.g*.45+quick.r*.4+fine.g*.2);
      base=mix(base,vec3(.60,.52,.36)*(.7+.5*quick.g),max(sun_,ringed)*old_*.62);
      base=mix(base,vec3(.66,.41,.07)*(.72+.5*quick.g),(1.-smoothstep(-wide,wide,body))*old_*.74);
   }
   // Moss sits where the water stands: under the laps, and down by the gutter.
   float seam_=exp(-(.95-abs(f_))*4.6),damp_=A.y*(smoothstep(17.,33.,w.y)*.17+.15*exp(-g_*2.2)+.10*seam_)+(1.-A.y)*.04;
   float bed=slow.b*.62+quick.g*.30+damp_+(fine.r-.5)*.24+(texture(randomField,w*1.63).g-.5)*.16,green=smoothstep(.56,.86,bed);
   base=mix(base,dye(mix(vec3(.17,.215,.075),vec3(.44,.47,.15),sat(fine.g*.8+.5*stroke.x+.5*(bed-.6)))),green*.80);
   n=normalize(n+vec3(quick.g-.5,0.,quick.b-.5)*.16*detail+vec3(fine.g-.5,0.,fine.b-.5)*(.07+.5*green)*detail);
   ao=A.x*mix(1.,.86,green);rough=mix(.82,.98,green);rim=.12;
`
// Round tiles of wood, each row over the one below. patchUV: round, and down.
export const shinglePaint=/*glsl*/`
   vec2 g=patchUV/vec2(.44,.36);float row=floor(g.y);g.x+=.5*mod(row,2.)+.07*sin(row*7.3);
   vec2 id=vec2(floor(g.x),row),f=g-id;float dice=fract(sin(dot(id,vec2(12.9,78.2)))*437.5),far_=smoothstep(.2,.8,max(fwidth(g.x),fwidth(g.y)));
   vec4 slow=texture(randomField,P.xz*.09+P.y*.07),fine=texture(randomField,P.xz*.51+P.y*.4);
   vec3 stroke=brush(patchUV*.4)*detail;
   // Each ends in half a circle, and what lies under it is dark.
   float d=length(vec2((f.x-.5)*1.02,max(0.,f.y-.46)))-.49,edge=smoothstep(-.02,.05,d),under=smoothstep(.0,.30,f.y);
   base=C*(.70+.40*dice+.34*stroke.x+.24*(fine.g-.4));
   base*=mix(mix(.52,1.,under)*(1.-.60*edge),.82,far_);
   base=mix(base,dye(vec3(.24,.29,.085)),smoothstep(.56,.68,slow.g*.6+fine.r*.3+.12*edge)*.75);
   n=normalize(n+vec3(fine.g-.5,.0,fine.b-.5)*.16*detail);ao=A.x;rough=.96;rim=.12;
`
// Osiers, over one and under the next. patchUV in metres.
export const wickerPaint=/*glsl*/`
   vec2 g=patchUV/vec2(.13,.052);float row=floor(g.y),k=mod(floor(g.x)+row,2.),f=fract(g.y)-.5,x=fract(g.x)-.5,far_=smoothstep(.3,1.2,max(fwidth(g.x),fwidth(g.y)));
   float dice=fract(sin(row*17.3+floor(g.x)*3.1)*91.7),round_=1.-3.2*f*f,over=mix(.60,1.,k)*(1.-.5*(2.*k-1.)*(x*x*4.-.3));
   base=C*(.74+.34*dice)*mix(max(.22,round_)*over,.72,far_);
   base*=.84+.34*texture(randomField,P.xz*.5+P.y*.3).g;ao=A.x;rough=.95;rim=.14;
`
// Leaves of the hot house: broad, with a rib, and light comes through them.
export const broadPaint=/*glsl*/`
   vec4 g=texture(randomField,P.xz*.33+P.y*.21);vec3 stroke=brush(patchUV*vec2(.8,.5)+g.gb*.1)*detail;
   float rib=smoothstep(.10,.02,abs(patchUV.x)),veins=smoothstep(.35,.0,abs(fract(patchUV.y*7.-abs(patchUV.x)*1.3)-.5)-.36);
   base*=.76+.42*g.r+.30*stroke.x;base=mix(base,base*1.35+vec3(.03,.045,.01),rib*.6);base*=1.-.14*veins;
   thin=.75;rim=.24;rough=.9;ao=A.x;
`
export const swaying=(m:T.ShaderMaterial,much=.05)=>{m.vertexShader=m.vertexShader.replace('P=(modelMatrix',`transformed+=vec3(sin(t*.9+position.x*1.1+position.y),.3*sin(t*1.3+position.z),cos(t*.8+position.z*1.2))*${much.toFixed(3)}*mask.y*(1.+wind);\n   P=(modelMatrix`);return m}
export const zincInk=0x7b888d,zincPale=0x97a4a3,patina=0x5f9284,straw=0xd9b86a
export class Kit{
   readonly zinc=new Draft();readonly wood:Carpenter;readonly iron:Smith;readonly brick:Smith;readonly enamel:Smith;readonly cloth=new Draft();readonly glass:Smith;readonly pane:Smith;readonly bulb:Smith;readonly shingle=new Draft();readonly wicker=new Draft();readonly broad=new Draft();readonly brass:Smith
   readonly vines:Vines
   readonly dice
   constructor(seed:number,readonly name:string){this.dice=rng(seed*31+5);this.wood=new Carpenter(seed,9);this.iron=new Smith(seed+1);this.brick=new Smith(seed+2);this.brick.piece=1;this.enamel=new Smith(seed+3);this.glass=new Smith(seed+4);this.pane=new Smith(seed+5);this.bulb=new Smith(seed+6);this.brass=new Smith(seed+7);this.vines=new Vines(name+' vines')}
   build(m:Stuffs,g=new T.Group()){
      const {name}=this,put=(d:Draft,p:T.Material,what:string,shade=true)=>{if(!d.count)return;const o=d.mesh(p,what+' · '+name);o.userData.noShade=!shade;g.add(o)}
      put(this.zinc,m.zinc,'Zinc');put(this.wood,m.wood,'Timber');put(this.iron,m.iron,'Iron');put(this.brass,m.iron,'Brass');put(this.brick,m.brick,'Brick');put(this.enamel,m.enamel,'Paintwork');put(this.cloth,m.cloth,'Cloth');put(this.shingle,m.shingle,'Shingles');put(this.wicker,m.wicker,'Wicker')
      put(this.broad,m.broad,'Leaves');put(this.pane,m.pane,'Windows',false);put(this.bulb,m.bulb,'Bulbs',false);put(this.glass,m.glass,'Glass',false)
      this.vines.build(m.bark,m.leaf);if(this.vines.root.children.length)g.add(this.vines.root)
      return g
   }
   // ---------------------------------------------------------- how it is made
   // A plank somebody cut by hand.
   plank(a:V,b:V,wide:number,thick:number,tone:number){const flat=Math.abs(b.y-a.y)<.8*a.distanceTo(b);this.wood.warp=flat?.18:1;this.wood.beam(a,b,(flat?thick:wide)*.5,(flat?wide:thick)*.5,tone,0,.97);this.wood.warp=1}
   log(line:readonly V[],r0:number,r1:number,tone:number,sides=9){sweep(this.wood,line.map((p,i)=>hoop(p,mix(r0,r1,i/(line.length-1)))),new T.Color(tone).multiplyScalar(this.dice(.88,1.1)),{sides,divisions:Math.max(line.length-1,(line.length-1)*4),length:1,ribs:(a,v)=>1+.035*Math.sin(3*a+v*9)+.02*Math.sin(5*a-v*21)})}
   rope(a:V,b:V,sag:number,r=.028,tone=0xc3a16a){this.wood.cord(a,b,r,tone,sag)}
   // Posts with a rope from one to the next.
   fence(line:readonly V[],{high=1,every=1.7,tone=0x8a5f38}={}){
      const {wood}=this
      for(let i=1;i<line.length;i++){
         const a=line[i-1],b=line[i],n=Math.max(1,Math.round(a.distanceTo(b)/every)),spots=Array.from({length:n+1},(_,k)=>a.clone().lerp(b,k/n))
         spots.forEach((p,k)=>{if(k===0&&i>1)return;const l=this.dice(-.03,.03);this.log([p.clone().setY(p.y-.06),p.clone().add(new V(l,high*.55,-l)),p.clone().add(new V(l*.6,high+.10,l))],.062,.05,tone,8);wood.lash(p.clone().add(new V(l*.6,high-.07,l)),.05,.017,2)})
         for(let k=0;k<n;k++){this.rope(spots[k].clone().setY(spots[k].y+high),spots[k+1].clone().setY(spots[k+1].y+high),.05,.03);this.rope(spots[k].clone().setY(spots[k].y+high*.52),spots[k+1].clone().setY(spots[k+1].y+high*.52),.05,.022)}
      }
   }
   // Part of a turned shape: from one bearing to another, clockwise from north.
   arc(d:Draft,x:number,n:number,rings:readonly (readonly [number,number])[],g0:number,g1:number,tone:number|T.Color,sides=24,{ao=(_:number):number=>1,flag=0}={}){
      const k=d.count,c=ink(tone);let far=0
      rings.forEach(([r,y],j)=>{
         if(j)far+=Math.hypot(r-rings[j-1][0],y-rings[j-1][1])
         for(let i=0;i<=sides;i++){const g=mix(g0,g1,i/sides);d.point(at(x+Math.sin(g)*r,n+Math.cos(g)*r,y),c,g*Math.max(r,rings[0][0]),far,ao(j/(rings.length-1)),flag,0)}
      })
      d.join(k,sides,rings.length-1)
   }
   // A line that runs round: a hoop, a sill, a rail.
   round(d:Draft,x:number,n:number,y:number,r:number,w:number,tone:number,g0=0,g1=TAU,h=w){
      const m=Math.max(6,Math.ceil((g1-g0)*r/.7)),line=Array.from({length:m+1},(_,i)=>{const g=mix(g0,g1,i/m);return hoop(at(x+Math.sin(g)*r,n+Math.cos(g)*r,y),h,w)})
      sweep(d,line,new T.Color(tone),{sides:8,divisions:m*2,level:true,length:1})
   }
   // Boards laid over a round floor. A hole may be left open.
   floor(x:number,n:number,r:number,y:number,tone:number,hole=0,along:'x'|'n'='x'){
      const wide=.38,m=Math.round(2*r/wide)
      for(let i=0;i<m;i++){
         const q=-r+(i+.5)*2*r/m,l=Math.sqrt(Math.max(0,r*r-q*q))-.02;if(l<.12)continue
         const cut=Math.abs(q)<hole?Math.sqrt(hole*hole-q*q):0,put=(a:number,b:number)=>{const p=(v:number)=>along==='x'?at(x+v,n+q,y-.05):at(x+q,n+v,y-.05);this.plank(p(a),p(b),2*r/m-.014,.10,tone)}
         if(cut){put(-l,-cut);put(cut,l)}else put(-l,l)
      }
   }
   // A big leaf on a stalk of its own.
   leaf(root:V,out:number,long:number,high:number,wide:number,tone:number,{droop=.9,rows=8,torn=0}={}){
      const d=this.broad,k=d.count,dir=new V(Math.sin(out),0,-Math.cos(out)),side=new V(-dir.z,0,dir.x),c=new T.Color(tone).multiplyScalar(this.dice(.85,1.15)),tip=c.clone().lerp(new T.Color(0xb9b95a),.35),e=new T.Color(),p=new V()
      for(let j=0;j<=rows;j++)for(let i=0;i<=4;i++){
         const f=j/rows,u=i/2-1,w=wide*Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(clamp(f*.95+.04),.72))),.75)*(1-torn*.24*(j%2)*Math.abs(u))
         p.copy(root).addScaledVector(dir,long*(f-.16*f*f)).addScaledVector(side,u*w);p.y+=high*Math.sin(f*2.1)-droop*long*.42*f*f*f-w*.36*u*u+.02
         d.point(p,e.copy(c).lerp(tip,f*f),u,f,mix(.55,1,f),f*f*1.4,0)
      }
      d.join(k,4,rows)
   }
   // A tuft of grass, or a flower that the wind has sown.
   tuft(p:V,size:number,many=7,flower=0){
      for(let i=0;i<many;i++){const g=i/many*TAU+this.dice(-.4,.4),l=size*this.dice(.6,1.15);this.leaf(p,g,l*.55,l*.72,size*.055,this.dice()<.5?0x7f9445:0x9aa552,{droop:.5,rows:3})}
      if(flower)for(let i=0;i<5;i++){const g=this.dice(0,TAU),r=size*.3,h=size*this.dice(.7,1.05),c=p.clone().add(new V(Math.sin(g)*r,h,Math.cos(g)*r));this.wood.cord(p,c,.008,0x7f9445,0);for(let k=0;k<5;k++){const a=k/5*TAU;this.leaf(c,a,.10,.02,.034,flower,{droop:.1,rows:2})}}
   }
   // A pot with something in it.
   pot(p:V,r:number,tone=0xa55a3a){this.brick.lathe(p.x,-p.z,[[r*.62,p.y],[r*.7,p.y+.03],[r*.92,p.y+r*1.15],[r*1.08,p.y+r*1.2],[r*1.1,p.y+r*1.45],[r*.94,p.y+r*1.47],[r*.86,p.y+r*1.28],[0,p.y+r*1.3]],tone,16);return p.clone().setY(p.y+r*1.3)}
}
export interface Stuffs{zinc:T.Material;wood:T.Material;iron:T.Material;brick:T.Material;enamel:T.Material;cloth:T.Material;glass:T.Material;pane:T.Material;bulb:T.Material;shingle:T.Material;wicker:T.Material;broad:T.Material;bark:T.Material;leaf:T.Material}
// One set for all of the roofs. What stands between him and the lens goes away.
export function stuffs(u:Fields,p:Paints):Stuffs{
   return {zinc:material(u,sheer+zincPaint),wood:joinery(u,sheer),iron:material(u,sheer+ironPaint),brick:material(u,sheer+brickPaint),enamel:material(u,sheer+enamelPaint),cloth:clothOf(u),glass:glassOf(u),pane:p.pane,bulb:p.bulb,shingle:material(u,sheer+shinglePaint),wicker:material(u,sheer+wickerPaint),broad:swaying(material(u,sheer+broadPaint)),bark:barkOf(u,{value:0}),leaf:leafOf(u)}
}
