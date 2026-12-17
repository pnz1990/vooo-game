import {createServer,preview} from 'vite';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const live=process.argv[2]==='live';
const prod=live||process.argv[2]==='production';
const server=process.env.URL||live?null:prod?await preview({preview:{host:'127.0.0.1',port:5186,strictPort:true}}):await createServer({server:{host:'127.0.0.1',port:5186,strictPort:true,hmr:false}});if(!prod)await server?.listen()
const out=resolve(process.env.OUT??'test-results/gallery');
await mkdir(out,{recursive:true});
const size=Number(process.env.WIDTH||960);
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--enable-gpu','--enable-unsafe-webgpu']});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:size,height:Math.round(size*9/16)},
    ...(process.env.VIDEO?{recordVideo:{dir:out,size:{width:size,height:Math.round(size*9/16)}}}:{})});
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2500));if(m.type()==='error')errors.push(m.text())});
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  const gpu=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL)
  });
  console.log(gpu);
  if(prod){
    const url=live?'https://pnz1990.github.io/vooo-game/3d/':process.env.URL||'http://127.0.0.1:5186/';
    if(live){
      const classic=await page.request.get('https://pnz1990.github.io/vooo-game/');
      console.log('Classic',classic.status(),(await classic.text()).match(/<title>[^<]*/)?.[0])
    }
    page.on('response',r=>{if(r.status()>=400||r.url().endsWith('.js'))console.log(r.status(),r.url())});
    const result=await page.goto(url,{timeout:45000});
    if(!result.ok())throw Error('Page '+result.status());
    console.log('New build',await page.title());
    await page.setViewportSize({width:720,height:405});
    await page.waitForSelector('[data-act=begin]');
    await page.screenshot({path:out+'/live.png'});
    await page.locator('[data-act=begin]').click();
    await page.waitForSelector('#hud');
    await page.keyboard.press('KeyG');await page.keyboard.down('KeyW');
    await page.waitForFunction(()=>document.querySelector('#prompt')?.textContent.includes('Bramble'),{},{timeout:45000});
    await page.keyboard.up('KeyW');await page.keyboard.press('KeyE');
    await page.waitForSelector('.speech');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.waitForSelector('[data-act=return]');
    await page.reload();
    await page.getByText('Continue',{exact:true}).waitFor();
    console.log('Production play and save passed at',url)
  }else if(process.argv[2]!=='probe'){
    await page.goto((process.env.URL||'http://127.0.0.1:5186/')+'?qa');
    await page.waitForFunction(()=>window.qa,{},{timeout:45000});
    const shots=process.argv.slice(2).flatMap(s=>s==='cast'?
      ['vooo','vooo-90','vooo-180','pip','bramble','melodica','boss0','boss1','boss2','boss3','boss4','boss5','boss7','boss8',
        'strawberry','pod','zoomer','cherry','banana','grape','lolli','floss','mallo','crab','puffer','urchin','angler','shrimp','jelly'].map(k=>'asset-'+k):[s]);
    const names=shots.length?shots:['title','berry','hero','water','dive',...Array.from({length:10},(_,i)=>'island'+i),'night','storm','sunset'];
    const stats={gpu};
    for(const name of names){
      if(name==="profile"){const {profile}=await import("./profile.mjs");await profile(page,out,gpu);continue}
      if(name==='play'){
        const {play}=await import('./play.mjs');await play(page,out);continue;
      }
      const result=await page.evaluate(name=>window.qa.shot(name),name);
      console.log(name,JSON.stringify(result));
      stats[name]=result;
      await page.screenshot({path:out+'/'+name+'.png'});
    }
    await writeFile(out+'/report.json',JSON.stringify(stats,null,2));
    if(names.length>1&&!names.includes('play')&&!names.includes('profile')){
      const images=await Promise.all(names.map(async name=>[name,(await readFile(out+'/'+name+'.png')).toString('base64')]));
      const sheet=await page.evaluate(async images=>{
        const c=document.createElement('canvas');c.width=1200;c.height=249*Math.ceil(images.length/3);
        const ctx=c.getContext('2d');ctx.fillStyle='#102633';ctx.fillRect(0,0,c.width,c.height);
        ctx.fillStyle='white';ctx.font='14px sans-serif';
        for(const [i,[name,b64]] of images.entries()){
          const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();
          const x=i%3*400,y=Math.floor(i/3)*249;
          ctx.drawImage(img,x,y,400,225);ctx.fillText(name,x+10,y+242)
        }
        return c.toDataURL().split(',')[1]
      },images);
      await writeFile(out+'/sheet.png',Buffer.from(sheet,'base64'));
    }
  }
  await page.close();
  if(errors.length)throw new Error(errors[0])
}finally{await browser.close();if(prod)server?.httpServer.close();else await server?.close()}
