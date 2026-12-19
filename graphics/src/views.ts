import { PerspectiveCamera } from 'three'
import { V } from './math'
import {fov,setVista} from './world/layout'
import type {Lab} from './state'

export interface Shot{
  name?:string
  eye?:number[]
  aim?:number[]
  fov?:number
  settings?:Partial<Lab>
  time?:number
  orbit?:number
}
interface View extends Shot {
  name:string
  title:string
  family:string
  hint:string
}
export const views:View[]=[
  {name:'lake',title:'The overlook',family:'Berry Island',settings:{focus:.82},hint:'Follow the light from the ridge to the water.'},
  {name:'trail',title:'Pilgrim road',family:'Terrain',hint:'Look for light through the roadside canopy.',eye:[3.19,9.79,-9.4],aim:[5.61,7.37,-18],fov:57},
  {name:'bilberry',title:'Mother tree',family:'Vegetation',hint:'Inspect the leaves against the low sun.',eye:[-1.534,12.426,-3.68],aim:[-2.012,12.503,-4.415],fov:54},
  {name:'pennants',title:'The wind marker',family:'Materials',hint:'Watch the wind cross cloth, leaves and water.',eye:[7.86,8.69,-28.87],aim:[10.08,7.67,-34.64],fov:42},
  {name:'house',title:'Listening house',family:'Lighting',hint:'Visit the bell porch at dusk.',eye:[38.44,6.73,-66.05],aim:[44.22,5.881,-75.719],fov:43},
  {name:'water',title:'Open water',family:'Water',hint:'Click the lake to send out ripples.',eye:[-8,3.2,-48],aim:[-10,1.37,-116],fov:49},
  {name:'lilies',title:'The shallows',family:'Water',hint:'Look through the ripples to the lake bed.',eye:[-13.4,1.08,-17.41],aim:[-5.4,-2.47,-74.6],fov:51},
  {name:'dive',title:'Below the surface',family:'Water',hint:'Rise with E or dive with Q.',eye:[-12,-1.27,-28.3],aim:[-12.45,.21,-24.19],fov:76,settings:{hour:14.1}},
  {name:'river',title:'Headwaters',family:'Water',hint:'Follow the current to the cliff edge.',eye:[47.3,24.43,-113.1],aim:[54,21,-124]},
  {name:'falls',title:'Silver Threads',family:'Water',hint:'Watch the streams separate as they fall.',eye:[29.4,3.96,-78.8],aim:[47.2,11.92,-114],fov:46},
  {name:'pool',title:'Plunge pool',family:'Water',hint:'Watch the foam travel with the surface.',eye:[37.1,1.32,-88.4],aim:[42.1,4.7,-106.1],fov:55},
  {name:'light',title:'Afterglow',family:'Lighting',hint:'Compare skylight, bounce and shadow.',eye:[-3.4,3.2,-76],aim:[-8.18,4.45,-92],settings:{hour:17.23}},
  {name:'terrain',title:'The limestone basin',family:'Terrain',hint:'Inspect the bare escarpment.',eye:[-11.4,24.4,-51],aim:[11,3.7,-154],fov:52,settings:{hour:14.8}},
  {name:'grove',title:'Crown study',family:'Vegetation',hint:'Inspect wind and leaf transmission.',eye:[5.87,9.32,-22.87],aim:[9.56,7.35,-31.6],fov:42},
  {name:'stone',title:'Strata and moss',family:'Materials',hint:'Compare exposed rock and the wet margin.',eye:[.55,1.33,-41.6],aim:[.915,.55,-47],fov:44},
  {name:'sky',title:'Late light',family:'Atmosphere',hint:'Compare the ridge line at different hours.',eye:[0,45,-87],aim:[26,67,-257],fov:28},
  {name:'model',title:'Vooo',family:'Model',hint:'Drag to orbit or scroll to zoom.',eye:[0,1.013,2.87],aim:[0,.736,0],fov:34,settings:{hour:14.1}},
  {name:'back',title:'Travelling clothes',family:'Model',hint:'A close look at the scarf and the case.',eye:[-.86,1.307,-2.71],aim:[0,.736,0],fov:34,settings:{hour:17.44}},
  {name:'portrait',title:'Portrait',family:'Model',hint:'Check the light falling across Vooo’s face.',eye:[0,1.214,1.07],aim:[0,1.224,0],fov:28,settings:{hour:14.1}},
  {name:'pip',title:'Pip',family:'Model',hint:'Watch the seed glow between two pairs of translucent wings.',eye:[.352,.329,1.121],aim:[0,.281,0],fov:36,settings:{hour:15.1}},
  {name:'melodica',title:'Blue melodica',family:'Model',hint:'Theo’s 32 keys, from F to C.',eye:[.0,.736,.802],aim:[.0,.736,0],fov:28,settings:{hour:14.1}},
  {name:'stride',title:'From walk to run',family:'Motion',hint:'Drag to track the feet and the scarf.',eye:[3.04,.961,0],aim:[0,.736,0],fov:34,settings:{hour:15.3}},
  {name:'leap',title:'Double jump',family:'Motion',hint:'Look for the second push and the soft landing.',eye:[4.43,1.93,3.51],aim:[0,1.866,0],fov:44,settings:{hour:15.3}},
  {name:'flight',title:'Lake crossing',family:'Camera',hint:'A repeatable flight along the water.'}
]
export const viewFor=(s?:string|null)=>views.find(v=>v.name===s)||views[0]
export function pose(camera:PerspectiveCamera,shot:Shot){
 const {eye,aim}=shot
 if(!eye||!aim){setVista(camera);return}
 camera.position.fromArray(eye)
 camera.rotation.order='YXZ'
 camera.fov=shot.fov||fov
 camera.lookAt(new V().fromArray(aim))
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}
export function glide(camera:PerspectiveCamera,time:number){
  const f=.5-.5*Math.cos(Math.PI*time/15)
  camera.position.set(-8+27*f,15.1-f*11.24,-17-59*f)
  camera.lookAt(-11+61*f,1.2+8.47*f,-103-12*f)
  camera.fov=47-4*f
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
