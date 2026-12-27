import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {V,clamp,rng,smooth,TAU} from '../math'
import {Draft} from '../art/mesh'
import {loft} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {blade} from '../art/petals'
import {celPaint} from './paint'
import type {Fields} from '../render/field'

// Pip is the firefly seed from src/render/art/portraits.ts. Light comes
// from within the kernel. The little face is painted on the curved husk.
function heart(u:Fields,pulse:T.IUniform,openEye:T.IUniform,joy:T.IUniform){
  const b=new Draft()
  loft(b,[
    [-.159,0,0],[-.149,.037,.031],[-.129,.074,.067],[-.098,.104,.101],
    [-.044,.131,.124],[.003,.136,.129],[.059,.127,.122],[.103,.103,.094],
    [.139,.066,.063],[.159,.022,.025],[.171,.002,0]
  ],0xffbd29,{segments:72,steps:4,flatten:.964,
    deform:(p,a,y)=>{
      const f=.00221*Math.cos(6*a)*smooth(.033,.11,Math.abs(y))
      p.x+=f*Math.sin(a);p.z+=f*Math.cos(a)
      p.z-=.019*smooth(.083,.174,y)
    },
    mask:(a,y)=>[1,y,Math.cos(a)]})
  const mat=celPaint(u,/*glsl*/`
    float x=(patchUV.x-.5)*6.283185*.137;
    float y=A.y;
    vec3 v=normalize(cameraPosition-P);
    float fresnel=sat(1.-dot(n,v));
    float heat=sat(.603+.22*n.y+.136*dot(n,keyLight)-.72*fresnel);
    vec3 amber=vec3(.978,.267,.016);
    vec3 pollen=vec3(1.43,.871,.126);
    vec3 light=mix(amber,pollen,smoothstep(.006,.53,heat));
    light=mix(light,vec3(1.58,1.319,.56),smoothstep(.47,.99,heat));
    float edge=smoothstep(.531,.941,fresnel);
    light+=edge*vec3(1.07,.524,.106);
    float ember=1.-smoothstep(-.155,-.065,y);
    light+=ember*vec3(.198,.231,.173);
    float scallop=.009*cos(115.*x);
    float r=abs(y+.091-scallop);
    float lace=(1.-smoothstep(.001,.0036,r))*(1.-smoothstep(-.087,.015,y));
    vec2 bud=vec2(fract(18.303*x+.5)-.5,(y+.117)*22.);
    lace+=1.-smoothstep(.096,.21,abs(bud.x)+abs(bud.y));
    light+=lace*vec3(.27,.367,.279);
    light*=.936+.126*pulse;
    if(A.z>.24){
       float ax=abs(x);
       float aa=max(.00027,fwidth(x)*.47);
       vec2 eye=vec2(ax-.054,y-.017);
       float bend=.011*(1.-openEye)*sq(eye.x/.022);
       float arch=(1.-openEye)*.007-bend;
       float d=length(vec2(eye.x,(eye.y-arch)*.019/(.0048+.0231*openEye)));
       float line=1.-smoothstep(.019-aa,.019+aa,d);
       float cheek=length(vec2((ax-.098)*.8,(y+.028)*1.31));
       light=mix(light,vec3(1.02,.198,.044),.7*(1.-smoothstep(.007,.031,cheek)));
       float glint=length(eye-vec2(-.005*sign(x),.01));
       float hit=(1.-smoothstep(.0041,.007+aa,glint))*openEye;
       vec3 iris=mix(vec3(.046,.012,.009),vec3(.249,.062,.011),smoothstep(.002,.025,-eye.y));
       vec3 eyes=mix(iris,vec3(1.32,1.27,.869),hit);
       float smile=length(vec2(max(0.,ax-.027),y+.059-.013*sq(clamp(x/.027,-1.,1.))));
       float grin=length(vec2(x*.689,(y+.053)*1.24));
       float lip=max(1.-smoothstep(.0041-aa,.0063+aa,smile),joy*(1.-smoothstep(.013,.018,grin)));
       light=mix(light,vec3(.134,.033,.016),lip);
       light=mix(light,eyes,line);
    }
    base=light; diffuseOnly=1.;rim=0.;
  `,{pulse,openEye,joy})
  mat.fragmentShader='uniform float pulse,openEye,joy;\n'+mat.fragmentShader
  const m=b.mesh(mat,'Pip · heart of the seed')
  m.userData.noShade=true
  return m
}

function sprout(u:Fields){
  const b=new Draft(),r=new V(.012,.025,-.003)
  sweep(b,[ring(new V(0,-.028,.012),.016),ring(r,.011),ring(new V(.034,.057,-.001),.008),
    ring(new V(.063,.065,.007),.005)],new T.Color(0x458039),{sides:9,divisions:11})
  const a=new T.Color(0x377838),c=new T.Color(0x93dc40)
  blade(b,new V(.031,.055,0),new V(.163,.118,.035),new V(.001,.009,-.02),new V(-.013,.031,.018),
    a,c,{cols:6,rows:11,crease:.25,taper:.651})
  blade(b,new V(.011,.025,-.004),new V(-.066,.057,-.079),new V(0,.023,-.021),new V(-.011,.022,.011),
    a,c,{cols:4,rows:8,crease:.25})
  sweep(b,[ring(new V(.041,.062,.001),.0047),ring(new V(.094,.094,.003),.0028),
      ring(new V(.154,.117,.032),.0014)],new T.Color(0xd3ff5e),{sides:6,divisions:9})
  const shoot=b.mesh(celPaint(u,'wrap=.312;add=base*.25;rim=.252;'),'Green shoot')
  shoot.userData.noShade=true
  return shoot
}

// Curved paired vanes sweep backwards from a single joint. Their veins
// are defined in the wing's own coordinates so the markings flex with it.
function vanes(side:number,pulse:T.IUniform){
  const b=new Draft()
  for(const small of [false,true]){
    const first=b.count
    const rows=24,cols=10
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
       const v=(j+.002)/(rows+.004),x=i/cols*2-1
       const wave=Math.sin(Math.PI*v)
       const chord=(small?.062:.084)*Math.pow(wave,.57)*(.629+.782*v)
       const along=(small?.244:.336)*v
       const bend=small?-.108*v-.037*wave:.206*v+.019*wave
       const point=new V(side*(along+(small?.42:-.41)*x*chord),bend+x*chord,
           -.071*v+.044*wave-.037*wave*x*x-(small?.024:0))
       b.point(point,new T.Color(0xffffff),x,v,1,Number(small),side)
    }
    b.join(first,cols,rows,side<0)
  }
  const mat=new T.ShaderMaterial({
    uniforms:{pulse},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:/*glsl*/`
       attribute vec3 mask;
       varying vec3 ink;
       varying float sheen;
       void main(){
         ink=vec3(uv,mask.y);
         vec4 p=modelMatrix*vec4(position,1.);
         sheen=abs(dot(normalize(mat3(modelMatrix)*normal),normalize(cameraPosition-p.xyz)));
         gl_Position=projectionMatrix*viewMatrix*p;
       }`,
    fragmentShader:/*glsl*/`
       uniform float pulse;
       varying vec3 ink;
       varying float sheen;
       void main(){
         float x=ink.x,v=ink.y;
         float w=(1.-abs(x))*sqrt(max(.0,sin(v*3.14159)));
         float aa=max(.003,fwidth(w));
         float edge=1.-smoothstep(.04,.074+aa,w);
         float mid=abs(x-.157+.213*sin(v*5.));
         float branches=abs(fract(v*4.1-abs(x)*.411+.732)-.5);
         float veins=max(1.-smoothstep(.013,.028+aa,mid),(.45+.26*v)*(1.-smoothstep(.007,.016+.36*aa,branches)));
         float bead=length(vec2((x+.152)*.6,(v-.818)*3.));
         float spot=1.-smoothstep(.083,.128+aa,bead);
         float opal=pow(1.-sheen,2.)+.27*pulse;
         vec3 membrane=mix(vec3(.193,.737,1.003),vec3(.962,1.527,1.41),v+.32*opal);
         vec3 c=mix(membrane,vec3(1.342,1.533,1.436),.805*veins);
         c=mix(c,vec3(.461,1.223,1.46),edge);
         c=mix(c,vec3(1.781,1.654,.834),spot);
         float alpha=clamp(.523+.238*opal+.382*edge+.256*veins+.349*spot-.097*ink.z,0.,1.);
         gl_FragColor=vec4(c,alpha);
       }`
  })
  const wing=b.mesh(mat,'Dew wings')
  wing.position.set(side*.058,.042,-.066)
  wing.userData.noShade=true
  // See-through, and yet one looks at them and not at what is behind.
  wing.userData.follow=true
  return wing
}

function corona(pulse:T.IUniform,call:T.IUniform){
  const mat=new T.ShaderMaterial({
     depthWrite:false,transparent:true,blending:T.AdditiveBlending,
     uniforms:{pulse,call},
     vertexShader:/*glsl*/`
       varying vec2 v;
       uniform float call,pulse;
       void main(){
          v=uv*2.-1.;
          vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
          c.xy+=v*(.553+call*.207+.039*pulse);
          gl_Position=projectionMatrix*c;
       }`,
     fragmentShader:/*glsl*/`
       varying vec2 v;
       uniform float call,pulse;
       void main(){
         float d=length(v);
         float a=.41*exp(-13.4*d*d)+.159*exp(-4.8*d*d)+.281*exp(-44.*d*d);
         a*=(.83+.37*pulse+call*.45)*(1.-smoothstep(.762,.99,d));
         gl_FragColor=vec4(1.297,.613,.112,a);
       }`
  })
  const m=new T.Mesh(new T.PlaneGeometry(1.68,1.68),mat)
  m.renderOrder=2
  m.name='Pip · firelight';m.userData.noShade=true
  return m
}

function sparks(u:Fields){
  const b=new Draft(),r=rng(369897)
  for(let j=0;j<19;j++){
     const a=r(0,TAU),p=r(),k=b.count
     const size=r(.006,.019)
     const tint=new T.Color(j%4===0?0x86ffff:0xffdf74)
     for(let i=0;i<8;i++){
        const theta=i*TAU/8,l=i%2?.229:1
        b.point(new V(l*size*Math.sin(theta)*.691,l*size*Math.cos(theta),0),tint,p,a,.986,0,j)
     }
     b.point(new V(),new T.Color(0xfff9cf),p,a,1,0,j)
     for(let i=0;i<8;i++)b.triangle(k+i,k+8,k+(i+1)%8)
  }
  const stars=b.mesh(celPaint(u,'add=base*1.5;rim=0.;',{},/*glsl*/`
    float f=fract(uv.x+t*.61);
    float a=uv.y+t*1.014;
    vec3 mote=vec3(cos(a),.531-f,sin(a))*(.194+uv.x*.222);
    mote.y-=f*f*.146;
    float size=sin(3.141593*f)*(.69+.31*sin(t*7.+uv.y));
    mote.z-=.151;
    P=(modelMatrix*vec4(mote,1.)).xyz;
    P+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*position.x*size;
    P+=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)*position.y*size;
  `),'Firefly dust')
  stars.geometry.boundingSphere!.radius=.6
  stars.userData.noShade=true
  return stars
}

/** The layer of what is painted when all else is done. No other has it (`shadow.ts` takes 1 to 18, `shadowplay.ts` 30). */
export const airy=29
export class Pip {
 node=new T.Group()
 heart=new T.Group()
 wings:T.Mesh[]=[]
 tip:T.Mesh
 openEye={value:1}
 pulse={value:0}
 joy={value:0}
 call={value:0}
 private outside={value:false}
 private occluders:T.IUniform={value:null}
 constructor(readonly u:Fields){
   this.node.name='Pip · faery of the First Song'
   this.tip=sprout(u)
   this.tip.position.set(0,.147,-.016)
   const kernel=heart(u,this.pulse,this.openEye,this.joy)
   this.heart.add(kernel,this.tip,corona(this.pulse,this.call),sparks(u))
   for(const side of [-1,1]){
      const wing=vanes(side,this.pulse)
      this.heart.add(wing);this.wings.push(wing)
   }
   this.node.add(this.heart)
   // The lake resolves opaque depth. If the translucent wings are in the
   // opaque colour buffer, water behind them is drawn over them. Blend
   // just these three meshes afterwards, testing the same landscape depth.
   for(const mesh of this.heart.children){
      if(!(mesh instanceof T.Mesh)||!mesh.material.transparent)continue
      const mat=mesh.material as T.ShaderMaterial
      mat.uniforms.afterLake=this.outside
      mat.uniforms.opaqueZ=this.occluders
      mat.fragmentShader='uniform bool afterLake;uniform sampler2D opaqueZ;\n'+mat.fragmentShader.replace(
        'void main(){','void main(){ if(afterLake&&gl_FragCoord.z>texelFetch(opaqueZ,ivec2(gl_FragCoord.xy),0).r+.000001)discard;')
   }
 }
 outdoors(active:boolean){
    this.outside.value=active
    this.occluders.value=null
    for(const mesh of this.heart.children)if(mesh instanceof T.Mesh&&mesh.material.transparent){
       mesh.layers.set(active?airy:0)
    }
 }
 finish(renderer:Painter,camera:T.Camera,depth:T.DepthTexture){
    if(!this.outside.value||!this.node.visible)return
    const mask=camera.layers.mask,clear=renderer.autoClear
    this.occluders.value=depth
    camera.layers.set(airy)
    renderer.autoClear=false
    renderer.render(this.heart,camera)
    renderer.autoClear=clear
    camera.layers.mask=mask
 }
 animate(t:number,flight=0,turn=0,call=0){
    const now=(t+.247)%6.581
    this.openEye.value=smooth(.021,.114,Math.min(Math.abs(now-3.81),Math.abs(now-.611)))
    this.call.value=clamp(call)
    this.joy.value=smooth(.27,.94,this.call.value)
    this.pulse.value=.48+.47*Math.sin(t*3.14)+.86*call
    const air=clamp(flight)
    const phase=23.1*t+.184*Math.sin(4*t)
    this.heart.position.set(0,.222+.04*Math.sin(3.12*t)+.037*(1-air),0)
    this.heart.rotation.set(-.091+.048*Math.sin(3.38*t),.091*Math.sin(.81*t)+turn,.104*Math.sin(2.038*t))
    this.tip.rotation.z=.094*Math.sin(4.371*t)
    this.tip.rotation.x=.031*Math.sin(phase)
    for(let i=0;i<this.wings.length;i++){
       const s=i===0?-1:1
       const wing=this.wings[i]
       const beat=Math.sin(phase+s*.038)
       wing.rotation.set(.057+.19*Math.cos(phase),s*(.203+.137*air+(.367+.173*air)*beat),
           s*(.066+.147*Math.cos(phase)),'YXZ')
    }
    const light=this.u.pipLight
    if(light){
       const p=this.node.position
       light.value.set(p.x,p.y+this.heart.position.y,p.z,(.76+.26*this.pulse.value+.94*call)*(this.node.visible?1:0))
    }
 }
}
