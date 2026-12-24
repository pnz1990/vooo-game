// Everything the game is made of is kept in the browser, so that it can be
// played on a train. A bonus: if it does not work, nobody notices.
export function keepHere(){
   if(import.meta.env?.DEV||!('serviceWorker' in navigator))return
   const go=()=>navigator.serviceWorker.register('../sw.js',{scope:'../'}).catch(()=>{})
   if(document.readyState==='complete')void go()
   else addEventListener('load',()=>void go())
}
