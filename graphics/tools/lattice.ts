import * as T from 'three'
import type {Painter} from '../src/gpu/painter'

// What an island throws back of the light, worked out from the island itself. `survey` cuts it into slices one voxel thick
// and lets the real paints colour them from six sides, so leaves let light through, bricks are red and moss is green without
// anybody having to say so. `solve` follows the light from there. Only `tools/lattice.mjs` comes by here, never the game.
export interface Box{x:number;y:number;z:number;w:number;h:number;d:number}
export interface Survey{box:Box;size:number;n:readonly [number,number,number];
   /** For each of the six sides of a voxel: its colour, how much of it is filled, and which way it faces. */
   ink:Uint8Array[];lean:Int8Array[];fire:Uint8Array[]}
interface Isle{g:{renderer:Painter;scene:T.Scene;u:Record<string,T.IUniform>}}
const ways=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]] as const
/** The paints say what they are made of instead of how bright they are. */
function honest(m:T.ShaderMaterial,mode:T.IUniform){
   const probe=/*glsl*/`
vec3 probeBase=vec3(-1.),probeWay=vec3(0.);
vec3 probed(vec3 radiance,vec3 P){
   if(probeMode<.5)return probeBase.x<0.?min(radiance*.75,vec3(.8)):probeBase;
   if(probeMode>1.5)return max(radiance,vec3(0.));
   vec3 g=cross(dFdx(P),dFdy(P));g=dot(g,g)<1e-12?vec3(0.):normalize(g);
   vec3 eye=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
   if(dot(g,eye)<0.)g=-g;
   return g*.5+.5;
}
`
   let f=m.fragmentShader
   if(!f.includes('vec3 air(vec3 radiance, vec3 P){')||f.includes('probeMode'))return false
   f=f.replace('vec3 air(vec3 radiance, vec3 P){',probe+'vec3 air(vec3 radiance, vec3 P){\n if(probeMode>-1.)return probed(radiance,P);')
   f=f.replace('  vec3 v=normalize(cameraPosition-p);\n  vec3 key=keyLight;','  probeBase=base;\n  vec3 v=normalize(cameraPosition-p);\n  vec3 key=keyLight;').replace(' vec3 toEye=normalize(cameraPosition-p);\n',' probeBase=base;\n vec3 toEye=normalize(cameraPosition-p);\n')
   // Leaves keep a third of their colour with every light out, and what faces down the light of the ground: neither of them burns.
   f=f.replace('colour*=mix(.34,1.,indirect)*','colour*=(probeMode>1.5?0.:mix(.34,1.,indirect))*').replace('sunlit+=pigment*moodGround*','sunlit+=(probeMode>1.5?0.:1.)*pigment*moodGround*')
   m.fragmentShader='uniform float probeMode;\n'+f;m.uniforms={...m.uniforms,probeMode:mode};m.needsUpdate=true
   return true
}
export async function survey({g}:Isle,box:Box,size:number,skip:RegExp,lit:Record<string,number>={},apart?:RegExp):Promise<Survey>{
   const {renderer:R,scene,u}=g,n=[box.w,box.h,box.d].map(v=>Math.round(v/size)) as [number,number,number],[nx,ny,nz]=n,mode={value:0}
   // Whatever is not there for good, or cannot be asked, stays out of it.
   const put:[T.Object3D,number][]=[],told=new Set<T.Material>()
   scene.traverse(o=>{
      let name='';for(let p:T.Object3D|null=o;p;p=p.parent)name+=p.name+' < '
      const m=(o as T.Mesh).isMesh?[(o as T.Mesh).material].flat()[0] as T.ShaderMaterial:undefined
      put.push([o,o.layers.mask])
      if(m&&!told.has(m)&&(m as T.ShaderMaterial).isShaderMaterial&&!m.transparent&&honest(m,mode))told.add(m)
      const out=!m||!told.has(m)||(o as unknown as T.SkinnedMesh).isSkinnedMesh||skip.test(name)||!!apart?.test(name)
      o.layers.mask=out?0:1
   })
   scene.updateMatrixWorld(true)
   const fine=2,total=nx*ny*nz,ink=ways.map(()=>new Uint8Array(4*total)),lean=ways.map(()=>new Int8Array(3*total)),fire=ways.map(()=>new Uint8Array(3*total)),old=new T.Color(),alpha=R.getClearAlpha();R.getClearColor(old)
   const lamps={sunlight:0,indirect:0,exposure:0,...lit},was=Object.fromEntries(Object.keys(lamps).filter(k=>u[k]).map(k=>[k,u[k].value]))
   u.isMirror.value=0;u.pipLight.value.w=0;u.followTarget.value.w=0
   for(const [side,w] of ways.entries()){
      const axis=side>>1,plus=w[axis]>0,[a,b]=axis===0?[nz,ny]:axis===1?[nx,nz]:[nx,ny]
      const into=new T.WebGLRenderTarget(a*fine,b*fine,{type:T.HalfFloatType,depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
      const eye=new T.OrthographicCamera(-a*size/2,a*size/2,b*size/2,-b*size/2,0,size),mid=new T.Vector3(box.x+box.w/2,box.y+box.h/2,box.z+box.d/2)
      if(axis===1)eye.up.set(0,0,-1)
      for(let s=0;s<n[axis];s++){
         // It stands on that side of the slice and looks through it.
         const at=mid.clone(),c=axis===0?box.x:axis===1?box.y:box.z;at.setComponent(axis,c+(s+(plus?1:0))*size)
         eye.position.copy(at);eye.lookAt(at.x-w[0],at.y-w[1],at.z-w[2]);eye.updateMatrixWorld();eye.updateProjectionMatrix()
         for(const k of [0,1,2]){
            mode.value=k;for(const l in was)u[l].value=k===2?lamps[l as keyof typeof lamps]:was[l]
            R.setClearColor(0x000000,0);R.setRenderTarget(into);R.clear();R.render(scene,eye);R.setRenderTarget(null)
            const {data}=await R.read(into),depth=k===0?true:false;void depth
            // Which way the picture lies: right and up of the lens, as steps from voxel to voxel.
            const e=eye.matrixWorld.elements,right=[e[0],e[1],e[2]],up=[e[4],e[5],e[6]]
            for(let j=0;j<b;j++)for(let i=0;i<a;i++){
               let r=0,q=0,o=0,many=0
               for(let jj=0;jj<fine;jj++)for(let ii=0;ii<fine;ii++){const d=4*((j*fine+jj)*a*fine+i*fine+ii),x=data[d],y=data[d+1],z=data[d+2];if(x+y+z<=1e-6&&k<2)continue;r+=x;q+=y;o+=z;many++}
               if(!many)continue
               // `read` begins with the topmost row.
               const u_=(i+.5-a/2),v_=(b/2-j-.5),p=[nx/2,ny/2,nz/2];p[axis]=s+.5
               for(let c=0;c<3;c++)if(c!==axis)p[c]+=right[c]*u_+up[c]*v_
               const cell=(p[0]|0)+nx*((p[1]|0)+ny*(p[2]|0))
               if(k===0){ink[side].set([r,q,o].map(v=>Math.min(255,255*Math.sqrt(Math.max(0,v/many)))),4*cell);ink[side][4*cell+3]=255*many/fine/fine}
               else if(k===1)lean[side].set([r,q,o].map(v=>Math.max(-127,Math.min(127,254*(v/many-.5)))),3*cell)
               else fire[side].set([r,q,o].map(v=>Math.min(255,64*Math.sqrt(v/many))),3*cell)
            }
         }
      }
      into.dispose()
   }
   R.setClearColor(old,alpha);for(const l in was)u[l].value=was[l];mode.value=-2
   for(const [o,mask] of put)o.layers.mask=mask
   return {box,size,n,ink,lean,fire}
}
export interface Answer{x:number;y:number;z:number;w:number;h:number;d:number;cell:number;data:Uint8Array;told:string}
/** A cave that nothing gets into or out of: the middle of it, half as wide as it is each way, and between which heights. A
 * voxel is a metre thick and a rock wall that leans has holes in it, so a fire in there would shine through the hill. */
export type Sealed=readonly [x:number,z:number,rx:number,rz:number,low:number,high:number]
/** `suns` are the ways to the sun over the day. What comes back is the mean of them. */
export function solve({box,size,n:[nx,ny,nz],ink,lean,fire}:Survey,cell:number,suns:readonly (readonly [number,number,number])[],burning=false,rays=96,bounces=3,sealed?:Sealed):Answer{
   const w=Math.ceil(box.w/cell),h=Math.ceil(box.h/cell),d=Math.ceil(box.d/cell),n=w*h*d,vox=(x:number,y:number,z:number)=>x+nx*(y+ny*z)
   const full=new Uint8Array(nx*ny*nz);for(const f of ink)for(let i=0;i<full.length;i++)if(f[4*i+3])full[i]=1
   const room=new Uint8Array(nx*ny*nz);if(sealed)for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const [a,b,rx,rz,low,high]=sealed,Y=box.y+(y+.5)*size;room[vox(x,y,z)]=Number(Y>low&&Y<high&&Math.hypot((box.x+(x+.5)*size-a)/rx,(box.z+(z+.5)*size-b)/rz)<1)}
   // How much gets through from a place that way: 1 is the open sky.
   const clear=(px:number,py:number,pz:number,dx:number,dy:number,dz:number)=>{
      let left=1;const step=.75,own=room[vox(px|0,py|0,pz|0)];px+=dx*1.2;py+=dy*1.2;pz+=dz*1.2
      for(let last=-1;;px+=dx*step,py+=dy*step,pz+=dz*step){
         if(px<0||pz<0||px>=nx||pz>=nz||py>=ny)return left
         if(py<0)return 0
         const v=vox(px|0,py|0,pz|0);if(room[v]!==own)return 0;if(v===last||!full[v])continue
         last=v;const c=Math.max(Math.abs(dx)*(ink[dx>0?1:0][4*v+3]),Math.abs(dy)*(ink[dy>0?3:2][4*v+3]),Math.abs(dz)*(ink[dz>0?5:4][4*v+3]),Math.abs(dx)*.8*(ink[dx>0?0:1][4*v+3]),Math.abs(dy)*.8*ink[dy>0?2:3][4*v+3],Math.abs(dz)*.8*ink[dz>0?4:5][4*v+3])/255
         left*=1-Math.min(1,c*1.15);if(left<.03)return 0
      }
   }
   // The sun on every side of every voxel.
   const shine=ways.map(()=>new Uint8Array(nx*ny*nz));let faces=0
   for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
      const v=vox(x,y,z);if(!full[v])continue
      let reach:number[]|undefined
      for(let s=0;s<6;s++){
         if(!ink[s][4*v+3])continue
         faces++;let a=lean[s][3*v],b=lean[s][3*v+1],c=lean[s][3*v+2],l=Math.hypot(a,b,c);if(l<20){[a,b,c]=ways[s];l=1}a/=l;b/=l;c/=l
         reach??=suns.map(q=>clear(x+.5,y+.5,z+.5,q[0],q[1],q[2]))
         let sum=0;suns.forEach((q,i)=>{sum+=reach![i]*Math.max(0,a*q[0]+b*q[1]+c*q[2])});shine[s][v]=255*sum/suns.length
      }
   }
   // A lamp is small and bright. If all points look the same ways, it is found along the same lines everywhere, and stands in
   // the air as a star. So where something burns neighbours look eight different ways, and share what they have found.
   const turns=Array.from({length:burning?8:1},(_,q)=>{const way:number[]=[];for(let i=0;i<rays;i++){const y=1-2*(i+(burning?(q+.5)/8:.5))/rays,r=Math.sqrt(1-y*y),a=i*2.39996323+q*.7853982*3;way.push(Math.cos(a)*r,y,Math.sin(a)*r)}return way}),ups=rays/2
   let from:Float32Array|undefined;const sky=new Float32Array(n),good=new Uint8Array(n).fill(1)
   // Nobody asks in the middle of the air or in the depth of a mountain, more than three points from anything. What is said
   // there comes from the nearest that was asked.
   const close=new Uint8Array(n);
   for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(full[vox(x,y,z)])close[(x*size/cell|0)+w*((y*size/cell|0)+h*(z*size/cell|0))]=1
   for(const [step,many_,at] of [[1,w,(q:number)=>q%w],[w,h,(q:number)=>(q/w|0)%h],[w*h,d,(q:number)=>q/(w*h)|0]] as const){const was=close.slice();for(let q=0;q<n;q++)if(was[q]){const p=at(q);for(let o=-3;o<=3;o++)if(p+o>=0&&p+o<many_)close[q+o*step]=1}}
   for(let q=0;q<n;q++)if(!close[q]){good[q]=0;sky[q]=1}
   const read=(f:Float32Array,x:number,y:number,z:number,o:number[])=>{
      const i=Math.max(0,Math.min(w-1.001,x*size/cell-.5)),j=Math.max(0,Math.min(h-1.001,y*size/cell-.5)),k=Math.max(0,Math.min(d-1.001,z*size/cell-.5)),i0=i|0,j0=j|0,k0=k|0,a=i-i0,b=j-j0,c=k-k0;o.fill(0)
      for(let q=0;q<8;q++){const p=many*(Math.min(w-1,i0+(q&1))+w*(Math.min(h-1,j0+(q>>1&1))+h*Math.min(d-1,k0+(q>>2)))),m=(q&1?a:1-a)*(q&2?b:1-b)*(q&4?c:1-c);o[0]+=m*f[p];o[1]+=m*f[p+1];o[2]+=m*f[p+2];if(burning){o[3]+=m*f[p+3];o[4]+=m*f[p+4];o[5]+=m*f[p+5]}}
   }
   const sq=new Float32Array(256).map((_,i)=>(i/255)**2),got=[0,0,0,0,0,0],glow=new Float32Array(256).map((_,i)=>(i/64)**2),many=burning?6:3
   for(let pass=0;pass<bounces;pass++){
      // The light of the light is soft: half of the rays will do where neighbours share.
      const to=new Float32Array(many*n),stride=burning&&pass?2:1
      for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
         const q=i+w*(j+h*k);if(!good[q])continue
         const way=turns[burning?(i&1)+2*(j&1)+4*(k&1):0]
         const px=(i+.5)*cell/size,py=(j+.5)*cell/size,pz=(k+.5)*cell/size,own=room[vox(px|0,py|0,pz|0)];let r=0,g=0,b=0,fr=0,fg=0,fb=0,open=0,back=0
         for(let a=0;a<rays;a+=stride){
            const dx=way[3*a],dy=way[3*a+1],dz=way[3*a+2],sx=dx>0?1:0,sy=dy>0?3:2,sz=dz>0?5:4,ax=Math.abs(dx),ay=Math.abs(dy),az=Math.abs(dz);let left=1,x=px,y=py,z=pz,step=.7,first=true,last=-1
            for(;;x+=dx*step,y+=dy*step,z+=dz*step){
               if(x<0||z<0||x>=nx||z>=nz||y>=ny){if(dy>0)open+=left;else{const m=left*.05;r+=m*.9;g+=m;b+=m}break}
               if(y<0){const m=left*.05;r+=m;g+=m;b+=m;break}
               const v=vox(x|0,y|0,z|0);if(room[v]!==own)break;if(v===last||!full[v])continue
               last=v
               // The sides that look at whoever is coming, and those one would see from behind.
               const cx=ax*ink[sx][4*v+3],cy=ay*ink[sy][4*v+3],cz=az*ink[sz][4*v+3],sum=cx+cy+cz,rear=ax*ink[sx^1][4*v+3]+ay*ink[sy^1][4*v+3]+az*ink[sz^1][4*v+3]
               if(first&&rear>sum*1.5&&rear>90)back++
               first=false
               if(sum<1){left*=1-Math.min(1,rear/255);if(left<.03)break;continue}
               const c=Math.min(1,Math.max(cx,cy,cz,rear*.8)/255*1.15),m=left*c/sum
               if(from)read(from,x-dx*cell/size*.5,y-dy*cell/size*.5,z-dz*cell/size*.5,got)
               for(const [f,o] of [[cx,sx],[cy,sy],[cz,sz]] as const){if(!f)continue;const e=shine[o][v]/255,p=4*v,t=ink[o];r+=m*f*sq[t[p]]*(e+got[0]*2);g+=m*f*sq[t[p+1]]*(e+got[1]*2);b+=m*f*sq[t[p+2]]*(e+got[2]*2);if(burning){const q=3*v,l=fire[o];fr+=m*f*(glow[l[q]]+sq[t[p]]*got[3]*2);fg+=m*f*(glow[l[q+1]]+sq[t[p+1]]*got[4]*2);fb+=m*f*(glow[l[q+2]]+sq[t[p+2]]*got[5]*2)}}
               left*=1-c;if(left<.03)break
            }
         }
         if(!pass){sky[q]=open/ups;if(back>rays*.22)good[q]=0}
         const f=stride/rays;to[many*q]=r*f;to[many*q+1]=g*f;to[many*q+2]=b*f;if(burning){to[6*q+3]=fr*f;to[6*q+4]=fg*f;to[6*q+5]=fb*f}
      }
      if(burning)for(let round=0;round<3;round++){
         const was=to.slice()
         for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            const q=i+w*(j+h*k);if(!good[q])continue
            let m=2;const sum=[2*was[6*q+3],2*was[6*q+4],2*was[6*q+5]]
            for(const [a,c,e] of ways){
               const x=i+a,y=j+c,z=k+e;if(x<0||y<0||z<0||x>=w||y>=h||z>=d)continue
               const o=x+w*(y+h*z);if(!good[o])continue
               // Not through a wall.
               let shut=false;for(let s=0;s<=4&&!shut;s++){const f=s/4,v=vox(((i+.5+a*f)*cell/size)|0,((j+.5+c*f)*cell/size)|0,((k+.5+e*f)*cell/size)|0),l=a?0:c?2:4;shut=Math.max(ink[l][4*v+3],ink[l+1][4*v+3])>90}
               if(shut)continue
               m++;for(let c=0;c<3;c++)sum[c]+=was[6*o+3+c]
            }
            for(let c=0;c<3;c++)to[6*q+3+c]=sum[c]/m
         }
      }
      // Whoever sits in the rock takes over what is known outside of it, or every wall would be dark at its foot.
      const known=good.slice()
      for(let round=0;round<6;round++){
         const now:number[]=[]
         for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            const q=i+w*(j+h*k);if(known[q])continue
            let m=0,s=0;const sum=[0,0,0,0,0,0]
            for(const [a,c,e] of ways){const x=i+a,y=j+c,z=k+e;if(x<0||y<0||z<0||x>=w||y>=h||z>=d)continue;const o=x+w*(y+h*z);if(!known[o])continue;const f=c>0?2:1;m+=f;for(let c=0;c<many;c++)sum[c]+=f*to[many*o+c];s+=f*sky[o]}
            if(m){for(let c=0;c<many;c++)to[many*q+c]=sum[c]/m;if(!pass)sky[q]=s/m;now.push(q)}
         }
         for(const q of now)known[q]=1
      }
      from=to
   }
   const data=new Uint8Array((burning?8:4)*n),byte=(v:number)=>Math.min(255,255*Math.sqrt(Math.max(0,v)));let light=0,most=0,heat=0
   for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const q=i+w*(j+h*k),to=4*(burning?i+w*(j+2*h*k):q),up=to+4*w*h
      for(let c=0;c<3;c++){data[to+c]=byte(from![many*q+c]/2);if(burning)data[up+c]=byte(from![6*q+3+c]/2)}
      data[to+3]=byte(Math.min(1,sky[q]));if(burning)data[up+3]=255
      if(good[q]){light+=from![many*q+1];most=Math.max(most,from![many*q+1]);if(burning)heat=Math.max(heat,from![6*q+3])}
   }
   return {x:box.x,y:box.y,z:box.z,w,h,d,cell,data,told:`${w} x ${h} x ${d} points, ${faces} sides in ${nx} x ${ny} x ${nz}, ${good.reduce((a,b)=>a+b,0)} of them in the open, light ${(light/n).toFixed(3)} on average and ${most.toFixed(2)} at most${burning?`, fire ${heat.toFixed(2)} at most`:''}`}
}
