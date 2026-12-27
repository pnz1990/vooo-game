import * as T from 'three'
import {V,up,rng,noise,TAU} from '../math'
import {Draft} from '../art/mesh'
import {blade} from '../art/petals'
import {meadowMaterial,tuft} from '../art/meadow'
import type {Fields} from '../render/field'

export type FlowerPalette=readonly [cream:number,apricot:number,rose:number,lilac:number,blue:number]
export interface MeadowStyle{
   colours?:FlowerPalette
   seed?:number
   minHeight?:number
   minNormalY?:number
   grassDistance?:number
   flowerDistance?:number
   /** From here on, in metres, a tuft has half its blades: 16 unless told otherwise. Flowers are thinned out only if it is given. */
   thinFrom?:number
   /** The lake does without them. */
   unmirrored?:boolean
   /** Grass that is not green: what its darkest and its lightest blades are dyed. */
   blades?:readonly [dark:number,light:number]
}
export const meadowKinds={cream:4,apricot:5,rose:6,lilac:7,blue:8,leaves:9} as const
// One petal of five, from the notch before it to its other shoulder, and round between them.
const petal=[[0,.40],[.15,.80],[.36,1.02],[.64,1.02],[.85,.80]] as const,rim=5*petal.length
type Heights=(x:number,n:number)=>number
/** How often a blade of grass bends beside the lens. With four one could count the corners. */
const bends=6
type Dice=ReturnType<typeof rng>

// The bank is a few overlapping species with different seed distribution.
// Each patch is culled independently in the reflection and the main view.
export class Verge{
   geometry:T.BufferGeometry[]=[]
   private readonly sparse:(T.BufferGeometry|undefined)[]=[]
   grass:T.ShaderMaterial
   stars:T.ShaderMaterial
   constructor(u:Fields,readonly style:MeadowStyle={}){
      this.grass=meadowMaterial(u)
      this.stars=meadowMaterial(u,true)
      const r=rng(style.seed??6738239),[low,high]=(style.blades??[0,0]).map(c=>new T.Color(c)),mixed=new T.Color()
      const dye=(b:Draft)=>{if(style.blades)for(let i=0;i<b.count;i++){const k=3*i,l=.3*b.c[k]+.6*b.c[k+1]+.1*b.c[k+2];mixed.copy(low).lerp(high,Math.min(1.25,l/.30));b.c[k]=mixed.r;b.c[k+1]=mixed.g;b.c[k+2]=mixed.b}}
      for(let j=0;j<4;j++){
         const b=new Draft()
         for(let i=0;i<2;i++){
            const root=new V(r(-.09,.08),-.04,r(-.083,.081))
            tuft(b,root,r,r(.149,.341),6,r(j*.183,.438+j*.182),false,0,bends)
         }
         dye(b);this.geometry.push(b.geometry())
      }
      const colours=style.colours??[0xfff9c4,0xffb56a,0xff9087,0xbfbcff,0xcaeff2]
      for(const paint of colours){
         const b=new Draft(),tint=new T.Color(paint),tip=new T.Color(0xffdb65),stem=new T.Color(0x79863b)
         for(let j=0;j<6;j++){
            const p=new V(r(-.27,.27),-.046,r(-.286,.286)),head=p.clone().add(new V(r(-.081,.066),r(.186,.392),r(-.13,.129)))
            const right=new V(r(.34,1),0,r(-1,1)).normalize().multiplyScalar(.006)
            const first=b.count
            b.point(p.clone().sub(right),stem,0,0)
            b.point(p.clone().add(right),stem,0,0)
            b.point(head.clone().add(right),stem,0,1,1,head.y)
            b.point(head.clone().sub(right),stem,0,1,1,head.y)
            b.quad(first,first+1,first+2,first+3)
            const normal=new V(r(-.58,.51),r(.38,.74),r(-.61,.61)).normalize()
            const forward=new V().crossVectors(right,normal).normalize(),side=new V().crossVectors(normal,forward)
            const k=b.point(head,tip,0,.971,1,head.y)
            const w=r(.036,.072)
            for(let i=0;i<rim;i++){
               const [turn,h]=petal[i%petal.length],a=(Math.floor(i/petal.length)+turn)*TAU/5
               const v=head.clone().addScaledVector(side,w*h*Math.cos(a)).addScaledVector(forward,w*h*Math.sin(a))
               v.y+=.011*h*h
               b.point(v,tint,0,h,1,head.y+.016)
               b.triangle(k,k+i+1,k+1+(i+1)%rim)
            }
         }
         this.geometry.push(b.geometry())
      }
      const b=new Draft()
      for(let i=0;i<15;i++){
        const a=r(0,TAU),dir=new V(Math.sin(a),0,Math.cos(a))
        const v=dir.clone().multiplyScalar(r(.233,.46)).setY(r(.01,.32))
        blade(b,dir.clone().multiplyScalar(.05).setY(-.062),v,new V(0,.143,0),new V(.070*dir.z,0,-.070*dir.x),
          new T.Color(0x174533),new T.Color(0x7b9c48),{rows:7,cols:2,taper:.60,crease:.17,curl:-.05,wind:.083})
      }
      dye(b);this.geometry.push(b.geometry())
   }
   /** The same plant from a few steps away, out of the same points: half the blades, and they bend less often. */
   private thin(i:number){
      return this.sparse[i]??=(()=>{
         const g=this.geometry[i],low=new T.BufferGeometry(),src=g.index!.array,index:number[]=[]
         for(const name in g.attributes)low.setAttribute(name,g.attributes[name])
         const strip=(first:number,cols:number,rows:readonly number[])=>{for(let k=0;k+1<rows.length;k++)for(let c=0;c<cols;c++){const a=first+rows[k]*(cols+1)+c,d=first+rows[k+1]*(cols+1)+c;index.push(a,a+1,d,a+1,d+1,d)}}
         if(i<4)for(let k=0;k<g.attributes.position.count;k+=4*(bends+1))strip(k,1,[0,bends/2,bends])
         else if(i===meadowKinds.leaves)for(let k=0;k<g.attributes.position.count;k+=24)strip(k,2,[0,3,5,7])
         else for(let part=6+3*rim,k=0;k<src.length;k+=2*part)for(let j=k;j<k+part;j++)index.push(src[j])
         low.setIndex(index);return low
      })()
   }
   /** An elliptic drift of grass, with flowers concentrated in pockets
    * of light. The density callback can reserve a clear path or a doorway. */
   drift(name:string,seed:number,height:Heights,bed:{
      x:number;n:number;rx:number;rn:number;count:number
      density?:(x:number,n:number)=>number
      flowers?:number
      scale?:number
   }){
      return this.patch(name,seed,height,(plant,r)=>{
         const {x,n,rx,rn,count,scale=1,flowers=.16,density}=bed
         const turn=r(0,TAU)
         for(let j=0;j<count;j++){
            const angle=turn+j*2.39996323,dist=Math.sqrt((j+r())/count)
            const east=x+rx*Math.cos(angle)*dist,north=n+rn*Math.sin(angle)*dist
            if(density&&r()>=density(east,north))continue
            const size=scale*r(.68,1.26)*(.5+.5*Math.min(1,(1-dist)*6))
            const light=noise(east*.51,north*.41)
            plant(east,north,size,r()<.045?meadowKinds.leaves:undefined)
            if(r()<flowers*light*2){
               const variety=Math.min(4,Math.floor(noise(east*.27+13,north*.34)*5))
               plant(east,north,size*r(.87,1.32),4+variety)
            }
         }
      })
   }
   patch(name:string,seed:number,height:Heights,scatter:(plant:(x:number,n:number,scale:number,kind?:number)=>void,r:Dice)=>void){
      const group=new T.Group(),r=rng(seed),object=new T.Object3D(),normal=new V()
      group.name=name
      const cells=this.geometry.map(()=>[]as T.Matrix4[])
      scatter((x,n,scale,kind)=>{
         const y=height(x,n)
         if(y<(this.style.minHeight??.11)||!Number.isFinite(y))return
         normal.set(height(x-.11,n)-height(x+.11,n),.22,height(x,n+.11)-height(x,n-.11)).normalize()
         if(!(normal.y>=(this.style.minNormalY??.45)))return
         const shade=Math.floor(Math.min(3.92,Math.max(.1,noise(x*.36,n*.264)*4.49+r(-.6,.3))))
         // Deeper on a slope, or the lower blades would show where they were cut.
         object.position.set(x,y-(.007+.15*(1-normal.y))*scale,-n)
         object.quaternion.setFromUnitVectors(up,normal)
         object.rotateY(r(0,TAU))
         object.scale.set(scale,scale*r(.682,1.377),scale)
         object.updateMatrix()
         cells[kind??shade].push(object.matrix.clone())
      },r)
      cells.forEach((array,i)=>{
         if(!array.length)return
         const m=new T.InstancedMesh(this.geometry[i],i>3&&i<9?this.stars:this.grass,array.length)
         m.userData.noShade=true
         m.userData.viewDistance=i>3&&i<9?this.style.flowerDistance??54:this.style.grassDistance??39
         array.forEach((v,j)=>m.setMatrixAt(j,v))
         if(this.style.unmirrored)m.userData.noMirror=true
         const {thinFrom}=this.style;if(thinFrom||i<4||i===meadowKinds.leaves){if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();m.userData.distant=this.thin(i);m.userData.relativeRadius=m.geometry.boundingSphere!.radius/(thinFrom??16)}
         m.name=name+' · '+i
         group.add(m)
      })
      return group
   }
}
