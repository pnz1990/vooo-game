import type {PerspectiveCamera} from 'three'
import {clamp,V} from './math'
import {fresh,type Knob,type Lab} from './state'
import {viewFor,type Shot} from './views'

type Setting=[Knob,string,number,number,number?]
export const knobs:Record<string,Setting[]>={
  'Sky & air':[
    ['hour','Sun time',0,23.99,.01],
    ['wind','Wind speed',0,1.8],
    ['cloud','Cloud opacity',0,1],
    ['haze','Haze density',0,3.8],
    ['wetness','Storm light',0,1],
    ['atmosphere','Air perspective',0,1],
  ],
  'Lighting':[
    ['sunlight','Direct light',0,2],
    ['indirect','Sky & bounce',0,2],
    ['ambientOcclusion','Local occlusion',0,1.4],
    ['shadow','Shadow strength',0,1],
    ['transmission','Leaf translucency',0,1.8],
    ['detail','Material grain',0,1.6],
  ],
  'Water':[
    ['spectral','Gerstner → FFT',0,1],
    ['waves','Swell',0,2.4],
    ['reflection','Mirror',0,1],
    ['refraction','Refraction',0,2],
    ['turbidity','Absorption',.1,3],
    ['crest','Shore foam',0,2],
  ],
  'Lens':[
    ['exposure','Exposure',-2.5,2.5],
    ['focus','Near defocus',0,1.5],
    ['glow','Highlight glow',0,1.5],
    ['grade','Colour grade',0,1],
    ['aa','Edge smoothing',0,1,1],
    ['scale','Render scale',.4,1.6,.05],
  ],
}
export function clockName(hour:number){
  const minutes=Math.round(hour*60)%1440
  return [Math.floor(minutes/60),minutes%60].map(n=>('0'+n).slice(-2)).join(':')
}
export function parseShot(params:URLSearchParams){
  const name=viewFor(params.get('view')||'lake').name
  const settings:Partial<Lab>={}
  for(const [k,,min,max] of Object.values(knobs).flat()){
    const val=params.get(k)
    if(val&&Number.isFinite(+val))settings[k]=clamp(+val,min,max)
  }
  const shot:Shot={name,settings}
  const time=Number(params.get('t'))
  if(Number.isFinite(time))shot.time=clamp(time,0,36000)
  const camera=params.get('cam')?.split(',').map(Number)
  if(camera&&camera.length===7&&camera.every(v=>Number.isFinite(v)&&Math.abs(v)<2000)){
    shot.eye=camera.slice(0,3);shot.aim=camera.slice(3,6)
    shot.fov=clamp(camera[6],12,110)
  }
  return shot
}
export function shotParams(name:string,state:Lab,camera?:PerspectiveCamera,time?:number){
  const params=new URLSearchParams({view:name})
  const preset={...fresh(),...viewFor(name).settings}
  for(const k of Object.keys(state) as Knob[]){
    if(state[k]!==preset[k])params.set(k,String(state[k]))
  }
  const round=(x:number)=>Number(x.toFixed(5))
  if(camera){
    const aim=camera.getWorldDirection(new V()).multiplyScalar(10).add(camera.position)
    params.set('cam',[...camera.position,...aim,camera.fov].map(round).join(','))
  }
  if(time)params.set('t',String(round(time)))
  return params
}
