import {test,expect} from 'vitest'
import {PerspectiveCamera} from 'three'
import {home,fall,summit,arch,star,setVista,plate,stage} from '../src/world/layout'
import {Band} from '../src/render/spectrum'
import {V,rng} from '../src/math'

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

test('same seed, same band, independent of time stepping',()=>{
 const a=new Band(64,12,.14,145,.5,910),b=new Band(64,12,.14,145,.5,910)
 expect(Math.sqrt(a.re.reduce((s,x)=>s+x*x,0)/a.re.length)*4).toBeCloseTo(.14,4)
 const r=rng(83)
 for(let i=0;i<5;i++)a.update(r(0,180))
 a.update(1.2);b.update(1.2)
 expect(a.bytes.every((n,i)=>b.bytes[i]===n)).toBe(true)
 expect(a.sample(-2.13,1.427)).toEqual(a.sample(9.87,-10.573))
 expect(Math.abs(a.re.reduce((s,x)=>s+x,0))).toBeLessThan(.002)
})
