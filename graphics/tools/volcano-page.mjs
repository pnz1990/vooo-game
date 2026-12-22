// Goes through the page as a player would: title, opening lines, play, map,
// pause, melodica. OUT=dir node tools/volcano-page.mjs
process.env.ISLAND='1';process.env.CHAPTER='volcano';process.env.PARAMS='&ui'
const {withViewer,out}=await import('./browser.mjs')
await withViewer(async page=>{
   const shot=name=>page.screenshot({path:`${out}/${name}.png`})
   const screen=()=>page.evaluate(()=>window.stage.hud.screen)
   const send=op=>page.evaluate(op=>window.stage.send(op),op)
   const want=async s=>{const at=await screen();if(at!==s)throw Error(`expected ${s}, on ${at}`)}
   await shot('ui-title')
   await page.click('[data-op=begin]');await want('talk');await shot('ui-talk')
   await send('skip');await want('play')
   await page.evaluate(()=>{for(let i=0;i<40;i++)window.stage.update(1/20,false);window.stage.update(1/60)})
   await shot('ui-play')
   await send('map');await want('map');await shot('ui-map');await send('map')
   await send('pause');await want('pause');await shot('ui-pause');await send('back')
   await send('music');await want('music');await shot('ui-music');await send('esc')
   await want('play')
})
