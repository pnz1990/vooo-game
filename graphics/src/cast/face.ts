import * as T from 'three'
import {Draft} from '../art/mesh'
import {V,TAU,profile,smooth,clamp,mix} from '../math'
import {celPaint} from './paint'
import type {Fields} from '../render/field'

// Height above the neck pivot, half breadth, forward reach, nape, offset.
// A shallow orbital hollow separates the rounded cheeks from the brow.
const skull=[
 [.008,.003,.003,.003,.063],[.014,.039,.041,.027,.06],
 [.026,.061,.076,.074,.056],[.048,.099,.099,.098,.047],
 [.077,.129,.124,.121,.034],[.113,.149,.142,.139,.025],
 [.144,.154,.145,.154,.019],[.177,.159,.15,.166,.013],
 [.207,.162,.153,.166,.009],[.241,.16,.153,.177,.005],
 [.277,.147,.142,.164,0],[.313,.111,.119,.134,-.004],
 [.339,.069,.078,.097,-.011],[.356,.013,.015,.021,-.019],[.357,0,0,0,-.019],
]
const g=(a:number)=>Math.exp(-a*a)
function face(){
 const b=new Draft(),p=new V()
 const skin=new T.Color(0xf4bb8e)
 const rows=64,sides=112
 for(let j=0;j<=rows;j++){
    const y=mix(.008,.357,j/rows)
    const breadth=profile(skull,y,1,.92),front=profile(skull,y,2,.98),rear=profile(skull,y,3,.92),origin=profile(skull,y,4,.81)
    for(let i=0;i<sides;i++){
      const a=(i/sides-.5)*TAU,s=Math.sin(a),c=Math.cos(a),x=s*breadth
      const nose=.0126*g(x/.013)*g((y-.111)/.012)+.0063*g(x/.0133)*g((y-.127)/.026)
      const sockets=-.0057*g((Math.abs(x)-.067)/.037)*g((y-.161)/.024)
      const cheek=.0054*g((Math.abs(x)-.098)/.041)*g((y-.105)/.024)
      const lip=.0029*g(x/.032)*g((y-.064)/.009)
      const depth=c<0?rear*c:front*c**.76+smooth(.032,.49,c)*(nose+sockets+cheek+lip)
      p.set(x,y,origin+depth)
      const occlusion=clamp(.94+.079*c-.24*smooth(.205,.277,y)-.19*smooth(.062,.017,y))
      b.point(p,skin,x,y,occlusion,c,1)
    }
 }
 for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
   const a=i+j*sides,n=j*sides+(i+1)%sides
   b.quad(a,n,n+sides,a+sides)
 }
 // Sculpted outer ear, helix, inner curl and lobe. Each ring is offset
 // from the skull normal to retain volume at three-quarter view.
 for(const side of [-1,1]){
    const k=b.count,pink=new T.Color(0xdd7359)
    const rows=[[0,-.014,.1],[.68,-.009,.13],[1,0,.12],[.97,.011,.06],[.836,.015,.173],[.673,.009,.61],[.47,.005,.83],[.26,.007,.56],[0,.01,.51]]
    const center=new V(side*.171,.125,-.018)
    const right=new V(side*.591,-.055,-.821).normalize(),normal=new V(side*.882,.122,.437)
    const n=28
    for(const [width,z,red] of rows)for(let i=0;i<n;i++){
       const a=i*TAU/n,h=width*.048*Math.sin(a)
       const x=.029*width*Math.cos(a)+h*.21-.005
       p.set(0,h,0).addScaledVector(right,x).addScaledVector(normal,z).add(center)
       b.point(p,skin.clone().lerp(pink,red),0,0,.98-.429*red,-1,0)
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
       const aa=k+j*n+i,bb=k+j*n+(i+1)%n
       b.quad(aa,bb,bb+n,aa+n,side<0)
    }
 }
 return b
}

const expression=/*glsl*/`
   spice=.99;wrap=.185;rim=.274;softShadow=.912;
   add=day*vec3(.056,.022,.006)*ao;
   if(A.z>.5&&A.y>.066){
     vec2 p=patchUV;
     float x=abs(p.x);
     float side=sign(p.x);
     float aa=max(.00031,.58*length(fwidth(p)));
     // Blush and a short painted shadow under the sculpted nose.
     vec2 cheek=(vec2(x,p.y)-vec2(.102,.107))/vec2(.036,.018);
     float blush=exp(-dot(cheek,cheek));
     base=mix(base,dye(vec3(1.,.469,.381)),blush*.432);
     float nose=length(vec2(p.x*1.19,p.y-.104-abs(p.x)*.41));
     float noseTip=1.-smoothstep(.0021,.0048,nose);
     base=mix(base,dye(vec3(.738,.36,.218)),noseTip*.64);
     for(int i=-1;i<=1;i++){
       float j=float(i);
       float freckle=length(vec2(x-.092-j*.008,p.y-.112-.0028*j*j));
       base=mix(base,dye(vec3(.689,.315,.175)),.51*(1.-smoothstep(.0007,.0017+aa,freckle)));
     }
     float mx=p.x/.039;
     float my=.068+(.007+.009*joy)*mx*mx+.00094*sin(mx*3.1);
     float mouthD=length(vec2(max(0.,abs(mx)-.94)*.041,p.y-my));
     float smile=1.-smoothstep(.0018-aa*.55,.00226+aa,mouthD);
     float lower=exp(-sq((p.y-my+.0054)/.006))*(1.-smoothstep(.014,.031,x));
     base=mix(base,dye(vec3(.939,.469,.324)),lower*.37);
     base=mix(base,dye(vec3(.29,.105,.092)),smile);
     add*=1.-smile;
     // Eyelid and pupil coordinates are part of the head surface.
     float dx=(x-.066)/.036;
     float dy=p.y-.144+.0017*dx;
     float u=sat(1.-dx*dx);
     float upper=.033*pow(u,.626);
     float lowerLid=-.024*pow(u,.667);
     float lid=mix(lowerLid+.00137*dx,upper,blink);
     float outline=min(lid-dy,dy-lowerLid);
     float boundary=min(outline,(1.-abs(dx))*.03);
     float eye=smoothstep(-aa,aa,boundary)*smoothstep(.04,.16,blink);
     float edge=min(lid-dy,dy-lowerLid);
     float irisDist=length(vec2((x-.062-side*gaze.x)/.0236,(dy-.004-gaze.y)/.0296));
     float irisSoft=aa/.0256;
     float iris=1.-smoothstep(.959-irisSoft,1.+irisSoft,irisDist);
     float pupil=1.-smoothstep(.483-irisSoft,.526+irisSoft,irisDist);
     float honey=sat(.287-dy*21.);
     vec3 amber=mix(vec3(.153,.076,.068),vec3(.737,.382,.116),honey);
     amber+=vec3(.153,.112,.049)*smoothstep(.476,.78,irisDist)*honey;
     amber=mix(amber,vec3(.192,.087,.061),smoothstep(.799,.956,irisDist));
     amber=mix(amber,vec3(.089,.047,.056),pupil);
     vec3 sclera=mix(vec3(.838,.749,.73),vec3(1.,.979,.891),smoothstep(0.,.006,edge));
     vec3 eyeball=mix(sclera,amber,iris);
     eyeball*=.766+.234*smoothstep(.0,.021,lid-dy);
     float large=length(vec2(x-.061+side*.009,dy-.014));
     float tiny=length(vec2(x-.062-side*.008,dy+.012));
     float gleam=1.-smoothstep(.0041-aa*.4,.0054+aa,large);
     gleam+=.69*(1.-smoothstep(.0011,.0027+aa,tiny));
     eyeball=mix(eyeball,vec3(1.,.994,.954),sat(gleam));
     vec3 eyePaint=dye(eyeball);
     base=mix(base,eyePaint*.79,eye);
     add=mix(add,eyePaint*(.09+.47*day),eye);
     float width=(.00221+.00302*sat(.41+dx*.77))*(1.-smoothstep(.77,1.1,abs(dx)));
     float lashD=abs(dy-lid);
     float lash=(1.-smoothstep(width-aa*.41,width+aa,lashD))*(1.-smoothstep(.95,1.036,abs(dx)));
     float brow=.202+.003*sin(3.12*(dx+.47)+side*.17)+.003*joy+.005*(1.-blink);
     float browWidth=.0051*pow(sat(1.-dx*dx*.84),.68)*(.91-.31*dx);
     float browD=abs(p.y-brow);
     float browPaint=(1.-smoothstep(browWidth-aa*.49,browWidth+aa,browD))*(1.-smoothstep(1.,1.08,abs(dx)));
     float liner=max(lash,browPaint);
     base=mix(base,dye(mix(vec3(.262,.131,.082),vec3(.146,.071,.061),lash)),liner);
     add*=1.-liner;
     float temple=smoothstep(.54,.85,A.y);
     wrap+=.15*temple;
   }
`

export class Face{
  blink={value:1}
  gaze={value:new T.Vector2()}
  joy={value:.48}
  mesh
  constructor(u:Fields){
    const mat=celPaint(u,expression,{blink:this.blink,gaze:this.gaze,joy:this.joy})
    mat.fragmentShader='uniform float blink,joy;\nuniform vec2 gaze;\n'+mat.fragmentShader
    this.mesh=face().mesh(mat,'Vooo · face and ears')
  }
  animate(t:number,emotion:number=0){
    const time=(t+1.16)%6.71
    const closed=(mark:number)=>1-smooth(.016,.098,Math.abs(time-mark))
    this.blink.value=1-Math.max(closed(2.96),closed(5.52),closed(5.8)*.76)
    this.gaze.value.set(.0039*Math.sin(t*.93)+.0016*Math.sin(t*2.37),.0019*Math.sin(t*.88+.7))
    this.joy.value=.437+.14*Math.sin(t*1.21)+emotion*.377
  }
}
