import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {withViewer,out,width,height} from './browser.mjs'
import {writeFile} from 'node:fs/promises'

// Fixed simulation time decouples film playback from machine throughput.
// Each take starts from the same reset, including vegetation phase and wakes.
const {FPS='24',SECONDS_PER_TAKE='4',TAKE='review',KEEP,SET='{}'}=process.env
const fps=Number(FPS),settings=JSON.parse(SET)
const args=process.argv.slice(2)
const takes=(args.length?args:['lilies','dive','flight']).map(arg=>{
  const [name,sec=SECONDS_PER_TAKE,offset=0]=arg.split(':')
  return {name,frames:Math.round(+sec*fps),offset:+offset}
})
const meta={width,height,fps,takes,settings}
await withViewer(async page=>{
  const path=out+'/'+TAKE
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','pipe:0',
    '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_color_matrix=bt709','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:v','libx264','-preset','medium','-crf','16','-movflags','+faststart',path+'.mp4'],{stdio:['pipe','inherit','inherit']})
  const done=once(ff,'close')
  let serial=0
  try{
    for(const {name,frames,offset} of takes){
      console.log('Take',name,frames)
      await page.evaluate(({name,settings,offset})=>{
        const {g,look}=window.lab
        g.open(name,{settings,time:offset})
        if(g.view.name!==name)throw new Error('No view '+name)
        look.reset()
      },{name,settings,offset})
      for(let i=0;i<frames;i++){
        const data=await page.evaluate(({t,dt,i,name})=>{
           const {g,look}=window.lab
           g.time=t
           if(name==='lilies'&&i>0&&Math.abs(t-.55)<dt*.5)look.touch(innerWidth*.45,innerHeight*.77)
           look.tick(dt)
           g.draw()
           return g.canvas.toDataURL('image/jpeg',.98).split(',')[1]
        },{t:offset+i/fps,dt:1/fps,i,name})
        const buffer=Buffer.from(data,'base64')
        if(!ff.stdin.write(buffer))await once(ff.stdin,'drain')
        if(KEEP)await writeFile(path+'-'+String(serial).padStart(5,'0')+'.jpg',buffer)
        serial++
      }
    }
  }finally{
    ff.stdin.end()
    const [code]=await done
    if(code)throw Error('ffmpeg exited with '+code)
  }
  await writeFile(path+'.json',JSON.stringify(meta,null,2))
  console.log('Wrote',path+'.mp4',serial,'frames')
})
