import {beforeEach,describe,expect,it,vi} from 'vitest'
import {Pad,Steps,faceOf,layoutOf,makeOf,nameOf,paging,playing,spots,stick,teach,type Layout,type Make} from '../shell/pad'
import {towards} from '../shell/focus'
import {spoken} from '../shell/ui/words'

// What the browsers call a Pro Controller, and the numbers they give its buttons.
const chrome={id:'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)',mapping:'standard',order:['B','A','Y','X','L','R','ZL','ZR','−','+']}
const safari={id:'Pro Controller Extended Gamepad',mapping:'standard',order:['A','B','X','Y','L','R','ZL','ZR','−','+']}
const xbox={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',mapping:'standard'}
let held:number[]=[],axes=[0,0,0,0],id=chrome.id
const press=(...b:number[])=>{held=b}
beforeEach(()=>{
   held=[];axes=[0,0,0,0];id=chrome.id
   vi.stubGlobal('navigator',{userAgent:'',getGamepads:()=>[{id,mapping:'standard',connected:true,timestamp:1,axes,buttons:Array.from({length:18},(_,i)=>({pressed:held.includes(i),value:+held.includes(i)}))}]})
})
describe('A Pro Controller',()=>{
   it('has every letter where the thumb finds it, in Chrome and in Safari',()=>{
      for(const how of [chrome,safari]){
         expect(makeOf(how.id)).toBe('nintendo');id=how.id
         const layout=layoutOf(how)
         how.order.forEach((letter,number)=>{
            const spot=spots[layout.indexOf(number)]
            expect(faceOf('nintendo',spot),how.id+' '+number).toBe(letter)
         })
         // A is on the right, whatever its number.
         const pad=new Pad();press(how.order.indexOf('A'));pad.read();expect([...pad.fresh]).toEqual(['east'])
      }
      expect(makeOf(xbox.id)).toBe('xbox');expect(makeOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('sony')
   })
   it('says yes with A and no with B, jumps with B and never pauses by accident',()=>{
      expect([nameOf('nintendo','ok'),nameOf('nintendo','back'),nameOf('nintendo','jump'),nameOf('nintendo','act')]).toEqual(['A','B','B','A'])
      expect(playing('nintendo','east',true)).toBe('act')
      const pausing=(m:Make)=>spots.filter(s=>['pause','esc','map'].includes(playing(m,s,true)))
      for(const m of ['nintendo','xbox','sony'] as const)expect(pausing(m)).toEqual(['minus','plus'])
      // Whoever hammers on the buttons while somebody talks reads on, and skips nothing.
      for(const s of ['south','east','west','north'] as const)expect(paging('nintendo',s,'talk')).toBe('next')
      expect(paging('nintendo','plus','talk')).toBe('skip')
      // The microphone for a melodica of one's own, and the view back behind him.
      expect(paging('nintendo','l','music')).toBe('microphone');expect(nameOf('nintendo','mic')).toBe('L')
      expect([playing('nintendo','l',false),playing('nintendo','rs',false),playing('nintendo','zl',false)]).toEqual(['centre','centre','guard'])
   })
   it('reaches everything there is to do',()=>{
      for(const make of ['nintendo','xbox','sony'] as const)for(const armed of [false,true]){
         const all=new Set(spots.map(s=>playing(make,s,armed)))
         for(const deed of <const>['jump','act','music','guard','dash','tool','map','pause','call','centre','up','down','left','right'])expect(all.has(deed),make+' '+deed).toBe(true)
      }
   })
   it('is called by its own names when Pip talks about it',()=>{
      expect(spoken('Tap [shield] to bonk. [shoot]! Hold [jump].','pad','nintendo')).toBe('Tap ZL to bonk. Press Y! Hold B.')
      expect(spoken('[shoot]! Hold [jump].','pad','xbox')).toBe('Press RT! Hold A.')
   })
   it('does not carry a button over to the next page',()=>{
      const pad=new Pad();press(0);pad.read();expect(pad.holds('south')).toBe(true)
      pad.turn();pad.read();expect(pad.holds('south')).toBe(false);expect(pad.fresh).toEqual([])
      press();pad.read();press(0);pad.read();expect(pad.fresh).toEqual(['south'])
   })
   it('walks at full speed although no stick reaches the edge, and stands still when let go',()=>{
      expect(Math.hypot(...stick(.62,.62))).toBeCloseTo(1,1);expect(Math.hypot(...stick(0,-.88))).toBe(1)
      expect(Math.hypot(...stick(.1,-.1))).toBe(0);expect(Math.hypot(...stick(1,1))).toBeCloseTo(1,5)
   })
   it('goes on through a page while the stick is held',()=>{
      const pad=new Pad(),steps=new Steps(),out:string[]=[]
      axes=[.9,0,0,0]
      for(let i=0;i<60;i++){pad.read();const w=steps.next(pad,1/60);if(w)out.push(w)}
      expect(out.length).toBeGreaterThan(4);expect(new Set(out)).toEqual(new Set(['right']))
   })
   it('can be taught where a browser mixes the buttons up',()=>{
      const keys:Layout=spots.map((_,i)=>i);keys[spots.indexOf('east')]=5;keys[spots.indexOf('up')]=[3,-1]
      teach(id,{keys,axes:[[0,1],[1,1],[2,1],[3,1]]})
      const pad=new Pad();press(5);pad.read();expect(pad.fresh).toContain('east')
      press();axes=[0,0,0,-1];pad.read();expect(pad.fresh).toEqual(['up'])
      teach(id);press(1);axes=[0,0,0,0];pad.read();expect(pad.fresh).toEqual(['east'])
   })
})
describe('The buttons of a page',()=>{
   const at=(left:number,top:number,width=100,height=40)=>({left,top,width,height})
   it('are chosen the way the thumb points',()=>{
      const shelf=[at(0,0),at(120,0),at(0,60),at(120,60),at(60,130)]
      expect(towards(shelf,0,'right')).toBe(1);expect(towards(shelf,0,'down')).toBe(2);expect(towards(shelf,3,'up')).toBe(1);expect(towards(shelf,3,'left')).toBe(2)
      expect(towards(shelf,2,'down')).toBe(4);expect(towards(shelf,4,'down')).toBe(0)
      // A tall button, its neighbour further off, and a row below that is nearer.
      const page=[at(0,0,220,56),at(250,14,140,24),at(60,72,190,20),at(280,72,60,20)]
      expect(towards(page,0,'right')).toBe(1);expect(towards(page,1,'left')).toBe(0);expect(towards(page,0,'down')).toBe(2);expect(towards(page,2,'right')).toBe(3)
   })
})
