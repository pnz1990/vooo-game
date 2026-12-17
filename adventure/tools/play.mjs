import assert from 'node:assert/strict';
export async function play(page,out){
  const qa=async fn=>page.evaluate(fn);
  const mode=()=>qa(()=>window.qa.game.mode);
  const snap=async name=>{
    await qa(()=>window.qa.render(.016));await page.screenshot({path:out+'/'+name+'.png'})
  };
  await qa(()=>window.qa.shot('title'));
  await page.keyboard.press('Enter');assert.equal(await mode(),'play');
  await page.keyboard.down('KeyW');
  await qa(()=>{const {game,controls}=window.qa;for(let i=0;i<18;i++)game.tick(controls.poll(.016),0,1/60)});
  await page.keyboard.up('KeyW');
  assert.ok(await qa(()=>window.qa.game.player.pos.z<45));
  for(const key of ['0-bramble-0','0-chest-1','0-chest-0','0-tablet-0']){
    await page.keyboard.press('KeyG');await page.keyboard.down('KeyW');
    const state=await qa(()=>{
      const {game,follow,controls}=window.qa;const target=game.goal();
      for(let j=0;j<710&&game.prompt!==target;j++){
        follow.turnTo(target);game.tick(controls.poll(.016),follow.yaw,1/60)
      }
      follow.update(.1,true);
      return {target:target.key,prompt:game.prompt?.key,pos:game.player.pos.toArray(),hp:game.health,mode:game.mode}
    });
    await page.keyboard.up('KeyW');console.log(state);
    await snap(key);
    assert.equal(state.prompt,key);
    await page.keyboard.press('KeyE');
    if(await mode()==='dialog'){
      await snap('talk-'+key);await page.keyboard.press('Escape')
    }
  }
  assert.equal(await mode(),'music');
  await snap('lesson');
  assert.equal(await page.locator('.key').count(),32);
  await page.getByText('Use microphone',{exact:true}).click();
  await page.waitForFunction(()=>['denied','unsupported'].includes(window.qa.view.instrument.mic.state));
  await page.keyboard.press('KeyA');
  assert.equal(await qa(()=>window.qa.view.instrument.lesson.pos),0);
  for(const code of ['KeyD','KeyG','KeyK','KeyD','KeyG','KeyK','KeyL','KeyJ','KeyK'])await page.keyboard.press(code);
  await page.waitForFunction(()=>window.qa.game.mode==='dialog',{},{timeout:5000});
  await page.keyboard.press('Escape');
  assert.ok(await qa(()=>window.qa.game.save.songs.includes(0)));
  await page.keyboard.press('KeyM');await snap('travel');
  await page.keyboard.press('Escape');
  await page.keyboard.press('KeyJ');await snap('journal');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');await snap('pause');
  console.log(await qa(()=>window.qa.engine.debugInfo()));
  await page.reload();await page.waitForFunction(()=>window.qa);
  await qa(()=>window.qa.shot('title'));
  await page.keyboard.press('Enter');
  assert.ok(await qa(()=>window.qa.game.save.songs.includes(0)));
  console.log('Browser journey and reload passed')
}
