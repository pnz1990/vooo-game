import {fft2d} from '../vendor/spectral/fft.js'
import {buildInitialSpectrum} from '../vendor/spectral/spectrum.js'

// The waves of a band, as many small ones on top of each other, each as fast as its length has it. The card adds them up
// for a whole patch of water, see `Waves`. Here is what they are, and how high the water stands at one spot.
//
// The wave vectors in the MIT implementation are ordered row, column. Our texture runs along world X and Z.
export class Band{
   /** Four numbers for each wave: how it makes the real and the other part out of its cosine and its sine. */
   readonly parts:Float32Array
   readonly omega:Float32Array
   /** What a plain sum has to be multiplied by. */
   readonly gain:number
   private readonly strong:Float64Array
   constructor(readonly size:number,readonly span:number,readonly significant:number,fetch:number,angle:number,id:number){
      const {h0,h0mc,omega}=buildInitialSpectrum({size,patchSize:span,windSpeed:4.9,windDir:Math.PI*.5-angle,fetch,depth:7,
         seed:id,gamma:2.55,waveHeight:significant,shortWaves:span/size*.226})
      const n=size*size,parts=this.parts=new Float32Array(n*4),re=new Float32Array(n),im=new Float32Array(n)
      this.omega=omega as Float32Array
      const weight=new Float64Array(n);let all=0
      for(let i=0;i<n;i++){
         const j=i*2,q=i*4
         parts[q]=h0[j]+h0mc[j];parts[q+1]=h0mc[j+1]-h0[j+1];parts[q+2]=h0[j]-h0mc[j];parts[q+3]=h0[j+1]+h0mc[j+1]
         re[i]=parts[q];im[i]=parts[q+3]
         all+=weight[i]=h0[j]**2+h0[j+1]**2+h0mc[j]**2+h0mc[j+1]**2
      }
      fft2d(re,im,size,true)
      // As high at the beginning as it is said to be.
      this.gain=significant/(4*Math.sqrt(re.reduce((s,v)=>s+v*v,0)/n))/n
      // Most of them are ripples nobody could drown in.
      const order=Array.from({length:n},(_,i)=>i).sort((a,b)=>weight[b]-weight[a]),strong:number[]=[];let sum=0
      for(const i of order){
         if(sum>all*.9995)break
         sum+=weight[i];const k=2*Math.PI/span
         strong.push(((i%size)-size/2)*k,(Math.floor(i/size)-size/2)*k,omega[i],parts[i*4],parts[i*4+1],parts[i*4+2],parts[i*4+3])
      }
      this.strong=Float64Array.from(strong)
   }
   /** How high the water stands here, in metres. */
   height(x:number,z:number,time:number){
      const {strong:s}=this;let h=0
      for(let i=0;i<s.length;i+=7){
         const p=s[i+2]*time,c=Math.cos(p),d=Math.sin(p),q=s[i]*x+s[i+1]*z
         h+=(c*s[i+3]+d*s[i+4])*Math.cos(q)-(d*s[i+5]+c*s[i+6])*Math.sin(q)
      }
      return h*this.gain
   }
}
/** The large band also says whether one is under water. */
export const windBands=()=>[new Band(128,18,.08,596,1.1,1113),new Band(64,3.73,.015,75,1.85,271)] as const
