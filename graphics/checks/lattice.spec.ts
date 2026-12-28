// reads: berry/light.bin volcano/light.bin cherry/light.bin banana/light.bin grape/light.bin
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {describe,expect,it} from 'vitest'
import {pack,unpack} from '../src/render/lattice'

// The light that comes round the corner lies beside every island as a file, see src/render/lattice.ts. A file that was cut
// short, or one that was worked out from an island that had not been built yet, would put a whole level in the dark.
const isles=['berry','volcano','cherry','banana','grape'].filter(o=>readFileSync(new URL(`../${o}/main.ts`,import.meta.url),'utf8').includes('light.bin'))
describe('the light that comes round the corner',()=>{
   it('is there on the first island',()=>expect(isles).toContain('berry'))
   for(const isle of isles)it(`${isle} has a whole one, with light and shade in it`,()=>{
      const at=new URL(`../${isle}/light.bin`,import.meta.url);expect(existsSync(at)).toBe(true)
      const sent=readFileSync(at),raw=gunzipSync(sent),file=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer,l=unpack(file),n=l.w*l.h*l.d
      let open=0,shut=0,light=0;const layers=l.data.length/4/n
      for(let k=0;k<l.d;k++)for(let i=0;i<l.w*l.h;i++){const o=4*(i+k*l.w*l.h*layers),s=l.data[o+3];if(s>200)open++;if(s<110)shut++;if(l.data[o]+l.data[o+1]+l.data[o+2]>45)light++}
      expect(open/n).toBeGreaterThan(.05);expect(shut/n).toBeGreaterThan(.01);expect(light/n).toBeGreaterThan(.1)
      expect(Buffer.from(pack(l)).equals(raw)).toBe(true)
      // It is fetched while the island is being built, and that takes a few seconds.
      expect(sent.length).toBeLessThan(1_600_000)
   })
   it('says so when a file was cut short',()=>expect(()=>unpack(new Float32Array([0,0,0,2,2,2,1,0]).buffer)).toThrow(/2 x 2 x 2/))
})
