import {clamp} from '../math'

// Where on a line in plan am I nearest? A path, a bough, a ramp: an island asks half a million times while it is built and
// hundreds of times in every step, mostly for one spot beside the last. So the stretch that was nearest then comes first,
// and of all the others only those are looked at whose box is not farther off than that. The answer is the one that a look
// at every stretch would give, to the last digit: of two that are as near, the first.
const eight=8
export class Line{
   // Every stretch as east, north and where it leads, and the box round every eight of them.
   private readonly legs:Float64Array
   private readonly boxes:Float64Array
   private readonly many:number
   /** What `find` has found: the stretch, from 1 on, how far along it (0 to 1), and the square of the distance. */
   leg=1;share=0;square=Infinity
   constructor(points:readonly {x:number;n:number}[]){
      const many=this.many=points.length-1
      this.legs=new Float64Array(4*many);this.boxes=new Float64Array(4*Math.ceil(many/eight))
      for(let i=0;i<many;i++){
         const a=points[i],b=points[i+1],k=4*Math.floor(i/eight),box=this.boxes
         this.legs.set([a.x,a.n,b.x-a.x,b.n-a.n],4*i)
         if(i%eight===0)box.set([Infinity,-Infinity,Infinity,-Infinity],k)
         box[k]=Math.min(box[k],a.x,b.x);box[k+1]=Math.max(box[k+1],a.x,b.x);box[k+2]=Math.min(box[k+2],a.n,b.n);box[k+3]=Math.max(box[k+3],a.n,b.n)
      }
   }
   private look(i:number,x:number,n:number){
      const {legs}=this,k=4*i-4,u=x-legs[k],v=n-legs[k+1],dx=legs[k+2],dn=legs[k+3]
      const f=clamp((u*dx+v*dn)/(dx*dx+dn*dn)),p=u-dx*f,q=v-dn*f,d=p*p+q*q
      if(d<this.square||d===this.square&&i<this.leg){this.square=d;this.share=f;this.leg=i}
   }
   find(x:number,n:number){
      const {boxes,many}=this
      this.square=Infinity;this.look(this.leg,x,n)
      for(let b=0;b<boxes.length;b+=4){
         const e=Math.max(0,boxes[b]-x,x-boxes[b+1]),g=Math.max(0,boxes[b+2]-n,n-boxes[b+3])
         if(e*e+g*g>this.square+1e-7)continue
         for(let i=2*b+1,end=Math.min(many,i+eight-1);i<=end;i++)this.look(i,x,n)
      }
      return this
   }
}
