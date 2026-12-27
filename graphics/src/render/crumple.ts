import {clamp,hash,noise} from '../math'

export function crumple(size:number){
 // Four periodic fields. R is crumpled pigment, G/B form a flow map,
 // A is a high frequency random variate for tiny surface detail.
 const data=new Uint8Array(size*size*4)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const u=i/size,v=j/size
   const n=(k:number,offset=0)=>noise(k*u+offset,k*v+offset*7,k-1)-.5
   const h=n(8)*.53+n(16)*.26+n(32)*.145+n(64)*.086+n(128)*.044+n(256)*.024
   const r=4*(i+size*j)
   data[r]=255*clamp(.5+h)
   data[r+1]=255*clamp(.5+n(32,7)*.64+n(64,39)*.32+n(128,8)*.18+n(256,67)*.111)
   data[r+2]=255*clamp(.5+n(32,26)*.64+n(64,15)*.32+n(128,92)*.18+n(256,56)*.111)
   data[r+3]=255*hash(i+2974,j-825)
 }
 return data
}
