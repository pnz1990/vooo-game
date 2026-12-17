import {FFT,fft2d} from '../vendor/spectral/fft.js'
import {buildInitialSpectrum} from '../vendor/spectral/spectrum.js'
import {clamp} from '../math'
import {texture} from './field'

// The wave vectors in the MIT implementation are ordered row, column.
// Our texture runs along world X and Z. The 2-D inverse transform recovers
// the real heights. Gradients come from neighbouring heights, so hardware
// interpolation can operate on both without float-filtering extensions.
export class Band {
 readonly fft:FFT
 readonly seed:ReturnType<typeof buildInitialSpectrum>
 readonly re:Float32Array
 readonly im:Float32Array
 readonly map
 readonly bytes:Uint8Array
 readonly gain:number
 private last=NaN
 constructor(readonly size:number,readonly span:number,readonly significant:number,fetch:number,angle:number,id:number){
   this.seed=buildInitialSpectrum({size,patchSize:span,windSpeed:4.9,windDir:Math.PI*.5-angle,fetch,depth:7,
     seed:id,gamma:2.55,waveHeight:significant,shortWaves:span/size*.226})
   this.fft=new FFT(size)
   this.re=new Float32Array(size*size)
   this.im=new Float32Array(size*size)
   this.bytes=new Uint8Array(size*size*4)
   this.map=texture(this.bytes,size)
   this.map.name='Wind band '+span+' m'
   this.solve(0)
   this.gain=significant/(4*Math.sqrt(this.re.reduce((s,n)=>s+n*n,0)/(size*size)))
   this.update(0)
 }
 private solve(time:number){
   const {h0,h0mc,omega}=this.seed,{re,im,size}=this
   for(let i=0,j=0;i<re.length;i++,j+=2){
     const p=omega[i]*time,s=Math.sin(p),c=Math.cos(p)
     re[i]=c*(h0[j]+h0mc[j])+s*(h0mc[j+1]-h0[j+1])
     im[i]=s*(h0[j]-h0mc[j])+c*(h0[j+1]+h0mc[j+1])
   }
   fft2d(re,im,size,true,this.fft)
 }
 update(time:number){
   if(time===this.last)return
   this.last=time
   this.solve(time)
   const {re,size:n,gain,bytes,significant}=this
   const step=this.span/n,m=n-1
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)re[n*j+i]*=((i+j)&1)?-gain:gain
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const k=n*j+i,a=re[n*j+((i+1)&m)],b=re[n*j+((i-1)&m)],c=re[n*((j+1)&m)+i],d=re[n*((j-1)&m)+i]
     bytes[k*4]=Math.round(255*clamp(.5+.395*re[k]/significant))
     bytes[k*4+1]=Math.round(255*clamp(.5+(a-b)*.674/step))
     bytes[k*4+2]=Math.round(255*clamp(.5+(c-d)*.674/step))
     bytes[k*4+3]=Math.round(255*clamp(.5+(a+b+c+d-4*re[k])*.49/step))
   }
   this.map.needsUpdate=true
 }
 sample(x:number,z:number){
   const {size:n,span}=this
   return this.re[(Math.floor(z*n/span)&(n-1))*n+(Math.floor(x*n/span)&(n-1))]
 }
}
