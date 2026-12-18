import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const dir='test-results/live'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({headless:!process.env.MESA,args:['--enable-gpu','--disable-gpu-watchdog',
  ...process.env.MESA?['--use-gl=angle','--use-angle=gl','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']]})
const base=process.env.SITE||'https://pnz1990.github.io/vooo-game/graphics/'
const width=Number(process.env.W||1270),height=Number(process.env.H||715)
try{
  const p=await browser.newPage({viewport:{width,height}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text()+' '+m.location().url)})
  if(!process.env.SITE)for(const name of ['../','../3d/']){
    const p=await browser.newPage({viewport:{width,height}})
    const r=await p.goto(new URL(name,base).href)
    console.log(name,r.status(),await p.title())
    if(!r.ok())throw Error('Route failed')
    await p.waitForSelector('canvas',{state:'attached'})
    await p.close()
  }

  const r=await p.goto(base+'?check='+Date.now()+(process.env.PARAMS||''),{timeout:90000})
  console.log(base,r.status(),await p.title())
  if(!r.ok())throw Error('Lab failed')
  const snap=async key=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await p.screenshot({path:dir+'/'+key+'.png',timeout:60000})
  }
  await p.waitForSelector('main button,main select',{timeout:30000})
  await snap('entry')
  console.log('Fetched',await p.evaluate(()=>[...document.scripts].map(s=>s.src)))
  if(await p.locator('#choose').count()){
     await p.locator('#choose').click()
     await snap('menu')
     await p.locator('[data-view="lake"]').click()
     await p.locator('#controls').click()
     await snap('settings')
     await p.locator('#compare').click()
     await p.locator('#hour').fill('12')
     await p.locator('#controls').click()
     await snap('compare')
  }else{
     await p.selectOption('select','lake')
     await snap('overlook')
  }
  console.log(p.url(),errors)
  if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}
