import * as T from 'three'
import {V,rng,TAU,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Run} from '../game/run'
import {flight} from '../game/flight'

export function germ(u:Fields){
   const b=new Draft(),p=new V(0,.247,0)
   oval(b,new V(),.136,.189,.138,0xffb94a,{segments:11,steps:6})
   piping(b,[new V(),new V(-.048,.147,0),p],.026,0xe8da68)
   for(const side of [-1,1]){
      const h=side>0?.59:.441
      const leaf=new V(side*.34,h,.019)
      petal(b,p,leaf,new V(side*.063,-.129,.041),side>0?0xa4f18d:0x66cb95,new V(0,.063,.033))
      piping(b,[p,p.clone().lerp(leaf,.5).add(new V(0,.057,.039)),leaf],.009,0xffeda8,4)
   }
   const seed=b.mesh(celPaint(u,'add=base*.9;'),'Sleeping seed')
   seed.userData.noShade=true
   return seed
}

// A fine, tapering brushstroke. Adjacent strokes have different periods so
// the fastest eddies overtake the longer sweeps above the water.
export function streams(u:Fields,from:V,to:V,wake=false,loft?:number){
   const b=new Draft(),r=rng(wake?19467:39265)
   for(let j=0;j<(wake?9:14);j++){
      const start=b.count,phase=r(),radius=r(.477,1.219)
      const w=r(.009,.034)*(wake?1.72:1)
      const tone=new T.Color(wake?j%3?0xffcb55:0xfff1bf:j%3?0xffedb5:0xc4fff7)
      const speed=r(.279,.446)
      const width=r(.079,.243)
      const count=74
      for(let i=0;i<=count;i++){
         const f=i/count,angle=phase*TAU+f*(wake?9:14.19),arc=Math.sin(f*Math.PI)
         const p=new V()
         if(wake){
            p.lerpVectors(from,to,f)
            p.y+=.92+arc*2.89+radius*arc*Math.sin(angle)
            const swell=radius*.831*arc*Math.cos(angle)
            p.x+=swell;p.z-=swell
         }else{
            flight(p,from,from,to,f,loft)
            const l=radius*(1+.19*Math.sin(f*10.9+phase))
            p.x+=l*Math.cos(angle);p.z+=l*Math.sin(angle)
            p.y+=.53+l*.329*Math.sin(angle)
         }
         for(const side of [-1,1]){
            const point=p.clone().add(new V(w*side*Math.sin(angle),w*side*.415,-w*side*Math.cos(angle)))
            b.point(point,tone,side,f,phase,speed,width)
         }
      }
      b.join(start,1,count)
   }
   const flow={value:0}
   const mat=new T.ShaderMaterial({uniforms:{...u,age:flow},transparent:true,side:T.DoubleSide,depthWrite:false,
      vertexColors:true,vertexShader:`
      attribute vec3 mask;
      uniform float t;
      varying vec2 coord;
      varying vec3 ink,times;
      varying float clear;
      void main(){
         vec3 p=position;
         p.xz+=.038*sin(vec2(t*2.1+p.y,t*3.31+p.x));
         coord=uv;ink=color;times=mask;
         // Right before the lens a hair of wind would be a beam.
         clear=smoothstep(.9,2.8,distance(p,cameraPosition));
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:`
      uniform float age,t;
      varying vec2 coord;
      varying vec3 ink,times;
      varying float clear;
      void main(){
         float phase=${wake?'age*.986-.271*times.x':'fract(t*times.y+times.x)*1.21-.03'};
         float h=(phase-coord.y)/times.z;
         float pulse=4.*h*(1.-h);
         if(pulse<=0.)discard;
         float rim=smoothstep(0.,.287,pulse-abs(coord.x)*.871);
         float edge=smoothstep(0.,.047,min(coord.y,1.-coord.y));
         gl_FragColor=vec4(ink*${wake?'2.41':'1.47'},rim*edge*${wake?'.89':'.593'}*smoothstep(.01,.32,age)*clear);
      }`})
   mat.forceSinglePass=true
   const strokes=b.mesh(mat,wake?'Song of the seed':'Upward wind')
   strokes.renderOrder=31
   strokes.userData.noShade=true
   return {strokes,flow}
}

export function flowerWind(u:Fields,run:Run,group:T.Group){
   const valve=run.book.get('valve'),lift=run.book.get('wind3')
   const seed=germ(u),song=streams(u,valve.at,lift.at,true),wind=streams(u,lift.at,lift.target!)
   const currents=['wind4','wind5'].map(id=>{
      const o=run.book.get(id)
      const jet=streams(u,o.at,o.target!,false,id==='wind4'?3.641:undefined)
      jet.flow.value=1
      group.add(jet.strokes)
      return {at:o.at,mesh:jet.strokes}
   })
   group.add(seed,song.strokes,wind.strokes)
   return (t:number)=>{
      const time=run.trail.opened.get('valve')
      const age=time===undefined?-1:run.t-time
      const p=run.hero.p
      for(const jet of currents)jet.mesh.visible=jet.at.distanceToSquared(p)<52*52
      seed.visible=age<.44&&p.distanceToSquared(valve.at)<53*53
      if(seed.visible){
         seed.rotation.y=t*1.936
         seed.position.copy(valve.at).y+=.932+.105*Math.sin(t*2.9)+.884*smooth(.04,.44,age)
         seed.scale.setScalar(Math.max(.001,1-smooth(0,.44,age)))
      }
      song.strokes.visible=age>=0&&age<1.74
      song.flow.value=age
      wind.strokes.visible=age>1.41&&p.distanceToSquared(lift.at)<48*48
      wind.flow.value=age-1.41
   }
}

export function windSeal(u:Fields){
   const root=new T.Group(),slate=new Draft(),compass=new Draft()
   const shine=root.userData.shine={value:0}
   const rad=.843
   const disc=new T.Color(0x39555b)
   for(let j=0;j<=6;j++){
      const x=j/6
      for(let i=0;i<=54;i++){
         const a=i*TAU/54,r=rad*(.001+Math.min(1,x*1.2))
         slate.point(new V(r*Math.cos(a),x<1?.08-.06*x*x:-.33,r*Math.sin(a)),disc,i/54,x,1)
      }
   }
   slate.join(0,54,6)
   for(let k=0;k<6;k++){
      const a=k*TAU/6
      const at=(angle:number,r:number)=>new V(r*Math.cos(a+angle),.091-.056*r*r,r*Math.sin(a+angle))
      petal(compass,at(.11,.129),at(.86,.59),at(.11,.116).setY(0),k%2?0x85e2cb:0xffcf75)
      piping(compass,Array.from({length:9},(_,i)=>at(.026+i*.122,.671)),.018,0xffc866,5,1)
   }
   const brass=celPaint(u,'add=base*shine;',{shine})
   brass.fragmentShader='uniform float shine;\n'+brass.fragmentShader
   const lines=compass.mesh(brass,'Turning leaves')
   lines.userData.noShade=true
   root.add(slate.mesh(celPaint(u),'Wind landing'),lines)
   return root
}
