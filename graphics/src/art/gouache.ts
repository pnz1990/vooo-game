import {clamp,noise,rng} from '../math'

// Pigment coverage in R, hue drift in G, a broken bristle mask in B.
// Painting into a torus makes all four edges seamless even for dry strokes.
export function gouache(size=512){
  const bytes=new Uint8Array(size*size*4),r=rng(115341),mask=size-1
  for(let i=0;i<bytes.length;i+=4){
    bytes[i]=124;bytes[i+1]=128;bytes[i+2]=106;bytes[i+3]=r(16,240)
  }
  function stroke(x:number,y:number,reach:number,spread:number,angle:number,opacity:number){
     const radiusX=Math.ceil(reach+3)
     const cs=Math.cos(angle),sn=Math.sin(angle)
     const radiusY=Math.ceil(Math.abs(sn)*reach+spread*1.7+2)
     const red=r(24,229),green=r(19,241),blue=r(0,255)
     const crook=r(-.42,.48),pressure=r(-.38,.51)
     const fibers=new Float32Array(Math.ceil(spread*4+5))
     for(let j=0;j<fibers.length;j++)fibers[j]=r(.22,1)
     for(let j=-radiusY;j<=radiusY;j++)for(let i=-radiusX;i<=radiusX;i++){
        const s=(cs*i+sn*j)/reach
        if(Math.abs(s)>1)continue
        const v=(cs*j-sn*i)/spread+crook*s*s
        const w=1-Math.abs(v)*(1+pressure*s)
        if(w<=0)continue
        const k=((x+i&mask)+size*(y+j&mask))*4
        const f=fibers[Math.max(0,Math.min(fibers.length-1,Math.floor((v+2)*spread)))]
        const cap=1-.14*Math.abs(v)-s*s+.26*(f-.5)
        const alpha=opacity*clamp(11*w)*clamp(15*cap)*(.476+.524*f)*(.87+bytes[k+3]*.0009)
        bytes[k]+=alpha*(red-bytes[k])
        bytes[k+1]+=alpha*(green-bytes[k+1])
        bytes[k+2]+=alpha*(blue*f*1.07-bytes[k+2])
     }
  }
  for(const [n,s,l,k] of [[551,12,34,.97],[1371,5,21,.82],[2551,2,9,.52],[4276,.84,6,.48]]){
    for(let j=0;j<n;j++){
       const x=Math.floor(r(0,size)),y=Math.floor(r(0,size))
       const a=(noise(5*x/size,5*y/size)-.48)*.94+r(-.21,.21)
       stroke(x,y,r(l*.52,l*1.31),r(s*.45,s*1.35),a,r(k*.56,k))
    }
  }
  return bytes
}
