// Run against the frozen game. Instrument its own dev clock in memory only.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'

const server=await createServer({
  root:resolve('../adventure'),
  server:{host:'127.0.0.1',port:5198,hmr:false,strictPort:true},
  plugins:[{name:'original-clock',enforce:'pre',transform(src,id){
    if(id.endsWith('/adventure/src/main.ts'))
      return src.replace('qa:{wilds','qa:{advance:(dt:number)=>{elapsed+=dt},wilds')
  }}]
})
const out=resolve('test-results/original')
await mkdir(out+'/walk',{recursive:true})
const args=['--enable-unsafe-swiftshader','--enable-gpu','--enable-unsafe-webgpu']
await server.listen()
const browser=await chromium.launch({args})
try{
  const page=await browser.newPage({viewport:{width:1024,height:576}})
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.goto('http://127.0.0.1:5198/?qa')
  await page.waitForFunction(()=>window.qa?.advance,null,{timeout:90000})
  const meta={}
  for(const name of ['berry','hero','water','dive','sunset','storm','night','asset-vooo-90','asset-vooo-180']){
    meta[name]=await page.evaluate(name=>window.qa.shot(name),name)
    await page.screenshot({path:out+'/'+name+'.png'})
    console.log(name,meta[name]?.tri)
  }
  await page.setViewportSize({width:768,height:432})
  await page.evaluate(()=>window.qa.shot('berry'))
  const frames=[]
  await page.keyboard.down('KeyW')
  for(let i=0;i<80;i++){
    if(i===12)await page.keyboard.down('Shift')
    if(i===23)await page.keyboard.down('Space')
    if(i===27)await page.keyboard.up('Space')
    if(i===34)await page.keyboard.down('KeyA')
    if(i===46)await page.keyboard.up('KeyA')
    if(i===55)await page.keyboard.down('ArrowRight')
    if(i===61)await page.keyboard.up('ArrowRight')
    if(i===68)await page.keyboard.up('KeyW')
    frames.push(await page.evaluate(()=>{
      const {game,controls,render,advance,follow,camera}=window.qa
      const start=performance.now()
      for(let j=0;j<3;j++){
        game.tick(controls.poll(1/60),follow.yaw,1/60)
        controls.pressed.clear()
      }
      advance(.05)
      render(.05)
      return {ms:performance.now()-start,feet:game.player.pos.toArray(),camera:camera.position.toArray()}
    }))
    await page.screenshot({path:out+'/walk/'+('000'+i).slice(-3)+'.png'})
    if(!(i%10))console.log(i,frames.at(-1).feet)
  }
  await writeFile(out+'/stats.json',JSON.stringify({meta,frames},null,2))
  execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','20','-i',out+'/walk/%03d.png','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',out+'/original.mp4'])
}finally{
 await browser.close()
 await server.close()
}
