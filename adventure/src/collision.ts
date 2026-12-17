import {ground,clamp,hypot,type Point} from './land';
export interface Solid extends Point {bottom:number,top:number,r:number,climb:boolean}
const cell=12;
export class Space{
  grid=new Map<number,Solid[]>();
  add(p:Point,r:number,h:number,bottom=ground(p.x,p.z)-.2,climb=true){
    const obj={x:p.x,z:p.z,bottom,top:bottom+h,r,climb};
    for(let x=Math.floor((p.x-r-1)/cell);x<=Math.floor((p.x+r+1)/cell);x++)
      for(let z=Math.floor((p.z-r-1)/cell);z<=Math.floor((p.z+r+1)/cell);z++){
        const k=x*1000+z;
        if(!this.grid.has(k))this.grid.set(k,[]);
        this.grid.get(k)!.push(obj);
      }
    return obj
  }
  near(x:number,z:number){return this.grid.get(Math.floor(x/cell)*1000+Math.floor(z/cell))??empty}
  floor(x:number,z:number,y:number){
    let f=ground(x,z);
    for(const c of this.near(x,z))
      if(c.top<=y+.37&&c.top>f&&(x-c.x)**2+(z-c.z)**2<(c.r+.19)**2)f=c.top;
    return f
  }
  push(p:Point&{y:number},rise:number){
    let wall:Solid|undefined;
    for(const c of this.near(p.x,p.z)){
      const dx=p.x-c.x,dz=p.z-c.z,r=c.r+.33;
      if(p.y>=c.top-.36||p.y+1.53<=c.bottom||dx*dx+dz*dz>=r*r)continue;
      const d=hypot(dx,dz);
      if(p.y+1.53-rise<=c.bottom+.005&&rise>0){p.y=c.bottom-1.53;continue}
      if(c.climb)wall=c;
      p.x=c.x+(d?dx/d:1)*r;p.z=c.z+(d?dz/d:0)*r
    }
    return wall
  }
  camera(x:number,y:number,z:number){
    if(y<ground(x,z)+.3)return true;
    return this.near(x,z).some(c=>y<c.top+.24&&y>c.bottom-.24&&(c.x-x)**2+(c.z-z)**2<(c.r+.26)**2)
  }
  ray(p:Point&{y:number},dx:number,dy:number,dz:number,len:number){
    for(let d=.22;d<=len;d+=.16)if(this.camera(p.x+d*dx,p.y+d*dy,p.z+d*dz))return clamp(d-.18,.22,len);
    return len
  }
}
const empty:Solid[]=[];
