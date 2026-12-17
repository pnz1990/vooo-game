import {writeFile} from 'node:fs/promises';
export async function profile(page,out,gpu){
  const jobs=[[1920,1080,1],[960,540,0]];
  for(const [width,height,tier] of jobs){
    await page.setViewportSize({width,height});
    const data=await page.evaluate(async({tier,count})=>{
      const {game:g,follow,wilds,architecture,ocean,scene,renderer,quality,render,metrics,shot}=window.qa;
      const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const one=new Uint8Array(4);
      const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one);
      const allocation=()=>{
        const seen=new Set();let bytes=0;
        scene.traverse(o=>{
          if(!o.geometry||seen.has(o.geometry))return;
          seen.add(o.geometry);
          for(const a of Object.values(o.geometry.attributes))bytes+=a.array.byteLength;
          bytes+=o.geometry.index?.array.byteLength||0
        });
        return {unique:seen.size,bytes}
      };
      const ratio=(arr,p)=>arr.slice().sort((a,b)=>a-b)[Math.floor(p*(arr.length-1))];
      const stats=arr=>arr.length?{median:ratio(arr,.5),p95:ratio(arr,.95),p99:ratio(arr,.99),worst:Math.max(...arr)}:null;
      const begin=performance.now();shot('berry');quality(tier);render(1/60);fence();
      const first=performance.now()-begin;
      const cost={};
      const countSection=(name,objects)=>{
        let tris=0;
        for(const obj of objects)obj.traverseVisible(o=>{
          if(o.isMesh)tris+=((o.geometry.index?.count??o.geometry.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1)
        });
        cost[name]=tris;
      };
      countSection('terrain',wilds.chunks);countSection('groves',wilds.islands);countSection('lawns',wilds.fields.values());
      countSection('buildings',architecture.roots);countSection('ocean',[ocean.water]);countSection('total',[scene]);
      const wall=[],cpu=[],queries=[];
      for(let i=0;i<count;i++){
        await new Promise(requestAnimationFrame);
        const start=performance.now();
        for(let k=0;k<6;k++)g.tick({forward:1,right:Math.sin(i*.05)*.33,sprint:true},0,1/60);
        follow.yaw=.25*Math.sin(i*.21);follow.update(.1);
        if(ext){const query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);queries.push(query)}
        render(.1);
        if(ext)gl.endQuery(ext.TIME_ELAPSED_EXT);
        cpu.push(performance.now()-start);
        fence();wall.push(performance.now()-start)
      }
      await new Promise(requestAnimationFrame);
      const gpuTimes=[];
      for(const q of queries){
        if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(ext.GPU_DISJOINT_EXT))
          gpuTimes.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
        gl.deleteQuery(q)
      }
      return {width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,tier,first,frames:count,wall:stats(wall),submit:stats(cpu),gpuTime:stats(gpuTimes),...metrics(),cost,allocation:allocation(),heap:performance.memory?.usedJSHeapSize}
    },{tier,count:Number(process.env.FRAMES||24)});
    console.log(JSON.stringify(data));await writeFile(out+'/bench-'+width+'.json',JSON.stringify({gpu,...data},null,2))
  }
}
