// node tools/whatis.mjs build isle x,y,z@h px,py ... : what is painted at these dots of a 1600x900 picture?
import {chrome} from './chrome.mjs'
import {serve} from './pad/hands.mjs'
const [,,build,isle,at,...dots]=process.argv,root=await serve(build),b=await chrome(),p=await b.newPage({viewport:{width:1600,height:900}})
await p.goto(root+isle+'/?qa&native');await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000});await p.waitForTimeout(500)
console.log(await p.evaluate(([v,dots])=>{const I=window.island,S=window.stage,{run,g}=I,V=run.hero.p.constructor,still={east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false},[a,h]=v.split('@'),[x,y,z]=a.split(',').map(Number)
S.send('begin');I.locate(new V(x,run.floor.surface(x,z,y+2),z),+h);for(let i=0;i<50;i++){run.hero.immune=9;run.trail.scene=undefined;run.chat=undefined;I.move(still,1/60,i>40)}
const cam=g.camera,o=cam.position,all=[];g.scene.traverse(m=>{if(m.isMesh&&m.visible&&m.layers.mask&&!m.isInstancedMesh&&!m.isSkinnedMesh&&m.geometry.attributes.position?.itemSize===3&&!m.material.transparent)all.push(m)})
return dots.map(d=>{const [px,py]=d.split(',').map(Number),q=new V(px/800-1,1-py/450,.5).unproject(cam).sub(o).normalize();let best=1e9,name='nothing'
for(const m of all){const P=m.geometry.attributes.position.array,ix=m.geometry.index?.array,n=ix?ix.length:P.length/3,e=m.matrixWorld.elements,W=i=>{const a=P[i*3],b=P[i*3+1],c=P[i*3+2];return [e[0]*a+e[4]*b+e[8]*c+e[12]-o.x,e[1]*a+e[5]*b+e[9]*c+e[13]-o.y,e[2]*a+e[6]*b+e[10]*c+e[14]-o.z]}
 m.geometry.boundingSphere??m.geometry.computeBoundingSphere();const s=m.geometry.boundingSphere,c=s.center.clone().applyMatrix4(m.matrixWorld).sub(o),t=c.dot(q);if(c.lengthSq()-t*t>(s.radius*m.matrixWorld.getMaxScaleOnAxis())**2)continue
 for(let i=0;i<n;i+=3){const A=W(ix?ix[i]:i),B=W(ix?ix[i+1]:i+1),C=W(ix?ix[i+2]:i+2),u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],w=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],h=[q.y*w[2]-q.z*w[1],q.z*w[0]-q.x*w[2],q.x*w[1]-q.y*w[0]],k=u[0]*h[0]+u[1]*h[1]+u[2]*h[2];if(Math.abs(k)<1e-12)continue;const f=1/k,U=-f*(A[0]*h[0]+A[1]*h[1]+A[2]*h[2]);if(U<0||U>1)continue;const s_=[-A[0],-A[1],-A[2]],r=[s_[1]*u[2]-s_[2]*u[1],s_[2]*u[0]-s_[0]*u[2],s_[0]*u[1]-s_[1]*u[0]],Vv=f*(q.x*r[0]+q.y*r[1]+q.z*r[2]);if(Vv<0||U+Vv>1)continue;const T=f*(w[0]*r[0]+w[1]*r[1]+w[2]*r[2]);if(T>.05&&T<best){best=T;name=m.name+' < '+m.parent?.name}}}
return d+': '+name+' at '+best.toFixed(1)+' m'}).join('\n')},[at,dots]));process.exit(0)
