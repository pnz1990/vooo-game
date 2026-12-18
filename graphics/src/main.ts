import {Gallery} from './render/gallery'
import {Look} from './motion/look'
import {viewFor} from './views'

const params=new URLSearchParams(location.search),test=params.has('qa')
const g=new Gallery(document.querySelector<HTMLCanvasElement>('#view')!,test)
const preset=viewFor(params.get('view'))
g.open(preset.name)
const look=new Look(g)
addEventListener('resize',()=>g.resize())
if(test){
  Object.assign(window,{lab:{g,look,shot:g.shot.bind(g),draw:g.draw.bind(g),camera:g.camera,renderer:g.renderer,state:g.state,scene:g.scene}})
}else{
  let previous=0
  g.renderer.setAnimationLoop(ms=>{
    const dt=previous?Math.min(.08,(ms-previous)/1000):0
    previous=ms
    g.time+=dt
    look.tick(dt)
    g.draw()
  })
}
