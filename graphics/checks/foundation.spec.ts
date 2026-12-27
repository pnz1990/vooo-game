import {test,expect} from 'vitest'
import {PerspectiveCamera} from 'three'
import {home,fall,summit,arch,star,setVista,plate,stage} from '../src/world/layout'
import {Band} from '../src/render/spectrum'
import {V} from '../src/math'

test('world-space blocking projects to the art direction landmarks',()=>{
 const camera=new PerspectiveCamera(44,plate.width/plate.height,.045,1850)
 setVista(camera)
 for(const [p,x,y] of [[home,463,798],[fall,1392,477],[summit,1227,18],[arch,768,274],[star.clone().add(camera.position),572,266]] as const){
   const clip=p.clone().project(camera)
   expect((1+clip.x)*plate.width*.5).toBeCloseTo(x,5)
   expect((1-clip.y)*plate.height*.5).toBeCloseTo(y,5)
 }
 expect(fall.y).toBeCloseTo(0,5)
 expect(stage(463,375,4.2).y-home.y).toBeCloseTo(1.455,2)
 expect(home).toBeInstanceOf(V)
})

test('waves as high as they are said to be, the same again after one patch, and none of them lifts the sea',()=>{
 const a=new Band(64,12,.14,145,.5,910),b=new Band(64,12,.14,145,.5,910)
 for(const t of [0,1.2,177]){
  let sum=0,square=0;for(let j=0;j<64;j++)for(let i=0;i<64;i++){const h=a.height(i*12/64,j*12/64,t);sum+=h;square+=h*h}
  expect(Math.abs(Math.sqrt(square/4096)*4-.14)).toBeLessThan(t?.035:.0002);expect(Math.abs(sum/4096)).toBeLessThan(1e-6)
 }
 expect(b.height(3,4,1.2)).toBe(a.height(3,4,1.2))
 expect(a.height(-2.13,1.427,5)).toBeCloseTo(a.height(9.87,-10.573,5),9)
})
