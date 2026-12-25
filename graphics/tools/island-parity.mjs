// Compare two builds with OUT=... and an optional BASE=... directory.
import {withViewer,out} from './browser.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {strictEqual} from 'node:assert'
process.env.ISLAND='1'
for(const name of (process.env.LEVELS??'berry,volcano,cherry,banana,grape').split(',')){
 process.env.CHAPTER=name
 if(process.env.ROOT)process.env.SITE=process.env.ROOT+'/'+name+'/'
 await withViewer(async page=>{
   const {image,state}=await page.evaluate(()=>{
     const game=window.island,hero=game.run.hero
     game.align(false)
     for(let i=0;i<60;i++){
       game.move({east:0,north:i<30?1:0,jump:i===10,hold:i>=10&&i<26,dash:false,soft:false,interact:false,bonk:false,shoot:false,guard:false},1/60,false)
     }
     game.draw()
     return {image:window.lab.renderer.domElement.toDataURL().split(',')[1],
        state:[hero.p.toArray(),hero.v.toArray(),game.g.camera.position.toArray(),game.clock,game.g.state]}
   })
   for(const [ext,data] of [['png',Buffer.from(image,'base64')],['json',Buffer.from(JSON.stringify(state))]]){
      const file='/'+name+'.'+ext
      await writeFile(out+file,data)
      if(process.env.BASE){
         const baseline=await readFile(process.env.BASE+file)
         const same=data.equals(baseline)
         if(ext==='json')strictEqual(same,true,file+' changed')
         else if(!same){
            const {peak,pixels}=await page.evaluate(async pair=>{
               const load=async encoded=>{
                  const img=new Image()
                  img.src='data:image/png;base64,'+encoded
                  await img.decode()
                  const {width,height}=img
                  const ctx=new OffscreenCanvas(width,height).getContext('2d')
                  ctx.drawImage(img,0,0)
                  return {width,height,data:ctx.getImageData(0,0,width,height).data}
               }
               const [a,b]=await Promise.all(pair.map(load))
               if(a.width!==b.width||a.height!==b.height)throw Error('Different resolutions')
               let peak=0,pixels=0
               for(let i=0;i<a.data.length;i+=4){
                  let d=0
                  for(let k=i;k<i+4;k++)d=Math.max(d,Math.abs(a.data[k]-b.data[k]))
                  if(d)pixels++
                  peak=Math.max(peak,d)
               }
               return {peak,pixels}
            },[baseline.toString('base64'),image])
            console.log(file,{peak,pixels})
            // A repeat of the untouched lake can vary by 4/255 at the waterline.
            if(name!=='berry'||peak>4||pixels>32)process.exitCode=1
         }
      }
   }
   console.log(name,state[0])
 })
}
