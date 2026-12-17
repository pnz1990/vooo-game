import { PerspectiveCamera, MathUtils } from 'three'
import {V} from '../math'

// Design coordinates of the lake painting. Only stage directions are stored.
// Plane intersections place real world landmarks with depth, parallax and clearance.
export const plate={width:1672,height:941,focal:1260,horizon:337}
const {width,height,focal,horizon}=plate
export const fov=MathUtils.radToDeg(2*Math.atan(height/(2*focal)))
export const pitch=Math.atan((height/2-horizon)/focal)
const sin=Math.sin(pitch),cos=Math.cos(pitch)
export const overlook=new V(0,12,0)
export function ray(u:number,v:number){
 const a=(height/2-v)/focal
 return new V((u-width/2)/focal,a*cos-sin,-cos-a*sin)
}
export function stage(u:number,v:number,depth:number){
 const d=ray(u,v)
 return d.multiplyScalar(-depth/d.z).add(overlook)
}
export function bed(u:number,v:number,y=0){
 const d=ray(u,v)
 return d.multiplyScalar((y-overlook.y)/d.y).add(overlook)
}
export function setVista(cam:PerspectiveCamera){
 cam.position.copy(overlook)
 cam.rotation.set(-pitch,0,0,'YXZ')
 cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
export const home=stage(463,798,4.2)
export const pipPerch=stage(645,758,4.29)
export const star=ray(572,266).normalize()
export const fall=bed(1392,477)
export const arch=stage(768,274,205)
export const summit=stage(1227,18,520)

