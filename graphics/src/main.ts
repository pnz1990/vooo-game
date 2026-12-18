import {Gallery} from './render/gallery'
import {Look} from './motion/look'
import {parseShot} from './controls'
import {Studio} from './interface'

const params=new URLSearchParams(location.search),test=params.has('qa')
const loading=document.getElementById('loading')!
const canvas=document.querySelector<HTMLCanvasElement>('#view')!
const message=(text:string)=>{loading.hidden=false;document.getElementById('message')!.textContent=text}

function boot(){
  const g=new Gallery(canvas,test)
  const shot=parseShot(params)
  g.open(shot.name!,shot)
  const look=new Look(g)
  if(test){
    loading.hidden=true
    Object.assign(window,{lab:{g,look,shot:g.shot.bind(g),draw:g.draw.bind(g),camera:g.camera,renderer:g.renderer,state:g.state,scene:g.scene}})
    return
  }
  const ui=new Studio(g,look,params)
  addEventListener('resize',()=>{g.resize();ui.dirty=true})
  let previous=0
  document.addEventListener('visibilitychange',()=>{previous=0})
  g.renderer.setAnimationLoop(ms=>{
    if(document.hidden)return
    const duration=previous?(ms-previous)/1000:0
    const dt=Math.min(.08,duration)
    previous=ms
    if(!ui.pause)g.time+=dt
    look.tick(dt)
    if(!ui.pause||ui.dirty||look.moving||ui.measuring){
      g.draw()
      if(!loading.hidden)loading.hidden=true
    }
    ui.after(ms,duration)
  })
}
canvas.addEventListener('webglcontextlost',()=>message('Graphics paused. Waiting for the browser to recover…'))
canvas.addEventListener('webglcontextrestored',()=>location.reload())
try{boot()}catch(e){
  message('The lake needs WebGL 2 and hardware acceleration. Try a recent browser with graphics enabled.')
  throw e
}
