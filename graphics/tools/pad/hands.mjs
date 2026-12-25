// What the tools beside this one share: a pad, a Chrome with a real window that reads it as Chrome on Windows does, and the built game.
import net from 'node:net';import http from 'node:http';import {readFile} from 'node:fs/promises';import {extname,join} from 'node:path';import {execFileSync,spawn} from 'node:child_process';import {mkdirSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os'
import {chromium} from 'playwright-core'
export const here=import.meta.dirname,scratch=process.env.SCRATCH??join(tmpdir(),'vooo-pad'),screen=scratch+'/fb';mkdirSync(screen,{recursive:true})
export const wait=ms=>new Promise(r=>setTimeout(r,ms))
export const say=line=>new Promise(r=>{const c=net.connect(7070,'127.0.0.1',()=>c.write(line));c.on('data',()=>{c.end();r(true)});c.on('close',()=>r(true));c.on('error',()=>r(false))})
export const tap=async bit=>{await say('b '+(1<<bit));await wait(110);await say('b 0');await wait(250)}
export const B=0,A=1,Y=2,X=3,L=4,R=5,ZL=6,ZR=7,MINUS=8,PLUS=9,LS=10,RS=11
export const lean=(x=0,y=0,u=0,v=0)=>say('s '+[x,y,u,v].map(n=>Math.round(32768+32767*n)).join(' '))
export const padOn=async(serial='98:b6:e9:00:00:01')=>{await padOff();spawn('sudo',['-n','python3','-I',here+'/pad.py','Lic2 Pro Controller',serial],{stdio:'ignore',detached:true}).unref();await wait(2300)}
export const padOff=async()=>{if(await say('quit'))await wait(900)}
let xvfb
export const lights=async()=>{xvfb=spawn('Xvfb',[':77','-screen','0','1366x860x24','-fbdir',screen],{stdio:'ignore'});await wait(1200)}
const x=(...a)=>execFileSync('python3',[here+'/window.py',screen,...a.map(String)])
export const click=(a,b)=>x('click',a,b),shot=name=>x('shot',`${scratch}/${name}.png`)
const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'}
export const serve=(root=process.env.ROOT??join(here,'../../dist/game'))=>new Promise(r=>{const s=http.createServer(async(q,a)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/vooo-game/,'');if(p.endsWith('/'))p+='index.html'
   try{const b=await readFile(join(root,p));a.writeHead(200,{'content-type':type[extname(p)]??'application/octet-stream'});a.end(b)}catch{a.writeHead(404);a.end()}}).listen(0,()=>r(`http://localhost:${s.address().port}/vooo-game/`))})
// The left stick is lost, and the cross comes as one axis.
const windows=()=>{const real=navigator.getGamepads.bind(navigator);navigator.getGamepads=()=>real().map(p=>p&&{id:'Unknown Gamepad (Vendor: 0000 Product: 0000)',mapping:'',index:p.index,connected:p.connected,timestamp:p.timestamp,buttons:p.buttons,
   axes:[0,0,0,0,p.axes[3],0,0,0,0,(([x,y])=>x||y?((Math.round(Math.atan2(x,-y)/Math.PI*4)+8)%8)/3.5-1:9/7)([p.axes[4],p.axes[5]])]})}
export const browser=async(profile,{fresh=true,args=[]}={})=>{const dir=scratch+'/'+profile;if(fresh)rmSync(dir,{recursive:true,force:true})
   const ctx=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:false,viewport:null,env:{...process.env,DISPLAY:':77'},args:['--window-size=1366,860','--window-position=0,0','--no-first-run','--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist',...args]}),page=ctx.pages()[0]??await ctx.newPage(),errors=[]
   page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(windows)
   const words=async()=>(await page.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ')
   return {ctx,page,errors,words}}
// In the browser's little window: the first pad of the list, then Connect.
export const allow=async()=>{await wait(1500);click(207,176);await wait(400);click(503,511);await wait(1000)}
export const over=async code=>{await padOff();xvfb?.kill();process.exit(code??0)}
