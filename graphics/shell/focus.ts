// From one button of a page to the next, the way the thumb points. Where there
// is nothing that way it goes on in the order they were written.
export type Way='up'|'down'|'left'|'right'
export interface Spread{left:number;top:number;width:number;height:number}
export function towards(all:readonly Spread[],from:number,way:Way){
   const a=all[from],flat=way==='left'||way==='right',sign=way==='left'||way==='up'?-1:1
   const mid=(o:Spread)=>[o.left+o.width/2,o.top+o.height/2] as const,[x,y]=mid(a)
   let best=-1,least=Infinity
   // What stands in the same row comes before what is only nearer.
   const beside=(o:Spread)=>Math.abs(mid(o)[1]-y)<Math.min(a.height,o.height)/2,row=flat&&all.some((o,i)=>i!==from&&beside(o)&&(mid(o)[0]-x)*sign>4)
   all.forEach((o,i)=>{
      if(i===from||row&&!beside(o))return
      const [u,v]=mid(o),dx=u-x,dy=v-y,on=(flat?dx:dy)*sign
      // Beside each other means that they really stand beside each other.
      const off=flat?Math.max(0,Math.abs(dy)-(a.height+o.height)/2):Math.max(0,Math.abs(dx)-(a.width+o.width)/2)
      if(on<4||flat&&Math.abs(dy)>on*1.2+8)return
      const cost=on+2.4*off+.3*Math.abs(flat?dy:dx)
      if(cost<least){least=cost;best=i}
   })
   return best>=0?best:(from+sign+all.length)%all.length
}
export function step(box:HTMLElement,way:Way){
   const list=Array.from(box.querySelectorAll<HTMLElement>('button')).filter(b=>b.offsetParent&&getComputedStyle(b).visibility!=='hidden')
   if(!list.length)return
   const i=list.indexOf(document.activeElement as HTMLElement)
   list[i<0?Math.max(0,list.findIndex(b=>b.classList.contains('gold'))):towards(list.map(b=>b.getBoundingClientRect()),i,way)].focus({preventScroll:true})
}
