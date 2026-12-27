import {clamp,hash} from '../math'

// Broken rock: how far the next gap is, how far the middle of the block, and two numbers of its own for each.
export function plates(size:number){
 const cells=16,bytes=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=cells*i/size,y=cells*j/size,X=Math.floor(x),Y=Math.floor(y)
   let f=4,s=4,id=0,v=0
   for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
      const p=X+a,q=Y+b,r=p&15,t=q&15
      const dx=p+.078+.844*hash(r+2,t)-x
      const dy=q+.078+.844*hash(t+918,r-51)-y
      const d=dx*dx+dy*dy
      if(d<f){s=f;f=d;id=hash(19+r,t+19);v=hash(t-719,r)}
      else s=Math.min(s,d)
   }
   const k=4*(i+size*j)
   bytes[k]=255*clamp(1.65*(Math.sqrt(s)-Math.sqrt(f)))
   bytes[k+1]=255*Math.sqrt(clamp(f))
   bytes[k+2]=255*id;bytes[k+3]=255*v
 }
 return bytes
}
