import {V,TAU,clamp,mix,smooth} from '../../src/math'
import type {Stroke} from '../../src/render/drawn'
import {contour,rounded,type Point2} from '../../src/world/contour'
import {ground,neck,tail} from './land'
import {onBack,skull,spines} from './hill'

// What the hill, two pale lines in the lake and the Nodding Rock are when one
// looks at them all at once and from very high up.
const up=(x:number,n:number)=>new V(x,Math.max(.4,ground(x,n)+.4,onBack(x,n)<4?onBack(x,n)+.3:.4),-n)
const tube=(c:typeof neck,x:number,n:number,a:number,b:number)=>{const o=c.near(x,n);return mix(a,b,clamp(o.station/c.length))-o.distance}
function skin(x:number,n:number){
   const s=(n-skull.n)/skull.long+.5,wide=4.9*Math.pow(Math.max(0,1-Math.pow(Math.abs(s-.40)/.66,2.6)),.5)*mix(1,.80,smooth(.45,.75,s))
   const head=s>-.3&&s<1.1?wide-Math.abs(x-skull.x):-9
   const h=onBack(x,n),hill=h>-3?clamp((h-.1)*.6,-4,4):-9
   // Softly joined: a neck grows out of a body.
   const k=1.4,all=[head,hill,tube(neck,x,n,3.8,3.0),tube(tail,x,n,3.5,.8)];let m=-9
   for(const v of all){const q=clamp(.5+.5*(v-m)/k);m=mix(m,v,q)+k*q*(1-q)}
   return m
}
export function likeness():Stroke[]{
   const [edge]=contour(skin,[-40,-52,40,58],.9),line=rounded(edge,2)
   // It begins at the tip of the tail and ends there.
   const tip=line.reduce((a,p,i)=>Math.hypot(p[0]+9,p[1]+46.4)<Math.hypot(line[a][0]+9,line[a][1]+46.4)?i:a,0),open=line.slice(0,-1),turned:Point2[]=[...open.slice(tip),...open.slice(0,tip+1)]
   const path=(l:Point2[])=>l.map(([x,n])=>up(x,n)),out:Stroke[]=[{path:path(turned),width:.40,from:0,to:.72}]
   // Shut eyes with lashes, two breaths of a nose, and what she wears along her back.
   for(const e of [-1,1]){
      const x=skull.x+e*2.5,n=skull.n-.6,arc=Array.from({length:15},(_,i)=>{const a=mix(.08,.92,i/14)*Math.PI;return [x+Math.cos(a)*1.45,n+Math.sin(a)*1.0] as Point2})
      out.push({path:path(arc).map(p=>p.setY(7)),width:.26,from:.72,to:.84})
      for(const q of [.2,.5,.8]){const a=q*Math.PI;out.push({path:[1.0,1.3,1.55].map(k=>new V(x+Math.cos(a)*1.45*k,7,-(n+Math.sin(a)*1.0*k*1.12))),width:.17,from:.82,to:.88})}
      out.push({path:Array.from({length:11},(_,i)=>{const a=i/10*TAU;return new V(skull.x+e*1.15+Math.cos(a)*.42,7,-(skull.n+5.6+Math.sin(a)*.30))}),width:.18,from:.84,to:.90})
   }
   spines.forEach(([x,n,h],i)=>out.push({path:[[-.5,0],[-.12,1.15],[.16,1.2],[.55,0]].map(([a,b])=>new V(x+a*h,onBack(x,n)+.5,-(n-.6+b*h))),width:.24,from:.80+i*.014,to:.88+i*.014}))
   return out
}
