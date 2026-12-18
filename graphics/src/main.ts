import {Gallery} from './render/gallery'
import {Look} from './motion/look'
import {parseShot} from './controls'
import {Studio} from './interface'

const params=new URLSearchParams(location.search),test=params.has('qa')
// ?embed: the scene alone, no studio and no camera controls (the 2D game's title screen frames
// the overlook this way); tells the page around it once the first frame is drawn
const embed=params.has('embed')
const loading=document.getElementById('loading')!
const canvas=document.querySelector<HTMLCanvasElement>('#view')!
const message=(text:string)=>{loading.hidden=false;document.getElementById('message')!.textContent=text}

function boot(){
  const g=new Gallery(canvas,test)
  const shot=parseShot(params)
  g.open(shot.name!,shot)
  if(embed){
    document.body.classList.add('embed')
    loading.style.visibility='hidden'
    addEventListener('resize',()=>g.resize())
    let previous=0,shown=false,held=false
    document.addEventListener('visibilitychange',()=>{previous=0})
    // the page around it holds the scene while it is out of sight
    addEventListener('message',e=>{
      if(e.source!==parent)return
      if(e.data?.vooo==='hold'){held=true;previous=0}
      if(e.data?.vooo==='run')held=false
    })
    g.renderer.setAnimationLoop(ms=>{
      if(document.hidden||held)return
      g.time+=previous?Math.min(.08,(ms-previous)/1000):0
      previous=ms
      g.draw()
      if(!shown){shown=true;loading.hidden=true;parent.postMessage({vooo:'scene-ready'},'*')}
    })
    return
  }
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
  if(embed)parent.postMessage({vooo:'scene-failed'},'*')
  message('The lake needs WebGL 2 and hardware acceleration. Try a recent browser with graphics enabled.')
  throw e
}
