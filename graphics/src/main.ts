import * as T from 'three'
import {setVista} from './world/layout'
import {valleyClouds} from './world/mist'
import {alpine} from './world/alpine'
import {makeSky} from './render/sky'
import {lights,setLight} from './render/field'
import {Film,colourTarget} from './render/film'
import {fresh,type Lab} from './state'

const url=new URLSearchParams(location.search),test=url.has('qa')
const canvas=document.querySelector<HTMLCanvasElement>('#view')!
const scene=new T.Scene()
const state=fresh(),u=lights()
const camera=new T.PerspectiveCamera(42,1,.045,1850)
setVista(camera)
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.info.autoReset=false
const film=new Film(u),raw=colourTarget(1,1,true)
const sky=makeSky(u)
scene.add(sky,alpine(u),valleyClouds(u))

function resize(){
  const w=Math.max(1,Math.round(innerWidth*state.scale)),h=Math.max(1,Math.round(innerHeight*state.scale))
  renderer.setSize(w,h,false)
  canvas.style.width='100vw'
  canvas.style.height='100dvh'
  camera.aspect=w/h
  camera.updateProjectionMatrix()
  u.pixel.value.set(1/w,1/h)
  film.resize(w,h)
  raw.setSize(w,h)
}
resize()
addEventListener('resize',resize)
let time=0
function draw(t=time){
  time=t;setLight(u,state,time)
  renderer.info.reset()
  renderer.setRenderTarget(raw)
  renderer.render(scene,camera)
  film.draw(renderer,camera,raw.texture,raw.depthTexture!)
}
function shot(options:{time?:number,settings?:Partial<Lab>,name?:string}={}){
  if(options.settings){Object.assign(state,options.settings);resize()}
  draw(options.time??0)
  return {...renderer.info.render,...renderer.info.memory,n:renderer.info.programs?.length}
}
if(test){
 Object.assign(window,{lab:{shot,draw,camera,renderer,state,scene}})
}else{
 renderer.setAnimationLoop(ms=>draw(ms*.001))
}
