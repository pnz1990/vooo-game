import {withViewer,out,save} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
await withViewer(async page=>{
 const values={}
 const shots=process.argv.slice(2)
 if(!shots.length)shots.push('lake')
 for(const arg of shots){
   const [name,extra]=arg.split('@')
   const options={name,time:Number(process.env.TIME||0),settings:JSON.parse(process.env.SET||'{}')}
   if(extra)Object.assign(options,JSON.parse(extra))
   const key=(process.env.LABEL||'')+(options.label||name)
   values[key]=await save(page,out+'/'+key+'.png',options)
   console.log(key,values[key])
 }
 await writeFile(out+'/last.json',JSON.stringify(values,null,2))
})
