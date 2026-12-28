// node tools/lattice.mjs <island> [picture] : works out the light that comes round the corner, see src/render/lattice.ts,
// and writes it to <island>/light.bin. Run it after changing the lie of the land, what stands on it, or its colours.
// With a picture it also draws what it has found, level by level: what is thrown back above, how open the sky is below.
import {createServer} from 'vite'
import {chrome} from './chrome.mjs'
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root)
const [name='berry',picture]=process.argv.slice(2),port=5400+Math.floor(Math.random()*180)
// Where people walk, in metres of the scene (z is south), the side of a voxel, and how far apart the points are.
const plans={
   berry:{box:[-62,-2,-190,200,52,220],size:1,cell:2.5},
   // `fire`: something burns here, and that light goes round the corner as well.
   volcano:{box:[-84,-2,-164,144,52,274],size:1,cell:2,fire:true},
   grape:{box:[-98,-3,-96,196,44,192],size:1,cell:2,fire:true},
   // `ready`: what else there is to do on the page before one looks. The rooms of the factory are hidden from each other, and the
   // lamps of the hall and of the tower are kept in two volumes. The sun comes in where the glass is.
   banana:{box:[-10,-12,-90,172,120,172],size:1,cell:2.5,fire:true,hour:13,skip:'^(Panes|Windows|Glass|Tower panes|Clock face|Clock from behind|Smoke|Steam|Embers)',
      ready:({g})=>{
         g.scene.traverse(o=>{if(/^(The sorting tower|Over the roofs|The Shipping Hall at work|The Underworks|The machine|Works)$/.test(o.name)){o.visible=true;for(const c of o.children)c.visible=true}})
         // The lamps of the hall and those of the tower, in one volume for once.
         const {hall:a,tower:b}=g.houses,c=2.5,W=a.map.image.width,H=46,D=70,all=new Uint8Array(4*W*H*D)
         for(let k=0;k<D;k++)for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(const q of [a,b]){
            const {width:w,height:h,depth:d,data}=q.map.image,x=Math.floor(a.min.x/c+i+.5-q.min.x/c),y=Math.floor(a.min.y/c+j+.5-q.min.y/c),z=Math.floor(a.min.z/c+k+.5-q.min.z/c)
            if(x>=0&&y>=0&&z>=0&&x<w&&y<h&&z<d)for(let v=0;v<4;v++)all[4*(i+W*(j+H*k))+v]=data[4*(x+w*(y+h*z))+v]
         }
         const map=a.map.clone();map.image={data:all,width:W,height:H,depth:D};map.needsUpdate=true
         g.bank.hallVolume.value=map;g.bank.hallMin.value=a.min;g.bank.hallSpan.value=a.span.clone().set(W*c,H*c,D*c)
         g.bank.lamped.value=1;g.u.day.value=1;g.u.gold.value=0
      }},
   // Only the Root Hollows, with the wells in the turf counted among the fires, for no sun comes down there by itself.
   cherry:{box:[-26,22,-26,52,23,62],size:.5,cell:1,fire:true,stand:[0,27.6,9],skip:'Under the sky',lit:{sunlight:1},hour:11}
   // More a plan may say, for a room that is hidden from anywhere else: `stand`, a spot to look from; `skip`, the names of
   // what does not belong to it; `lit`, what the lights are set to while the fire is looked at; `hour`, when that is; `sealed`,
   // a cave under rock so thin that its fire would shine through, see `solve`.
}
// What comes and goes, flies about, is grass or belongs to the sky. By the beginning of a name, of a thing or of what it
// hangs on: looked for anywhere, `Pip` took the pipes along, `Meadow` the roof of a hollow and `sky` every skylight.
const moves='(^|< )(Model studio|Pip · |Sward|Sunlit meadow <|Meadows <|gems|Tools <|The treasure|Treasure light|Echoes|A ring of notes|Hearth spark|Lifting sparks|Spray and|Petal spray|Fireflies|Mist over|Inner mist|Cloud deck|Cloud inversions|Clouds <|The sky|Painted sky|Distant|Firmament)'
const plan=plans[name];if(!plan)throw Error('No plan for '+name)
const server=await createServer({configFile:root+'/vite.game.ts',root,logLevel:'error',server:{host:'127.0.0.1',port,strictPort:true,hmr:false,watch:null}});await server.listen()
const b=await chrome(),t0=Date.now()
try{
   const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error'||m.text().startsWith('##'))console.log(m.text().slice(0,400))})
   await p.goto(`http://127.0.0.1:${port}/${name}/?qa&native&unlit`);await p.waitForFunction(()=>window.island&&!document.getElementById('voyage'),null,{timeout:120000})
   const r=await p.evaluate(async({box:[x,y,z,w,h,d],size,cell,look,fire,stand,skip,lit,hour,sealed,moves,ready})=>{
      const {survey,solve}=await import('/tools/lattice.ts'),{pack}=await import('/src/render/lattice.ts'),I=window.island,{g}=I,S=window.stage
      S.send('begin');for(let i=0;i<12&&S.hud.screen==='talk';i++)S.send('skip');if(stand){I.locate(new I.run.hero.p.constructor(...stand),0);for(let i=0;i<90;i++)I.move({east:0,north:0},1/60,false)}I.draw()
      // The way to the sun, from morning to evening.
      const suns=[];for(const hour of [8,10.5,13,15.5,17.6]){g.state.hour=hour;for(let i=0;i<3;i++)g.draw(I.clock+i/60);const k=g.u.keyLight.value;suns.push([k.x,k.y,k.z])}
      if(hour!==undefined){g.state.hour=hour;for(let i=0;i<3;i++)g.draw(I.clock+i/60)}
      if(ready)(0,eval)('('+ready+')')(I)
      // Every lantern stands on the ground. If the survey has none below them, it holds the island the wrong way round.
      const standing=({ink,n:[nx,ny,nz]})=>{
         let all=0,well=0
         for(const o of I.run.book.places){
            if(o.kind!=='lantern')continue
            const i=Math.floor((o.at.x-x)/size),k=Math.floor((o.at.z-z)/size),j=Math.floor((o.at.y-y)/size);if(i<1||k<1||j<2||i>=nx-1||k>=nz-1||j>=ny-1)continue
            all++;let found=false;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(let q=-2;q<2;q++)if(ink[2][4*(i+a+nx*(j+q+ny*(k+c)))+3])found=true;if(found)well++
         }
         return [well,all]
      }
      const t1=performance.now(),s=await survey(I,{x,y,z,w,h,d},size,new RegExp(moves),lit,skip&&new RegExp(skip)),t2=performance.now(),stood=standing(s),a=solve(s,cell,suns,!!fire,undefined,undefined,sealed),t3=performance.now()
      const file=pack(a);let text='';for(let i=0;i<file.length;i+=32768)text+=String.fromCharCode(...file.subarray(i,i+32768))
      let pic='';if(look){
         const c=document.createElement('canvas'),cols=8,q=2,rows=a.data.length/a.w/a.h/a.d/4;c.width=cols*a.w*q;c.height=Math.ceil(a.h/cols)*(rows+1)*a.d*q;const t=c.getContext('2d'),im=t.createImageData(c.width,c.height)
         for(let j=0;j<a.h;j++)for(let k=0;k<a.d*q;k++)for(let i=0;i<a.w*q;i++)for(let f=0;f<=rows;f++){const o=4*((i/q|0)+a.w*(j+(f>1?a.h:0)+a.h*rows*(k/q|0))),e=4*((j%cols*a.w*q+i)+c.width*(((rows+1)*(j/cols|0)+f)*a.d*q+k));for(let v=0;v<3;v++)im.data[e+v]=f===1?a.data[o+3]:Math.min(255,a.data[o+v]*2);im.data[e+3]=255}
         t.putImageData(im,0,0);pic=c.toDataURL('image/jpeg',.9).split(',')[1]
      }
      return {file:btoa(text),told:a.told,stood,pic,took:[t2-t1,t3-t2].map(v=>(v/1000).toFixed(0)+' s').join(' to look, ')+' to think',suns:suns.map(s=>s.map(v=>v.toFixed(2)).join(' ')).join(' | ')}
   },{...plan,ready:plan.ready?.toString(),look:!!picture,moves})
   if(r.stood[1]>1&&r.stood[0]<.7*r.stood[1])throw Error(`Only ${r.stood[0]} of ${r.stood[1]} lanterns have ground below them: the survey is turned, or these rooms were not to be seen`)
   writeFileSync(`${name}/light.bin`,gzipSync(Buffer.from(r.file,'base64'),{level:9}));if(picture)writeFileSync(picture,Buffer.from(r.pic,'base64'))
   console.log(`${name}: ${r.told}; ground below ${r.stood.join(' of ')} lanterns; ${r.took}; suns ${r.suns}; ${((Date.now()-t0)/1000).toFixed(0)} s`)
}finally{await b.close();await server.close()}
