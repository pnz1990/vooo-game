// The browser of every tool, started in one place. What the card needs to be told is said here and nowhere else: when it
// changes, it changes for all of them.
import {spawn} from 'node:child_process'
import {chromium} from 'playwright-core'
export const card=['--use-angle=vulkan','--enable-features=Vulkan','--enable-unsafe-webgpu','--enable-gpu','--ignore-gpu-blocklist']
let screen
// Without a window this browser draws with WebGPU but never puts it on the page. So it gets a screen that nobody sees.
const display=()=>process.env.DISPLAY||(screen??=new Promise((done,fail)=>{
   const x=spawn('Xvfb',['-displayfd','3','-screen','0','3840x2400x24','-nolisten','tcp'],{stdio:['ignore','ignore','ignore','pipe']})
   let s='';x.stdio[3].on('data',b=>{s+=b;if(s.includes('\n')){done(':'+s.trim());x.stdio[3].destroy();x.unref()}})
   x.on('error',()=>fail(Error('No screen: these tools need Xvfb')));process.on('exit',()=>x.kill())
}))
/** A browser that draws on the real card. */
export const chrome=async(more=[])=>chromium.launch({channel:'chromium',headless:false,env:{...process.env,DISPLAY:await display()},args:[...card,...more]})
/** One that only looks at pictures: compares, joins, measures them. */
export const plain=()=>chromium.launch({channel:'chromium'})
