import {TAU,clamp,mix,noise,smooth} from '../../src/math'
import {aloft,balconies,bark,brackets,brittle,core,crown,draught,floorY,fungus,gaps,gullet,hollow,nest,off,plates,reachOf,roofed,scales,seat,shelves,stair,vine} from '../stage/heartwood'

// The great tree cut open from the crown to the door, as somebody would draw
// it who has climbed it: height is height here, and left is west.
export const amid=801,low=757,scale=6.3,half=88,top=402
const px=(x:number)=>amid+x*scale,py=(y:number)=>low-(y-floorY)*scale
type Ink=CanvasRenderingContext2D
const plum='#4b2a48',paper='#fff3e4'
// Where on it somebody in the tree, on its bark or in its crown is.
export function aloftOn(x:number,n:number,y:number):[number,number]|undefined{
   if(!roofed(x,n,y)&&!hollow(x,n,y)&&!(y>62&&y<104&&reachOf(x,n,Math.min(y,92))<15))return
   return [px(clamp(x,-12,12)),py(Math.min(y,102))]
}
function dot(c:Ink,x:number,y:number,r:number,tint:string){c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function frame(c:Ink,pad:number){
   const a=half+pad,h=top-pad,b=low+22+pad
   c.beginPath();c.moveTo(amid-a,b-14);c.lineTo(amid-a,h+74);c.bezierCurveTo(amid-a,h+18,amid-46,h,amid,h);c.bezierCurveTo(amid+46,h,amid+a,h+18,amid+a,h+74);c.lineTo(amid+a,b-14);c.quadraticCurveTo(amid+a,b,amid+a-14,b);c.lineTo(amid-a+14,b);c.quadraticCurveTo(amid-a,b,amid-a,b-14);c.closePath()
}
function bell(c:Ink,x:number,y:number,rung:boolean){
   dot(c,x,y,10.5,plum);dot(c,x,y,8.4,rung?'#ffd98a':'#dfe6ee')
   c.strokeStyle=plum;c.lineWidth=2;c.beginPath();c.moveTo(x-4.3,y+3);c.quadraticCurveTo(x-2.7,y-5.6,x,y-5.6);c.quadraticCurveTo(x+2.7,y-5.6,x+4.3,y+3);c.closePath();c.stroke();dot(c,x,y+4.5,1.5,plum)
}
export function drawCutaway(c:Ink,flags:Set<string>,completed:number){
   const open=(id:string)=>flags.has(id),stage=gaps.findIndex(o=>!open(o.id)),crowned=open('crownDoor'),high=crowned?aloft.y+4:draught.tops[stage<0?4:stage]
   c.save()
   c.translate(2,4);frame(c,7);c.fillStyle='#4b2a4855';c.fill();c.translate(-2,-4)
   frame(c,5);c.fillStyle=paper;c.fill();frame(c,1);c.fillStyle=plum;c.fill()
   frame(c,0);c.clip()
   const w=2*half,h=Math.ceil(low+22-top),shot=document.createElement('canvas');shot.width=w;shot.height=h
   const pen=shot.getContext('2d')!,bits=pen.createImageData(w,h)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i-half)/scale,y=floorY+(low-(j+top))/scale,side=x<0?270:90,r=Math.abs(x),out=y<92?bark(side,Math.max(44,y))+.35*Math.sin(y*.9+side):0,k=4*(i+j*w),grain=.93+.14*noise(x*1.1+3,y*(y>crown.y?1.1:.35))
      // Evening sky first, then the tree, then what is hollow in it.
      let ink=[mix(214,243,smooth(44,96,y)),mix(176,214,smooth(44,96,y)),mix(196,206,smooth(44,96,y))]
      const cloud=noise(x*.23+9,y*.21);if(cloud>.56)ink=ink.map(q=>Math.min(255,q+13))
      const inner=y<crown.y?core(side,Math.max(floorY,y)):y<aloft.y?gullet(y)+.2:0
      const fork=y>=86&&y<99?Math.min(Math.abs(r-mix(5.6,11.6,smooth(86,99,y))),Math.abs(r-mix(3.6,5.9,smooth(86,99,y)))):9
      if(r<out&&y<92||y>=86&&y<96&&r<mix(8.6,3.8,smooth(88,96,y))||fork<mix(2.6,1.3,smooth(86,99,y))){
         // The cut runs through its years.
         const ring=.5+.5*Math.sin((out-r)*7+noise(y*.4,side)*4)
         ink=[mix(132,176,ring),mix(92,128,ring),mix(74,96,ring)]
         if(r>out-.45&&y<90)ink=[98,68,62]
      }
      if(y<floorY-.1&&r<16)ink=[108,92,74]
      if(y>=floorY-.15&&r<inner){
         const lit=smooth(high+1,high-5,y)*Math.exp(-((x/3.3)**2)),deep=smooth(floorY,crown.y,y)
         ink=[mix(mix(78,112,deep),246,lit*.86),mix(mix(46,66,deep),168,lit*.86),mix(mix(62,66,deep),160,lit*.86)]
         ink=ink.map(q=>q*(1-.22*smooth(inner-1.7,inner,r)))
      }
      for(let q=0;q<3;q++)bits.data[k+q]=clamp(ink[q]*grain,0,255)
      bits.data[k+3]=255
   }
   pen.putImageData(bits,0,0);c.drawImage(shot,amid-half,top)
   // Blossom all round the deck.
   for(let i=0;i<70;i++){const a=i*2.39996,q=Math.sqrt(i/70),x=amid+Math.cos(a)*q*112,y=top+6+Math.sin(a)*q*34;if(y>top+34&&Math.abs(x-amid)<46)continue;dot(c,x,y,10,i%3?'#e59aa6':i%2?'#f6cdca':'#d5808f')}
   // What one stands on: the far ones first.
   for(const o of [...shelves].sort((a,b)=>Math.cos(a.a0/57.3)-Math.cos(b.a0/57.3))){
      const xs:number[]=[];for(let d=o.a0;;d+=3){const e=((d-o.a0)%360);if(e>((o.a1-o.a0)%360+360)%360)break;for(const r of [o.r0,core(d,o.y)])xs.push(seat(d,r,o.y).x)}
      const a=px(Math.min(...xs)),b=px(Math.max(...xs)),y=py(o.y)
      c.fillStyle='#43303acc';c.beginPath();c.roundRect(a-1.5,y-1.5,b-a+3,9,4);c.fill()
      c.fillStyle='#8c6248';c.beginPath();c.roundRect(a,y,b-a,6,3);c.fill()
      c.fillStyle=o.boards?'#d9b184':'#a9b45e';c.beginPath();c.roundRect(a,y-1,b-a,3.2,1.6);c.fill()
   }
   for(const [d,r,y] of brackets){const p=seat(d,r,y);c.fillStyle=plum;c.beginPath();c.ellipse(px(p.x),py(y),6.4,3.4,0,0,TAU);c.fill();c.fillStyle='#e9c49a';c.beginPath();c.ellipse(px(p.x),py(y),5,2.2,0,0,TAU);c.fill()}
   for(const [d,r,y] of brittle){const p=seat(d,r,y);c.fillStyle='#e3b98c';c.beginPath();c.ellipse(px(p.x),py(y),4.4,1.9,0,0,TAU);c.fill()}
   // The two leaves on their vine.
   const pan=(o:{deg:number;r:number},y:number)=>{const p=seat(o.deg,o.r,y);c.strokeStyle='#8fa264';c.lineWidth=1.4;c.beginPath();c.moveTo(px(p.x),py(scales.beam));c.lineTo(px(p.x),py(y));c.stroke();c.fillStyle='#b9cc7a';c.beginPath();c.ellipse(px(p.x),py(y),6,2.2,0,0,TAU);c.fill()}
   pan(scales.near,scales.y+(open('windowWest')?2.4:0));pan(scales.far,scales.y+(open('windowWest')?0:2.4))
   c.strokeStyle='#8fa264';c.lineWidth=1.8;c.beginPath();c.moveTo(px(seat(scales.near.deg,3.4,70).x),py(scales.beam));c.lineTo(px(seat(scales.far.deg,3.4,70).x),py(scales.beam));c.stroke()
   // The way round the bark goes behind the tree.
   const pts=[...[fungus,...plates.slice(0,3),nest].map(o=>off(o)),...Array.from({length:8},(_,i)=>vine.road.at(vine.road.length*(i+1)/8)),...plates.slice(3).map(o=>off(o))]
   c.strokeStyle='#fff3e4d8';c.lineWidth=2.6;c.setLineDash([1,5.4]);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(px(p.x),py(p.y)-3):c.moveTo(px(p.x),py(p.y)-3));c.stroke();c.setLineDash([])
   for(const o of balconies){
      const s=o.id==='balconyWest'?-1:1,a=px(s*(bark(o.gap.deg,o.y)*Math.abs(Math.sin(o.gap.deg/57.3))+1.7)),y=py(o.y)
      c.fillStyle=plum;c.fillRect(a-14,y-1,28,5);c.fillStyle='#d9b184';c.fillRect(a-13,y,26,3);c.strokeStyle='#b98c68';c.lineWidth=2;c.beginPath();c.moveTo(a-s*13,y-15);c.lineTo(a+s*12,y-11);c.stroke()
   }
   // Windows and door: amber while they are shut.
   for(const o of gaps){
      const p=seat(o.deg,core(o.deg,o.y)-(o.round?1:.3),o.y),x=px(p.x*(o.round?1:.98)),y=py(o.y),rx=Math.max(3.4,o.half*scale*.62),ry=Math.max(4,o.tall*scale*.92),shut=!open(o.id)
      for(const [grow,tint] of [[2.4,plum],[0,shut?'#e8932e':'#fff6d8']] as const){c.fillStyle=tint;c.beginPath();if(o.round)c.arc(x,y,rx+1+grow,0,TAU);else{c.moveTo(x-rx-grow,y+ry+grow*.6);c.lineTo(x-rx-grow,y);c.arc(x,y,rx+grow,Math.PI,0);c.lineTo(x+rx+grow,y+ry+grow*.6);c.closePath()}c.fill()}
      if(shut)dot(c,x-1.4,y-1.6,1.4,'#ffd98a')
   }
   {const p=seat(312,17,46);c.fillStyle='#cbb99c';for(let i=0;i<4;i++)c.fillRect(px(p.x)-3+i*-3.4,py(stair.top)+4+i*3.2,13,3)}
   // The door in the crown, and the deck over it.
   const lid=py(crown.y)
   if(!crowned)for(let i=-3;i<=3;i++){c.fillStyle=i%2?'#c9566b':'#e08a98';c.beginPath();c.ellipse(px(i*1.12),lid,4.6,2.8,0,0,TAU);c.fill()}
   else for(const s of [-1,1])for(let i=0;i<3;i++){c.fillStyle=i%2?'#c9566b':'#e08a98';c.beginPath();c.ellipse(px(s*(crown.r+.2)),lid+3+i*4,2.4,4.6,s*.5,0,TAU);c.fill()}
   for(const s of [-1,1]){const a=px(aloft.x+s*aloft.hole),b=px(aloft.x+s*aloft.w);c.fillStyle=plum;c.fillRect(Math.min(a,b)-1,py(aloft.y)-1,Math.abs(b-a)+2,5);c.fillStyle='#d9b184';c.fillRect(Math.min(a,b),py(aloft.y),Math.abs(b-a),3)}
   for(const [id,x,y] of [['trunkLight',4.2,floorY],['westLight',-9.6,69.95],['light3',aloft.x-1.9,aloft.y]] as const){const a=px(x),b=py(y)-7;dot(c,a,b,5.2,plum);dot(c,a,b,3.7,open(id)||id==='light3'&&completed>2?'#ffcf6a':'#cfc0c4')}
   bell(c,px(-11.6),py(79.6),open('trunkWest'));bell(c,px(11.6),py(79.2),open('trunkEast'))
   c.restore()
}
