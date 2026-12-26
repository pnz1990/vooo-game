// node tools/sheet.mjs out.jpg 4 520 a.jpg b.jpg … : pictures on one sheet, so many in a row, each so wide.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export const sheet=async(out,cols,width,files)=>{
   const b=await chromium.launch({channel:'chromium'})
   try{
      const p=await b.newPage(),data=await p.evaluate(async({list,cols,width})=>{
         const all=await Promise.all(list.map(s=>new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=no;i.src=s}))),h=Math.round(width*all[0].height/all[0].width)
         const c=document.createElement('canvas');c.width=width*Math.min(cols,all.length);c.height=h*Math.ceil(all.length/cols)
         const x=c.getContext('2d');x.imageSmoothingQuality='high';all.forEach((m,i)=>x.drawImage(m,i%cols*width,Math.floor(i/cols)*h,width,h));return c.toDataURL('image/jpeg',.9)
      },{list:files.map(f=>`data:image/${f.endsWith('.png')?'png':'jpeg'};base64,`+readFileSync(f).toString('base64')),cols,width})
      writeFileSync(out,Buffer.from(data.split(',')[1],'base64'))
   }finally{await b.close()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const [out,cols,width,...files]=process.argv.slice(2);await sheet(out,+cols,+width,files)}
