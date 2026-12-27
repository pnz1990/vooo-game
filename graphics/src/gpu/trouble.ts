// What the card did not want, in words, where one can read them. A phone has no console: if something is missing there, a
// photograph of the screen has to say why. In a game that is well nothing of this is ever seen.
const said=new Map<string,Set<string>>()
export const troubles:ReadonlyMap<string,ReadonlySet<string>>=said
/** Safari tells the whole program first and what is wrong with it at the end. */
export function point(why:string){
   const at=/(?:program_source:[\d:]+ )?error: /.exec(why)??/ - error /.exec(why)
   return (at?why.slice(at.index):why).replace(/\s+/g,' ').trim().slice(0,150)
}
/** `why`, and whose paint it was. Many things that fail for one reason are one line. */
export function trouble(why:string,who=''){
   console.error(who?`${who}: ${why}`:why)
   const line=point(why),names=said.get(line)
   if(names){if(names.has(who)||names.size>=4)return;names.add(who)}
   else if(said.size>=4)return
   else said.set(line,new Set([who]))
   if(typeof document==='undefined'||!document.body)return
   let note=document.getElementById('trouble')
   if(!note){
      note=document.createElement('div');note.id='trouble'
      note.style.cssText='position:fixed;left:max(8px,env(safe-area-inset-left));right:34%;top:max(8px,env(safe-area-inset-top));z-index:99;pointer-events:none;padding:5px 8px;border-radius:8px;background:rgba(12,22,30,.72);color:#f5ecd2;font:9px/1.3 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere'
      document.body.append(note)
   }
   // Which system it is says which rules it goes by.
   const {userAgent}=navigator,system=/(?:Version|CriOS|Chrome|Firefox)\/[\d.]+/.exec(userAgent)?.[0]??''
   note.textContent='Not painted on this device:\n'+[...said].map(([l,n])=>`${[...n].filter(Boolean).join(', ')||'·'} — ${l}`).join('\n')+`\n${system} · ${location.pathname.split('/').filter(Boolean).pop()??''}`
}
