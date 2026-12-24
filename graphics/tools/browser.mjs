import {createServer,preview} from 'vite'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'

export const out=resolve(process.env.OUT??'test-results/shots')
export const width=Number(process.env.W||1254),height=Number(process.env.H||Math.round(width*941/1672))
export async function withViewer(cb){
 const {SITE,PROD,MESA,VULKAN,PORT}=process.env
 const configFile=process.env.ISLAND?`vite.${process.env.CHAPTER||'berry'}.ts`:undefined
 const host='127.0.0.1',port=Number(PORT||5216)
 const server=SITE?null:PROD
   ?await preview({configFile,preview:{host,port,strictPort:true}})
   :await createServer({configFile,server:{host,port,strictPort:true,hmr:false,watch:null}})
 if(!PROD)await server?.listen()
 const browser=await chromium.launch({headless:!MESA,args:['--enable-gpu','--disable-gpu-watchdog','--enable-unsafe-webgpu',
   ...VULKAN?['--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan','--disable-vulkan-surface','--ignore-gpu-blocklist']:
   MESA?['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']]})
 const errors=[]
 try{
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
   page.on('console',m=>{
     if(m.type()==='error'||m.text().includes('GL_INVALID_'))errors.push(m.text())
     if(!m.text().includes('ReadPixels'))console.log(m.text().slice(0,2500))
   })
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
   page.on('requestfailed',r=>console.warn(r.url(),r.failure()))
   page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())})
   await mkdir(out,{recursive:true})
   const start=performance.now()
   await page.goto((SITE||('http://'+host+':'+port+'/'))+'?qa'+(process.env.ISLAND&&!process.env.DISPLAY_SCALE?'&native':'')+(process.env.PARAMS||''),{timeout:95000})
   await page.waitForFunction(()=>window.lab,null,{timeout:90000})
   const info=await page.evaluate(()=>{
     const gl=window.lab.renderer.getContext()
     return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL),Math.round(performance.now())]
   })
   console.log(info.join(' • '),width,height)
   await cb(page,start)
   if(errors.length)throw Error(errors[0])
 }finally{
   await browser.close()
   if(PROD)server?.httpServer.close()
   else await server?.close()
 }
}

export async function save(page,path,options={}){
 const now=performance.now()
 const {data,stats}=await page.evaluate(settings=>{
   const stats=window.lab.shot(settings)
   const data=window.lab.renderer.domElement.toDataURL().split(',')[1]
   return {data,stats}
 },options)
 const {writeFile}=await import('node:fs/promises')
 await writeFile(path,Buffer.from(data,'base64'))
 return {...stats,readbackMs:Math.round(performance.now()-now)}
}
