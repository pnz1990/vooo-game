import {beforeEach,describe,expect,it,vi} from 'vitest'
import {Pad,Steps,faceOf,kinOf,layoutOf,makeOf,nameOf,playing,spots,type Spot} from '../shell/pad'
import {hear,silent,ears} from '../shell/ears'

// A licensed pad for the Switch, over Bluetooth, in Chrome on Windows: no name,
// no maker, no standard mapping, and four of its axes are never filled in.
const mute={id:'Unknown Gamepad (Vendor: 0000 Product: 0000)',mapping:'',index:0,connected:true,timestamp:1}
const letters=['B','A','Y','X','L','R','ZL','ZR','−','+']
let held:number[]=[],hat=0,more:object[]=[],list:object[]=[]
const buttons=(on:number[],n=16)=>Array.from({length:n},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))
const powerA=()=>({...mute,axes:[0,0,0,0,.00002,0,0,0,0,hat],buttons:buttons(held)})
const nav=(hid?:object)=>vi.stubGlobal('navigator',{userAgent:'',getGamepads:()=>[...list.length?list:[powerA()],...more],...hid?{hid}:{}})
beforeEach(()=>{held=[];hat=0;more=[];list=[];nav({})})
const at=(way:number)=>way/3.5-1
describe('A licensed Switch pad in Chrome on Windows',()=>{
   it('has its own letters where they are, and jumps with the B',()=>{
      expect(makeOf(mute.id)).toBe('nintendo');expect(kinOf(powerA())).toBe('air')
      const layout=layoutOf(powerA())
      letters.forEach((letter,number)=>expect(faceOf('nintendo',spots[layout.indexOf(number)])).toBe(letter))
      const pad=new Pad();held=[0];pad.read();expect(pad.make).toBe('nintendo');expect(playing(pad.make,pad.fresh[0],false)).toBe('jump');expect(nameOf(pad.make,'jump')).toBe('B')
      held=[9];pad.read();expect(playing(pad.make,pad.fresh[0],false)).toBe('pause')
   })
   it('walks and turns the pages with the cross, all eight ways, and stands still in between',()=>{
      const pad=new Pad(),ways:Spot[][]=[['up'],['up','right'],['right'],['right','down'],['down'],['down','left'],['left'],['left','up']]
      ways.forEach((want,way)=>{hat=at(way);pad.read();expect(new Set(pad.down)).toEqual(new Set(want))})
      for(const rest of [0,at(8),at(15)]){hat=rest;pad.read();expect(pad.down.size).toBe(0)}
      const steps=new Steps();hat=at(4);pad.read();expect(steps.next(pad,1/60)).toBe('down')
   })
   it('is found out as soon as it presses a button, and only then',()=>{
      const pad=new Pad();pad.read();expect(pad.deaf).toBe(false)
      held=[1];pad.read();expect(pad.deaf).toBe(true)
      nav();expect(pad.deaf).toBe(false);nav({})
      // The same pad where the stick does arrive. At rest it is a hair off.
      list=[{...powerA(),axes:[.00002,.00002,0,.00002,.00002,0,0,0,0,at(8)]}];const well=new Pad();well.read();expect(well.deaf).toBe(false)
      list=[{...powerA(),axes:[.66,0,0,.00002,.00002,0,0,0,0,at(8)]}];well.read();expect(well.left[0]).toBe(1)
      // Or it is stuck at some odd value and never moves.
      const stuck=new Pad();for(let i=0;i<16;i++){list=[{...powerA(),axes:[.01,.01,0,0,0,0,0,0,0,0],buttons:buttons(i%2?[]:[0])}];stuck.read();expect(stuck.deaf).toBe(false)}
      for(let i=0;i<16;i++){list=[{...powerA(),axes:[.01,.01,0,0,0,0,0,0,0,0],buttons:buttons(i%2?[]:[0])}];stuck.read()}
      expect(stuck.deaf).toBe(true);list=[{...powerA(),axes:[.7,.01,0,0,0,0,0,0,0,0]}];stuck.read();expect(stuck.deaf).toBe(false)
   })
   it('knows the ones on a wire, and leaves every other pad alone',()=>{
      for(const id of ['NSW wired controller (Vendor: 20d6 Product: a711)','Faceoff Deluxe+ Audio Wired Controller (Vendor: 0e6f Product: 0187)','20d6-a713-Controller']){
         const o={id,mapping:'',axes:Array(10).fill(.004),buttons:buttons([],14)};expect(makeOf(id)).toBe('nintendo');expect(kinOf(o)).toBe('cable')
         const layout=layoutOf(o);['Y','B','A','X'].forEach((letter,n)=>expect(faceOf('nintendo',spots[layout.indexOf(n)])).toBe(letter))
      }
      for(const id of ['Lic Pro Controller (STANDARD GAMEPAD Vendor: 0000 Product: 0000)','Lic2 Pro Controller (Vendor: 0000 Product: 0000)','Wireless Gamepad (Vendor: 057e Product: 2009)'])expect(makeOf(id)).toBe('nintendo')
      for(const id of ['Xbox 360 Controller (XInput STANDARD GAMEPAD)','Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)','Wireless Gamepad F710 (STANDARD GAMEPAD Vendor: 046d Product: c219)','USB Gamepad (Vendor: 0079 Product: 0011)'])expect(makeOf(id),id).toBe('xbox')
      expect(makeOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('sony')
   })
   it('is not mistaken for a pad that is not there',()=>{
      const ghost={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',mapping:'standard',index:1,connected:true,timestamp:9e9,axes:[0,0,0,0],buttons:buttons([],17)}
      more=[ghost];held=[0];const pad=new Pad();pad.read();expect(pad.make).toBe('nintendo');expect(pad.fresh).toEqual(['south'])
      held=[];for(let i=0;i<90;i++)pad.read();expect(pad.make).toBe('nintendo')
      // The other one is picked up after a while.
      more=[{...ghost,buttons:buttons([0],17)}];pad.read();expect(pad.make).toBe('xbox')
   })
})
describe('What the game hears by itself',()=>{
   const bytes=(...b:number[])=>new DataView(new Uint8Array(b).buffer),o=()=>silent({productName:'',vendorId:0,productId:0})
   it('has the shape the browser should have given',()=>{
      const p=o();expect(p.id).toBe(mute.id);expect(kinOf(p)).toBe('air')
      // B and plus are down, the left stick points east, the right one down.
      expect(hear(p,0x3f,bytes(1,2,8,255,255,0,128,0,128,255,255))).toBe(true)
      expect(p.buttons.flatMap((b,i)=>b.pressed?[i]:[])).toEqual([0,9]);expect(p.axes[0]).toBeCloseTo(1,2);expect(p.axes[1]).toBe(0);expect(p.axes[4]).toBeCloseTo(1,2);expect(p.axes[9]).toBeGreaterThan(1.05)
      hear(p,0x3f,bytes(0,0,6,0,128,0,0,0,128,0,128));expect(p.buttons.some(b=>b.pressed)).toBe(false);expect(p.axes[1]).toBe(-1);expect(p.axes[9]).toBeCloseTo(at(6))
   })
   it('is the same in the long report',()=>{
      const p=o(),stick=(x:number,y:number)=>[x&255,x>>8|(y&15)<<4,y>>4],say=(r:number,m:number,l:number,left:number[],right:number[])=>hear(p,0x30,bytes(0,0x8e,r,m,l,...left,...right,0))
      expect(say(4,2,2|4,stick(3600,2048),stick(2048,500))).toBe(true)
      expect(p.buttons.flatMap((b,i)=>b.pressed?[i]:[])).toEqual([0,9]);expect(p.axes[0]).toBeGreaterThan(.7);expect(p.axes[1]).toBe(0);expect(p.axes[4]).toBeGreaterThan(.7);expect(p.axes[9]).toBeCloseTo(at(1))
      for(const [bits,way] of [[2,0],[4,2],[1,4],[8,6],[1|8,5]]){say(0,0,bits,stick(2048,2048),stick(2048,2048));expect(p.axes[9],bits+'').toBeCloseTo(at(way))}
      say(0,0,0,stick(2048,2048),stick(2048,2048));expect(p.axes[9]).toBe(2)
   })
   it('reads any other pad by what it says about itself',()=>{
      const shape=[{usagePage:1,usage:5,inputReports:[{reportId:0,items:[
         {isRange:true,usageMinimum:0x90001,usageMaximum:0x9000e,reportSize:1,reportCount:14,logicalMinimum:0,logicalMaximum:1},{usages:[],reportSize:1,reportCount:2,logicalMinimum:0,logicalMaximum:1},
         {usages:[0x10039],reportSize:4,reportCount:1,logicalMinimum:0,logicalMaximum:7},{usages:[],reportSize:4,reportCount:1,logicalMinimum:0,logicalMaximum:7},
         {usages:[0x10030,0x10031,0x10032,0x10035],reportSize:8,reportCount:4,logicalMinimum:0,logicalMaximum:255}]}]}]
      const p=o();expect(hear(p,0,bytes(2,2,2,255,0,128,128),shape)).toBe(true)
      expect(p.buttons.flatMap((b,i)=>b.pressed?[i]:[])).toEqual([1,9]);expect([p.axes[0],p.axes[1]]).toEqual([1,-1]);expect(p.axes[5]).toBeCloseTo(0,1);expect(p.axes[9]).toBeCloseTo(at(2))
      expect(hear(o(),7,bytes(1,2,3))).toBe(false)
   })
   it('goes before what the browser makes of it, once it was allowed',async()=>{
      class Device extends EventTarget{opened=false;vendorId=0;productId=0;productName='';collections=[{usagePage:1,usage:5}];async open(){this.opened=true}}
      const device=new Device(),hub=Object.assign(new EventTarget(),{getDevices:async()=>[],requestDevice:async()=>[device]})
      nav(hub);await ears.start()
      const pad=new Pad();held=[0];pad.read();expect(pad.deaf).toBe(true)
      expect(await ears.ask()).toBe('open');pad.read();expect(pad.deaf).toBe(false)
      // It lets us in and says nothing: after a few buttons that is told, too.
      const other=new Pad();for(let i=0;i<4;i++){held=[0];other.read();expect(other.deaf).toBe(i>2);held=[];other.read()}
      const say=(...b:number[])=>device.dispatchEvent(Object.assign(new Event('inputreport'),{reportId:0x3f,data:bytes(...b)}))
      say(1,0,8,0,128,0,0,0,128,0,128);pad.read()
      expect(pad.deaf).toBe(false);expect(pad.raw!.direct).toBe(true);expect(pad.left).toEqual([0,-1]);expect(pad.holds('south')).toBe(true);expect(pad.make).toBe('nintendo')
      // Asleep: the browser has the word again, and nothing stays pressed.
      hub.dispatchEvent(Object.assign(new Event('disconnect'),{device}));held=[];pad.read();expect(pad.raw!.direct).toBeUndefined();expect(pad.left).toEqual([0,0]);expect(pad.down.size).toBe(0)
      let refused=2;device.opened=false;device.open=async()=>{if(refused-->0)throw new Error('not yet');device.opened=true}
      hub.dispatchEvent(Object.assign(new Event('connect'),{device}));expect(ears.settled).toBe(false);await vi.waitFor(()=>expect(ears.settled).toBe(true),3000);say(0,0,8,255,255,0,128,0,128,0,128);pad.read();expect(pad.left).toEqual([1,0])
   })
})
