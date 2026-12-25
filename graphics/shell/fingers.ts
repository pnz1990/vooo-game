// One thumb walks while the other jumps. To a phone that is a pinch, and it
// zooms the page. iPhones do not listen to `user-scalable=no`, so whatever
// would become a zoom has to be stopped here, before the browser takes it.

// These act the moment they are touched and never wait for a click.
const direct='#game,#stick,[data-touch]'

export function holdStill(page:Document=document){
   const stop=(e:Event)=>{if(e.cancelable)e.preventDefault()}
   // Safari's own names for a pinch.
   for(const kind of ['gesturestart','gesturechange','gestureend'])page.addEventListener(kind,stop,{passive:false})
   page.addEventListener('touchstart',e=>{
      // Quick jumps are no double tap either. What is clicked keeps its click,
      // and a page with words can still be pushed up with one finger.
      if((e.target as Element|null)?.closest?.(direct))stop(e)
   },{passive:false})
   page.addEventListener('touchmove',e=>{if(e.touches.length>1)stop(e)},{passive:false})
   page.addEventListener('dblclick',stop)
}
