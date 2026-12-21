import * as T from 'three'
import {V,up,rng,noise,TAU} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'
import {meadowMaterial,tuft} from '../../src/art/meadow'
import type {Fields} from '../../src/render/field'

type Heights=(x:number,n:number)=>number
type Dice=ReturnType<typeof rng>

// The bank is a few overlapping species with different seed distribution.
// Each patch is culled independently in the reflection and the main view.
export class Verge{
   geometry:T.BufferGeometry[]=[]
   grass:T.ShaderMaterial
   stars:T.ShaderMaterial
   constructor(u:Fields){
      this.grass=meadowMaterial(u)
      this.stars=meadowMaterial(u,true)
      const r=rng(6738239)
      for(let j=0;j<4;j++){
         const b=new Draft()
         for(let i=0;i<2;i++){
            const root=new V(r(-.09,.08),-.04,r(-.083,.081))
            tuft(b,root,r,r(.149,.341),6,r(j*.183,.438+j*.182),false)
         }
         this.geometry.push(b.geometry())
      }
      const colours=[0xfff9c4,0xffb56a,0xff9087,0xbfbcff,0xcaeff2]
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
            for(let i=0;i<15;i++){
               const a=i*TAU/15,h=i%3===0?.46:1
               const v=head.clone().addScaledVector(side,w*h*Math.cos(a)).addScaledVector(forward,w*h*Math.sin(a))
               v.y+=.011*h*h
               b.point(v,tint,0,h,1,head.y+.016)
               b.triangle(k,k+i+1,k+1+(i+1)%15)
            }
         }
         this.geometry.push(b.geometry())
      }
      const b=new Draft()
      for(let i=0;i<15;i++){
        const a=r(0,TAU),dir=new V(Math.sin(a),0,Math.cos(a))
        const v=dir.clone().multiplyScalar(r(.233,.46)).setY(r(.01,.32))
        blade(b,dir.clone().multiplyScalar(.05).setY(-.062),v,new V(0,.143,0),new V(.067*dir.z,0,-.067*dir.x),
          new T.Color(0x174533),new T.Color(0x7b9c48),{rows:3,cols:2,wind:.083,taper:.61})
      }
      this.geometry.push(b.geometry())
   }
   patch(name:string,seed:number,height:Heights,scatter:(plant:(x:number,n:number,scale:number,kind?:number)=>void,r:Dice)=>void){
      const group=new T.Group(),r=rng(seed),object=new T.Object3D(),normal=new V()
      group.name=name
      const cells=this.geometry.map(()=>[]as T.Matrix4[])
      scatter((x,n,scale,kind)=>{
         const y=height(x,n)
         if(y<.11||!Number.isFinite(y))return
         normal.set(height(x-.11,n)-height(x+.11,n),.22,height(x,n+.11)-height(x,n-.11)).normalize()
         if(normal.y<.45)return
         const shade=Math.floor(Math.min(3.92,Math.max(.1,noise(x*.36,n*.264)*4.49+r(-.6,.3))))
         object.position.set(x,y-.007*scale,-n)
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
         m.userData.viewDistance=i>3&&i<9?54:39
         array.forEach((v,j)=>m.setMatrixAt(j,v))
         m.name=name+' · '+i
         group.add(m)
      })
      return group
   }
}
