import * as T from 'three'
import {TAU,V,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {blade,shed} from '../../src/art/petals'
import {meadowMaterial} from '../../src/art/meadow'
import type {Fields} from '../../src/render/field'
import {celPaint} from '../../src/cast/paint'

// Long bladed leaves break up the outline of a wind flower. Floating
// petals trace the rotating column of warm air, even when seen from above.
export function poppy(u:Fields,sleeper=false){
   const g=new T.Group(),fan=new Draft(),face=new Draft(),petals=new Draft(),stream=new Draft()
   const r=rng(89132),bud=new Draft(),ink=new T.Color()
   const c0=new T.Color(0x165050),c1=new T.Color(0x92c45b)
   for(let i=0;i<22;i++){
      const a=i*2.40001+r(-.151,.151)
      const long=new V(Math.cos(a),0,Math.sin(a))
      const across=new V(-long.z,0,long.x)
      blade(fan,new V(0,-.053,0),long.clone().multiplyScalar(r(.76,1.35)).setY(r(.029,.316)),
        new V(0,r(.014,.234),0),across.multiplyScalar(r(.124,.273)),c0,c1,
        {rows:8,cols:4,crease:.249,curl:.173,wind:.23,weight:.62,fine:true})
   }
   loft(face,[[-.06,.217,.217],[.23,.213,.213],[.307,.41,.41],[.391,.42,.42],[.439,.312,.312],[.456,0,0]],0xc55929)
   for(let j=0;j<71;j++){
      const a=j*2.39993,l=Math.sqrt(j/70)*.37
      const p=new V(Math.sin(a)*l,.473-.054*(j/70)**3,Math.cos(a)*l)
      oval(face,p,.038,.046,.038,j%5?0xffc242:0xffef81,{segments:7,steps:3})
   }
   for(let j=0;j<3;j++)for(let i=0;i<14;i++){
     const a=i*TAU/14+j*.191
     const l=new V(Math.cos(a),0,Math.sin(a)),s=new V(-l.z,0,l.x)
     blade(petals,l.clone().multiplyScalar(.21).setY(.229+.031*j),
       l.clone().multiplyScalar((1.031-.15*j)*r(.94,1.12)).setY(r(.32,.53)+.086*j),
       new V(.018,r(-.041,.092),.02),s.multiplyScalar(.166-.019*j),
       new T.Color(j===0?0xc53d2b:0xff761d),new T.Color(j===2?0xffeb7c:0xffb83b),
       {rows:9,cols:6,crease:-.19,curl:.26,taper:.54,wind:.21,fine:true})
     if(sleeper)blade(bud,l.clone().multiplyScalar(.19).setY(.221+.021*j),
       l.clone().multiplyScalar(.123-.033*j).setY(1.043+.063*j+.031*Math.sin(3*a)),
       l.clone().multiplyScalar(.347-.057*j).setY(-.092),s.normalize().multiplyScalar(.192-.019*j),
       new T.Color(0x53549b),new T.Color(0xf09596),{rows:9,cols:6,taper:.62,curl:.35,crease:-.38,fine:true})
   }
   for(let i=0;i<42;i++){
      const a=r(0,TAU),h=r(),rad=r(.339,.986)
      const v=new V(Math.cos(a),0,Math.sin(a)).multiplyScalar(rad)
      const c=new T.Color(i%3?0xfffbba:0x91f5db)
      const len=r(.031,.11)
      shed(stream,(x,z,rise,tone)=>stream.point(new V(v.x+x*len*1.3,rise*len*1.3,v.z+z*len*1.3),ink.copy(c).multiplyScalar(tone),h,tone,.989,v.x,v.z))
   }
   // Every petal turns over and over on its way up. It opens out of nothing, and is gone before it could be seen to stop.
   const wind=celPaint(u,'add=base*(.40+.42*abs(dot(n,normalize(P-cameraPosition))));',{},`
     float h=fract(t*.53+uv.x);
     float a=t*2.85+h*2.31,b=t*2.7+uv.x*43.,c=t*1.9+uv.x*71.;
     mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a)),over=mat2(cos(b),sin(b),-sin(b),cos(b)),round=mat2(cos(c),sin(c),-sin(c),cos(c));
     vec3 own=vec3(position.x-A.y,position.y,position.z-A.z)*smoothstep(0.,.2,h)*smoothstep(1.,.72,h);
     own.yz=over*own.yz;own.xz=round*own.xz;N.yz=over*N.yz;N.xz=round*N.xz;
     vec2 rad=spin*A.yz*(1.-h*.44);
     P+=vec3(rad.x,.34+3.211*h,rad.y)+own-position;
   `)
   const draft=stream.mesh(wind,'Rising pollen')
   draft.geometry.boundingSphere!.radius=4.1
   draft.userData.noShade=true
   // So large a petal lets the sun through: turned away or in a shadow it glows orange. Gold in blue light would be olive.
   const silk=meadowMaterial(u,true)
   silk.fragmentShader=silk.fragmentShader.replace('thin=.22;','thin=.74;base*=mix(vec3(1.),vec3(1.24,.70,.44),max(sat(.34-1.5*dot(n,keyLight)),.9-.9*shadeAt(P+.05*keyLight,n)));')
   const petal=petals.mesh(silk,'Poppy petals')
   const heart=face.mesh(celPaint(u,'add=base*.273;'),'Flower heart')
   g.add(fan.mesh(meadowMaterial(u),'Sail leaves'),heart,petal,draft)
   if(sleeper){
      // Pair the same ribs in the furled bud and open bloom. Stagger
      // their release from the outer sepals to the curls in the centre.
      const closed=bud.geometry()
      for(const key of ['position','normal','color']){
         petal.geometry.setAttribute('bud_'+key,closed.getAttribute(key))
      }
      const mat=petal.material as T.ShaderMaterial
      const bloom={value:0}
      mat.uniforms={...mat.uniforms,bloom}
      mat.vertexShader=`
      attribute vec3 bud_position,bud_normal,bud_color;
      uniform float bloom;
      `+mat.vertexShader.replace('P=(modelMatrix',`
        float wait=.074+.21*sin(5.*atan(position.x,position.z))+.15*uv.y;
        float open=smoothstep(.0,.838,bloom*(1.042+.113*uv.y)-max(0.,wait)*.51);
        transformed=mix(bud_position,position,open);
        transformed.y+=sin(open*3.14159)*.291*uv.y;
        objectNormal=mix(bud_normal,normal,open);
        C=mix(bud_color,C,open);
        P=(modelMatrix`)
      petal.geometry.boundingSphere!.radius=2.04
      g.userData.flower=(v:number)=>{
         bloom.value=v
         draft.visible=v>.481
         heart.visible=v>.13
         heart.scale.setScalar(.35+.65*v)
      }
   }
   return g
}
