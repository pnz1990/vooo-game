import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,wrap} from '../math'
import {Draft} from '../art/mesh'
import {celPaint} from './paint'
import type {Fields} from '../render/field'

// A groom lives on the skull ellipsoid. Each lock follows its own meridian
// from the crown. Outward lift and a returning tip curl break up the silhouette.
const hairline=(a:number)=>1.219+.648*smooth(.749,1.422,Math.abs(wrap(a)))+
 .781*smooth(1.53,2.35,Math.abs(wrap(a)))
const centre=new V(-.003,.202,-.005)
function axis(a:number,l:number){
 return new V(Math.sin(a)*Math.sin(l),Math.cos(l),Math.cos(a)*Math.sin(l))
}
function root(a:number,l:number){
 const n=axis(a,l)
 return n.multiply(new V(.173*(1-.153*smooth(1.75,2.68,l)),.163,.189)).add(centre)
}
function cap(b:Draft){
 const w=82,h=23,tint=new T.Color(0x45291c),k=b.count
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const a=i/w*TAU,l=(.001+.9989*j/h)*hairline(a)
    const p=root(a,l)
    const n=axis(a,l)
    if(j===h)p.addScaledVector(n,-.034)
    b.point(p,tint,.5,j/h,.88,0,.5,n)
 }
 b.join(k,w,h,true)
}
interface Lock {
 a:number;from:number;to:number;sweep:number;wave?:number;width:number;
 lift:number;kick?:number;curl?:number;weight?:number;tint:number
}
function lock(b:Draft,s:Lock){
 const rows=19,cols=10,start=b.count
 const {a,from,to,sweep:turn,wave=0,width,lift,kick=0,curl=0,tint}=s
 const warm=new T.Color(0x422619).lerp(new T.Color(0x72452a),tint)
 function frame(t:number){
   const curve=t*(1.42-t*.42)
   const tip=t*t*t*t
   const angle=a-turn*(1.-curve)+Math.sin(Math.PI*t)*wave+kick*tip*.069
   const h=mix(from,to,t)-tip*curl*.59
   const normal=axis(angle,h)
   const p=root(angle,h)
   const volume=lift*(.58+.42*Math.sin(t*1.7))-.021*(1.-smooth(.0,.321,t))
   p.addScaledVector(normal,volume+lift*kick*tip*.776+.004*Math.sin(6.28*t+turn*4))
   p.x+=tip*tip*(kick>0?.006:0)
   return {p,normal}
 }
 const centers=Array.from({length:rows+1},(_,i)=>frame(i/rows))
 const side=new V(),out=new V(),tangent=new V(),p=new V(),n=new V(),c=new T.Color()
 for(let j=0;j<=rows;j++){
    const t=j/rows,{normal,p:middle}=centers[j]
    const swell=.003+.997*Math.pow(Math.max(0,Math.sin(Math.PI*(t+.111*Math.sin(t*Math.PI)))),.676)
    const span=width*swell*(.96-.131*t)
    const crest=(.0051+width*.128)*Math.pow(swell,.987)
    tangent.subVectors(centers[Math.min(rows,j+1)].p,centers[Math.max(0,j-1)].p).normalize()
    side.crossVectors(tangent,normal).normalize()
    out.crossVectors(side,tangent).normalize()
    for(let i=0;i<=cols;i++){
       const theta=TAU*i/cols
       const x=Math.sin(theta),y=Math.cos(theta)
       const ridge=1-.187*Math.abs(x)
       const swellSide=y>=0?crest*ridge:crest*.76
       p.copy(middle).addScaledVector(side,x*span).addScaledVector(out,y*swellSide)
       const cowl=clamp(.69+.24*normal.y+.107*normal.z,.47,1.)
       c.copy(warm).multiplyScalar(cowl*(.82+.13*y+.23*Math.sin(t*2.42)))
       n.copy(normal).multiplyScalar(.64).addScaledVector(out,y*.81).addScaledVector(side,x*.72).normalize()
       const occl=clamp(.483+.311*y+.183*smooth(.1,.4,t),.31,1)
       const flutter=t*t*t*(s.weight??.0033)
       b.point(p,c,i/cols,t,occl,flutter,tint,n)
    }
 }
 b.join(start,cols,rows)
}

// Where a flick closes it faces along itself. Without that a tip that points at the lens is all edge.
const closes=(t:number,thinner:number,along:number)=>smooth(.55,.9,t)*clamp(thinner/Math.max(along,1e-5),0,1.3)
function flick(b:Draft,a:number,section:number[][],width:number,thickness:number,hue:number) {
 const ray=new V(Math.sin(a),0,Math.cos(a)),azimuth=new V(Math.cos(a),0,-Math.sin(a))
 const guide=new T.CatmullRomCurve3(section.map(([d,h,f])=>ray.clone().multiplyScalar(d).addScaledVector(azimuth,f).setY(h)))
 const w=12,h=22,start=b.count,c=new T.Color(0x522c1b).lerp(new T.Color(0x774528),hue)
 const tangent=new V(),side=azimuth.clone(),out=new V()
 let previous=guide.getTangent(0)
 const q=new T.Quaternion(),bulgeAt=(t:number)=>.005+.995*Math.max(0,Math.sin(Math.PI*(t+.078*Math.sin(t*Math.PI))))**.788
 for(let j=0;j<=h;j++){
   const t=j/h,p=guide.getPoint(t)
   guide.getTangent(t,tangent)
   side.applyQuaternion(q.setFromUnitVectors(previous,tangent))
   previous.copy(tangent)
   side.addScaledVector(tangent,-side.dot(tangent)).normalize()
   out.crossVectors(side,tangent).normalize()
   const bulge=bulgeAt(t),t1=Math.min(1,t+1/h),closing=closes(t,width*(bulgeAt(t-1/h)-bulgeAt(t1)),guide.getPoint(Math.max(0,t-1/h)).distanceTo(guide.getPoint(t1)))
   const root=axis(a,.83)
   for(let i=0;i<=w;i++){
     const phase=TAU*i/w
     const x=Math.sin(phase),y=Math.cos(phase)
     const v=p.clone().addScaledVector(side,width*x*bulge*(1.-.28*t*t)).addScaledVector(out,y*bulge*thickness*(1.-.26*t)*(1.-.29*Math.abs(x)))
     const n=out.clone().multiplyScalar(y).addScaledVector(side,.783*x).addScaledVector(root,.14).addScaledVector(tangent,closing).normalize()
     const tint=c.clone().multiplyScalar(.76+.13*n.y+.16*t)
     b.point(v,tint,i/w,t,.62+.28*Math.sin(t*2.6),t**3*.0097,hue,n)
   }
 }
 b.join(start,w,h)
}

export function chestnut(u:Fields){
 const b=new Draft()
 const r=rng(830879)
 cap(b)
 // Soft nape and short lengths below the ear, covered by longer shingles.
 for(let i=0;i<=19;i++){
    const a=mix(1.82,TAU-1.82,i/19)
    lock(b,{a,from:1.52,to:hairline(a)+r(.069,.271),sweep:r(-.119,.372),wave:r(-.086,.108),
      width:r(.024,.041),lift:r(.009,.022),kick:r(.091,.873),tint:r(.143,.529)})
 }
 for(let j=0;j<2;j++){
   const count=j===0?12:9
   for(let i=0;i<count;i++){
      const a=mix(1.36,TAU-1.46,i/(count-1))+r(-.078,.079)
      const length=j===0?mix(1.706,2.297,smooth(1.24,2.1,Math.abs(wrap(a)))):mix(1.431,1.816,smooth(1.43,2.52,Math.abs(wrap(a))))
      lock(b,{a,from:j===0?.551:.116,to:length+r(-.127,.138),
        width:r(.041,.063)+j*.0081,lift:r(.011,.023)+j*.0081,
        sweep:r(-.73,-.327)*(i===0?-1:1),wave:r(.037,.243),
        kick:i%4===1?r(.941,1.297):r(.0,.42),curl:r(.017,.116),weight:r(.003,.008),tint:r(.325,.761)})
   }
 }
 // Side locks and fringe. Deep valleys between a few long bangs leave the
 // eyebrows and eye contours readable as the head turns.
 for(const [a,start,end,turn,width,lift,kick,swirl] of [
   [-1.239,.57,2.101,.15,.039,.009,-.34,.029],
   [1.257,.56,2.057,-.21,.041,.011,-.067,-.063],
   [-1.33,.16,1.938,-.51,.041,.018,.31,-.078],
   [1.426,.23,1.815,.47,.051,.021,.33,.039],
   [-1.166,.32,1.599,-.51,.054,.018,.2,-.086],
   [.931,.27,1.682,.738,.059,.014,.07,.063],
   [.608,.42,1.45,.35,.066,.017,-.32,.051],
   [-.876,.16,1.587,-.732,.069,.023,.045,.052],
   [.309,.174,1.37,.333,.057,.021,.117,-.023],
   [-.403,.34,1.356,-.26,.069,.019,.06,-.007],
   [-.047,.146,1.524,-.38,.046,.011,-.161,.127],
   [.564,.072,1.579,.747,.052,.034,.39,-.102],
   [-.672,.153,1.476,-.772,.061,.035,-.13,.178],
   [-.231,.103,1.49,-.615,.053,.031,.11,.113]
 ]){
    lock(b,{a,from:start,to:end,sweep:turn,width,lift,kick,wave:swirl,weight:.0041,tint:r(.465,.96)})
 }
 // Longer top layer and silhouette flicks.
 for(const [a,end,turn,width,upturn,kick] of [
   [1.66,1.507,.23,.069,.23,1.087],[1.54,1.84,.38,.064,.404,1.32],
   [2.13,2.13,-.498,.069,.196,.74],[2.61,1.877,-.69,.071,.102,.38],
   [3.03,1.676,-.75,.056,.078,.28],[3.42,1.91,-.52,.068,.116,.24],
   [3.87,1.631,-.502,.062,.146,.426],[4.163,1.813,-.317,.068,.139,.32],
   [4.476,1.697,.145,.069,.248,.79],[4.792,1.21,-.17,.05,.169,.51],
   [2.244,.842,-.768,.066,.265,.74],[3.795,.757,.866,.045,.28,.72],
 ]){
    lock(b,{a,from:.021,to:end,sweep:turn,width,lift:.024,kick,curl:upturn,wave:.04,weight:.0081,tint:r(.75,.98)})
 }
 // Little upturned ends that break the spherical contour.
 flick(b,-1.145,[[.011,.341,-.002],[.054,.397,-.031],[.099,.381,-.044],[.131,.384,-.056],[.14,.414,-.058]],.044,.02,.95)
 flick(b,2.06,[[.046,.337,.04],[.023,.382,.044],[.061,.404,.051],[.073,.436,.047]],.022,.011,.61)
 flick(b,2.18,[[.065,.369,.03],[.143,.326,.029],[.181,.27,.038],[.219,.258,.011],[.25,.277,.001]],.054,.033,.51)
 flick(b,2.37,[[.099,.26,.044],[.17,.247,.036],[.197,.177,.016],[.226,.149,.002],[.247,.162,-.014]],.057,.029,.249)
 flick(b,2.23,[[.121,.194,.003],[.167,.147,.01],[.169,.109,.009],[.188,.088,-.003],[.202,.102,-.01]],.039,.018,.23)
 flick(b,-1.023,[[.034,.369,-.036],[.124,.343,-.015],[.179,.301,-.039],[.213,.285,-.048],[.232,.319,-.062]],.046,.022,.72)
 flick(b,1.141,[[.013,.352,-.031],[.084,.37,-.049],[.164,.33,-.03],[.213,.276,-.001],[.251,.304,.019]],.053,.022,.78)
 flick(b,1.281,[[.136,.266,.041],[.183,.254,.021],[.198,.202,-.017],[.219,.186,-.023],[.263,.214,-.037]],.055,.02,.28)
 flick(b,1.377,[[.139,.16,0],[.172,.143,.021],[.179,.116,.01],[.205,.108,-.011],[.238,.121,-.036]],.034,.014,.196)
 flick(b,-1.514,[[.027,.349,.026],[.116,.363,.015],[.189,.291,-.01],[.217,.275,-.018],[.231,.303,-.029]],.049,.018,.571)
 flick(b,-1.737,[[.131,.192,.025],[.167,.181,.028],[.205,.141,-.009],[.211,.137,-.027],[.212,.16,-.031]],.021,.012,.117)
 for(let i=0;i<11;i++){
    const a=1.44+i*.341
    const h=r(.15,.257),spread=r(.193,.212)
    flick(b,a,[[.024,.349,.011],[.12,.351,-.047],[.174,.302,.031],[.207,h+.039,-.01],[spread,h,-.048]],r(.052,.076),.017,r(.18,.67))
 }
 for(let i=0;i<8;i++){
    const a=1.677+i*.414
    const h=r(.091,.127),d=r(.141,.177)
    flick(b,a,[[.13,.251,-.036],[.18,.214,.043],[.19,.166,.034],[.176,h+.019,-.008],[d,h,-.047]],.032,.015,r(.106,.38))
 }
 const dye=celPaint(u,/*glsl*/`
   // The normals of a lock point away from the head on every side of it. Turned round where one happens to see it from
   // within they would point into the head, and all of it would be edge: white specks, like eyes in his hair.
   n=normalize(N);
   float cut=abs(patchUV.x-.5);
   float line=1.-smoothstep(.007,.031,abs(cut-.32));
   float warm=smoothstep(.34,.68,n.y*.793+A.z*.249);
   float auburn=smoothstep(.27,.49,n.y)*(.54+.41*A.z);
   base=mix(base,base*vec3(1.19,1.14,1.037),warm);
   base*=vec3(.924,1.041,1.026)*(1.-line*.091);
   base+=vec3(.018,.009,.004)*auburn;
   ao=.239+.741*ao;
   rim=.311;
   wrap=.019;
   spice=.44;
 `,{},/*glsl*/`
   float flap=wind*(sin(3.21*t+P.y*7.6)+.51*sin(2.011*t+P.x*5.32));
   P+=A.y*flap*vec3(-.79,.47,.33);
 `)
 return b.mesh(dye,'Chestnut · crown, curls and fringe')
}
