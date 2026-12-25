// Chrome on Windows loses the left stick of many pads made for the Switch when
// they come over the air: what they tell is all there, but it is read wrongly.
// Where the browser lets us, the game listens to such a pad itself. It has to
// be allowed once with a click, and is remembered from then on.
interface Item{usages?:number[];usageMinimum?:number;usageMaximum?:number;isRange?:boolean;reportSize:number;reportCount:number;logicalMinimum:number;logicalMaximum:number}
interface Collection{usagePage:number;usage:number;children?:Collection[];inputReports?:{reportId:number;items:Item[]}[]}
interface Report extends Event{reportId:number;data:DataView}
interface Device extends EventTarget{opened:boolean;vendorId:number;productId:number;productName:string;collections:Collection[];open():Promise<void>}
interface Hid extends EventTarget{getDevices():Promise<Device[]>;requestDevice(o:{filters:{usagePage:number;usage:number}[]}):Promise<Device[]>}
const hid=()=>typeof navigator==='undefined'?undefined:(navigator as unknown as {hid?:Hid}).hid

// What was heard, in the shape in which the browser gives us a pad it knows
// nothing about: the buttons by number, and each axis at its own place.
export interface Heard{id:string;index:number;mapping:'';connected:boolean;timestamp:number;axes:number[];buttons:{pressed:boolean;touched:boolean;value:number}[];direct:true}
const hex=(n:number)=>n.toString(16).padStart(4,'0')
export const silent=(o:{productName:string;vendorId:number;productId:number},index=0):Heard=>({id:`${o.productName||'Unknown Gamepad'} (Vendor: ${hex(o.vendorId)} Product: ${hex(o.productId)})`,index,mapping:'',connected:true,timestamp:0,
   axes:[0,0,0,0,0,0,0,0,0,2],buttons:Array.from({length:16},()=>({pressed:false,touched:false,value:0})),direct:true})
const press=(o:Heard,i:number,on:boolean)=>{const b=o.buttons[i];if(b){b.pressed=b.touched=on;b.value=+on}}
const hat=(way:number)=>way>=0&&way<8?way/3.5-1:2
// The long report. Its three bytes of buttons, bit by bit, and where each one
// belongs in the short one.
const long:[byte:number,bit:number,button:number][]=[[2,2,0],[2,3,1],[2,0,2],[2,1,3],[4,6,4],[2,6,5],[4,7,6],[2,7,7],[3,0,8],[3,1,9],[3,3,10],[3,2,11],[3,4,12],[3,5,13]]
// Four bits of the cross: down, up, right, left.
const crossed=(b:number)=>{const x=(b>>2&1)-(b>>3&1),y=(b&1)-(b>>1&1);return x||y?hat((Math.round(Math.atan2(x,-y)/Math.PI*4)+8)%8):2}
export function hear(o:Heard,id:number,d:DataView,shape:readonly Collection[]=[]){
   const n=d.byteLength
   if(id===0x3f&&n>=11){
      const bits=d.getUint16(0,true)
      for(let i=0;i<16;i++)press(o,i,!!(bits>>i&1))
      o.axes[9]=hat(d.getUint8(2)&15);
      [0,1,3,4].forEach((axis,i)=>o.axes[axis]=(d.getUint16(3+i*2,true)-0x8000)/0x8000)
      return true
   }
   if((id===0x30||id===0x31||id===0x21)&&n>=11){
      for(const [byte,bit,button] of long)press(o,button,!!(d.getUint8(byte)>>bit&1))
      o.axes[9]=crossed(d.getUint8(4));
      [[5,0,1],[8,3,4]].forEach(([at,x,y])=>{
         const a=d.getUint8(at),b=d.getUint8(at+1),c=d.getUint8(at+2)
         o.axes[x]=((a|(b&15)<<8)-2048)/2048;o.axes[y]=(2048-(b>>4|c<<4))/2048
      })
      return true
   }
   // Anything else says itself what it is made of.
   let found=false
   const read=(at:number,size:number)=>{let v=0;for(let i=0;i<size&&at+i<n*8;i++)v|=(d.getUint8(at+i>>3)>>(at+i&7)&1)<<i;return v>>>0}
   const go=(list:readonly Collection[])=>{for(const c of list){
      const r=c.inputReports?.find(r=>r.reportId===id)
      if(r&&!found){
         let at=0
         for(const item of r.items)for(let i=0;i<item.reportCount;i++,at+=item.reportSize){
            const usage=item.isRange?(item.usageMinimum??0)+i:item.usages?.[Math.min(i,item.usages.length-1)]??0,page=usage>>>16,what=usage&0xffff
            if(i&&item.isRange&&usage>(item.usageMaximum??0))continue
            if(page===9&&what>0&&what<=16){press(o,what-1,!!read(at,item.reportSize));found=true}
            if(page!==1||what<0x30||what>0x39)continue
            const {logicalMinimum:lo,logicalMaximum:hi,reportSize:size}=item,top=hi>lo?hi:2**size-1
            let v=read(at,size)
            if(lo<0&&v>=2**(size-1))v-=2**size
            o.axes[what-0x30]=what===0x39?hat(v-lo):Math.max(-1,Math.min(1,(v-lo)/(top-lo)*2-1));found=true
         }
      }
      go(c.children??[])
   }}
   go(shape)
   return found
}

const open=new Map<Device,Heard>()
let last=''
let settled=false,waking=0,started:Promise<void>|undefined
const isPad=(d:Device)=>d.collections.some(c=>c.usagePage===1&&(c.usage===5||c.usage===4))
async function take(d:Device){
   if(!isPad(d)||open.has(d))return open.has(d)
   try{if(!d.opened)await d.open()}catch{return false}
   const heard=silent(d,20+open.size)
   open.set(d,heard)
   d.addEventListener('inputreport',e=>{
      const {reportId,data}=e as Report
      last=reportId.toString(16)+'/'+data.byteLength
      if(hear(heard,reportId,data,d.collections))heard.timestamp=performance.now()
   })
   return true
}
// Fresh from its sleep a pad may not let anybody in at once.
async function wake(d:Device){
   waking++
   for(let i=0;i<9&&!await take(d);i++)await new Promise(r=>setTimeout(r,260))
   waking--
}
export const ears={
   // Is there a way to listen at all, and has everybody been asked who may?
   get possible(){return !!hid()},
   get settled(){return settled&&!waking||!hid()},
   get size(){return open.size},
   // The last report, by its number and length. It says a lot about a strange pad.
   get last(){return last},
   // Only those that have said something. Until then the browser has the word.
   pads:()=>[...open.values()].filter(o=>o.timestamp>0),
   // Those that were allowed before.
   start:()=>started??=(async()=>{
      const h=hid()
      if(h)try{
         h.addEventListener('connect',e=>void wake((e as Event&{device:Device}).device))
         h.addEventListener('disconnect',e=>open.delete((e as Event&{device:Device}).device))
         for(const d of await h.getDevices())await take(d)
      }catch{ /* not on this page */ }
      settled=true
   })(),
   // The little window of the browser. It only opens for a click or a button.
   async ask():Promise<'open'|'none'|'shut'>{
      const h=hid()
      if(!h)return 'shut'
      let list:Device[]
      try{list=await h.requestDevice({filters:[{usagePage:1,usage:5},{usagePage:1,usage:4}]})}catch{return 'shut'}
      if(!list.length)return 'none'
      const all=await Promise.all(list.map(take))
      return all.some(Boolean)?'open':'shut'
   }
}
