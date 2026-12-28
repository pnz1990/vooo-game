import {expect,it} from 'vitest'
import {across,clouds_,cry,fight,herd,keys,lower,lullaby,melt,out,seed,spring,wake,ways,wedges} from './cavern'
// The whole of the sixth island in one go, with everybody in it who is in the way, as somebody would who does not miss a thing.
it('goes from the keyhole to the end',()=>{
   const all=ways(),m={...lower(),ways:all},{run,bot}=m,{journal:j,book}=run,at=(id:string)=>book.get(id).at,done:string[]=[]
   const ow=run.hurt.bind(run);run.hurt=(a,b)=>{const h=j.hearts;ow(a,b);if(j.hearts<h)done.push(`   ow at ${bot.here}`);j.hearts=Math.max(j.hearts,2)}
   const step=(name:string,f:()=>unknown)=>{f();done.push(`${bot.seconds.toFixed(0).padStart(5)} s  ${name}`)},to=(id:string,near=1.6)=>bot.walk(all,at(id),{near})
   try{
      step('the landing',()=>{to('hubLight');bot.wait(.3)})
      step('the hill',()=>{to('hillLight');wedges(m);across(m)})
      step('the crying cloud',()=>{to('backLight');cry(m)})
      step('the clouds',()=>{const {weather}=run;bot.until(()=>!weather.raining&&weather.fall<.1,60);bot.walk(all,at('cloudSign'),{near:1.6}).go(-29.6,-10.6,{near:.6}).leap(-28,-9,{near:.5,wide:1.6});clouds_(m);seed(m,'star3')})
      step('Nonpareil',()=>{bot.go(-26,-14,{near:2.5,patience:15});to('nonpareil').act('nonpareil')})
      step('the Steps',()=>{to('stepsLight');keys(m)})
      step('the bale',()=>melt(m))
      step('Nod',()=>{to('nodLight');to('praline').act('praline');to('nougat').act('nougat');to('tablet').act('tablet');lullaby(m)})
      step('the sheep',()=>{to('meadowLight');to('dragee').act('dragee');herd(m);seed(m,'star1')})
      step('the Coil',()=>{spring(m);to('coilLight')})
      step('the stars',()=>{wake(m);seed(m,'star2')})
      step('the Lullaby',()=>{to('hubLight');bot.go(1.4,-19.6,{near:.8,patience:14}).wait(.2);expect(run.jan.inTune).toBe(true);run.remember();bot.until(()=>!run.trail.scene,20)})
      step('Sir Floofalot',()=>{out(m);fight(m)})
   }finally{console.log('## '+done.join('\n## '))}
   for(const id of ['star1','star2','star3'])expect(j.inventory.has(id),id).toBe(true)
   for(const id of ['container','home','songGate','moon','bubble'])expect(j.flags.has(id)||j.carries(id),id).toBe(true)
   expect(run.showEnd).toBe(true);expect(run.errands.known().filter(e=>!e.done(run)).map(e=>e.id)).toEqual([])
},240000)
