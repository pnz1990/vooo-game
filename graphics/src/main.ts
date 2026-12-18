import {Gallery} from './render/gallery'
import {Look} from './motion/look'
import {views,viewFor} from './views'

const params=new URLSearchParams(location.search),test=params.has('qa')
const g=new Gallery(document.querySelector<HTMLCanvasElement>('#view')!,test)
const preset=viewFor(params.get('view')||'lilies')
g.open(preset.name)
const look=new Look(g)
addEventListener('resize',()=>g.resize())
const panel=document.querySelector('main')!
if(test){
  panel.hidden=true
  Object.assign(window,{lab:{g,look,shot:g.shot.bind(g),draw:g.draw.bind(g),camera:g.camera,renderer:g.renderer,state:g.state,scene:g.scene}})
}else{
  const menu=document.createElement('select')
  menu.ariaLabel='Choose a scene'
  for(const v of views)menu.add(new Option(v.title,v.name))
  menu.value=preset.name
  const guide=document.createElement('div')
  guide.innerHTML='Drag to look<span> · WASD to fly · Q/E down/up · R reset</span>'
  panel.replaceChildren(menu,guide)
  const open=()=>{
    g.open(menu.value);look.reset();menu.blur()
    history.replaceState({},'','?view='+menu.value)
  }
  menu.onchange=open
  addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.ctrlKey&&!e.metaKey)open()})
  let previous=0
  g.renderer.setAnimationLoop(ms=>{
    const dt=previous?Math.min(.08,(ms-previous)/1000):0
    previous=ms
    g.time+=dt
    look.tick(dt)
    g.draw()
  })
}
