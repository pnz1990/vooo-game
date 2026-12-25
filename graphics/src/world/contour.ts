// The edge of a shape as lines: where `f` goes through zero on a grid of cells.
// Closed edges come back closed, the longest first.
export type Point2=[x:number,n:number]
export function contour(f:(x:number,n:number)=>number,[x0,n0,x1,n1]:readonly [number,number,number,number],cell:number):Point2[][]{
   const w=Math.ceil((x1-x0)/cell)+1,h=Math.ceil((n1-n0)/cell)+1,v=new Float32Array(w*h)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)v[j*w+i]=f(x0+i*cell,n0+j*cell)
   // Every crossing lies on one edge of the grid and joins two cells there.
   const at=new Map<number,Point2>(),links=new Map<number,number[]>()
   const cross=(i:number,j:number,up:0|1)=>{
      const k=(j*w+i)*2+up
      if(!at.has(k)){const a=v[j*w+i],b=v[(j+up)*w+i+1-up],q=a/(a-b);at.set(k,[x0+(i+(up?0:q))*cell,n0+(j+(up?q:0))*cell]);links.set(k,[])}
      return k
   }
   for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
      const a=v[j*w+i]>0,b=v[j*w+i+1]>0,c=v[(j+1)*w+i+1]>0,d=v[(j+1)*w+i]>0,on:number[]=[]
      if(a!==b)on.push(cross(i,j,0));if(b!==c)on.push(cross(i+1,j,1));if(c!==d)on.push(cross(i,j+1,0));if(d!==a)on.push(cross(i,j,1))
      for(let k=0;k+1<on.length;k+=2){links.get(on[k])!.push(on[k+1]);links.get(on[k+1])!.push(on[k])}
   }
   const out:Point2[][]=[],seen=new Set<number>()
   for(const start of [...links.keys()].sort((a,b)=>links.get(a)!.length-links.get(b)!.length)){
      if(seen.has(start))continue
      const line:Point2[]=[];let k:number|undefined=start
      while(k!==undefined){seen.add(k);line.push(at.get(k)!);k=links.get(k)!.find(o=>!seen.has(o))}
      if(links.get(start)!.length>1)line.push(line[0])
      out.push(line)
   }
   return out.sort((a,b)=>b.length-a.length)
}
/** The same line with its corners cut, `times` over. */
export function rounded(line:Point2[],times=2):Point2[]{
   for(;times>0;times--){
      const shut=line[0]===line.at(-1),out:Point2[]=shut?[]:[line[0]]
      for(let i=0;i+1<line.length;i++){const [a,b]=line[i],[c,d]=line[i+1];out.push([a*.75+c*.25,b*.75+d*.25],[a*.25+c*.75,b*.25+d*.75])}
      out.push(shut?out[0]:line.at(-1)!);line=out
   }
   return line
}
