import type {Island} from '../src/gameplay/journal'

// The page between two pages: Grandmother Bramble's blue melodica, the same
// one that opens the 2D game (index.html in the root), in the same units. It
// waits without colour, and colour fills it from the mouthpiece to the last
// key while the place he is going to grows. The markup and its script are put
// into every page while it is built, because they have to be there before the
// first module is.
export type Port=Island|'world'
// What a place is called, and what is said about it before its song is back
// and after.
export const words:Record<Port,[name:string,quiet:string,sung:string]>={
   berry:['Berry Island','The garden has gone quiet','The garden sings again'],
   volcano:['Strawblaze Volcano','The mountain has lost its beat','The mountain rumbles in time again'],
   cherry:['Cherry Sky','Nobody remembers the steps','The whole sky waltzes again'],
   banana:['Banana Factory','The belts have forgotten what for','The whistle blows in the morning again'],
   grape:['Grape Jungle','Somewhere a drum has stopped','The whole jungle beats in time again'],
   cotton:['Cotton Candy Caverns','Nobody in there can fall asleep','The crystals sing together again'],
   mallow:['Marshmallow Mountains','The snow lies on every sound','The mountains answer again'],
   bay:['Bubble Bottom Bay','The tide has forgotten the way','The sea comes and goes again'],
   deep:['Challenger Deep','So deep that even songs get lost','Somebody down there sings again'],
   castle:['Blackberry Castle','He knows that we are coming','The windows are open again'],
   world:['The Little Sea','The world that forgot its song','The songs are coming back']
}
// 19 white keys from F3 to C6, and 13 black ones.
const left=-34,wide=70,top=-3.5,tall=11,white=wide/19,black=[0,1,2,4,5,7,8,9,11,12,14,15,16]
const box={x:-52,y:-31,w:96,h:46},tube='M-36 2C-50 -6 -46 -24 -30 -22'
interface Inks{ink:string;tube:string;mouth:string;body:string;keys:string;line:string;black:string}
const instrument=(c:Inks)=>
   `<path d="${tube}" fill="none" stroke-linecap="round" stroke="${c.ink}" stroke-width="5"/><path d="${tube}" fill="none" stroke-linecap="round" stroke="${c.tube}" stroke-width="3"/>`+
   `<rect x="-32" y="-26" width="9" height="7" rx="2.5" fill="${c.mouth}" stroke="${c.ink}" stroke-width="1.2"/><rect x="-38" y="-9.5" width="76" height="19" rx="6" fill="${c.body}" stroke="${c.ink}" stroke-width="1.6"/>`+
   `<rect x="${left}" y="${top}" width="${wide}" height="${tall}" rx="1.2" fill="${c.keys}" stroke="${c.ink}" stroke-width=".9"/>`+
   Array.from({length:18},(_,i)=>`<path d="M${(left+white*(i+1)).toFixed(2)} ${top}v${tall}" stroke="${c.line}" stroke-width=".35"/>`).join('')+
   black.map(i=>`<rect x="${(left+white*(i+.7)).toFixed(2)}" y="${top}" width="${(white*.6).toFixed(2)}" height="${tall*.6}" fill="${c.black}"/>`).join('')
const svg=(inside:string)=>`<svg viewBox="${box.x} ${box.y} ${box.w} ${box.h}" aria-hidden="true">${inside}</svg>`
const sketch=svg(instrument({ink:'rgba(74,44,52,.5)',tube:'rgba(255,246,236,.5)',mouth:'rgba(255,246,236,.45)',body:'rgba(255,246,236,.22)',keys:'rgba(255,246,236,.42)',line:'rgba(74,44,52,.35)',black:'rgba(74,44,52,.4)'}))
const coloured=svg('<defs><linearGradient id="melBody" gradientUnits="userSpaceOnUse" x1="0" y1="-9.5" x2="0" y2="9.5"><stop offset="0" stop-color="#8cdcff"/><stop offset=".45" stop-color="#3a96e0"/><stop offset="1" stop-color="#1f5a96"/></linearGradient></defs>'+
   instrument({ink:'#2a1a2e',tube:'#eaf4ff',mouth:'#f6f6f2',body:'url(#melBody)',keys:'#fbfbf6',line:'rgba(40,40,60,.6)',black:'#20202a'})+
   '<ellipse cx="31.5" cy="-6.2" rx="1.5" ry="1.1" fill="rgba(255,222,140,.85)"/><rect x="32.6" y="-10.2" width=".5" height="4.2" fill="rgba(255,222,140,.85)"/><rect x="-34" y="-8" width="60" height="2.2" rx="1.1" fill="#fff" opacity=".45"/>')
const across=(x:number)=>((x-box.x)/box.w*100).toFixed(3),down=(y:number)=>((y-box.y)/box.h*100).toFixed(3)
const lights=Array.from({length:19},(_,i)=>`<i class="key" style="left:${across(left+white*i+.2)}%"></i>`).join('')
export const voyage=(to:Port,sung=false)=>`<div id="voyage" data-to="${to}"${sung?' data-sung':''} role="progressbar" aria-label="Loading ${words[to][0]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="mel">${sketch}<div class="ink"><div>${coloured}</div></div>${lights}<div class="shape"><i class="front"></i></div></div><div class="words"><span>Vooo’s Adventure</span><strong>${words[to][0]}</strong><em class="quiet">${words[to][1]}</em><em class="sung">${words[to][2]}</em><p role="alert"></p></div></div>`

// Growing an island keeps the page busy for seconds, and nothing it draws by
// itself would move. So the colour is handed over as animations of transform
// and opacity only, which go on without the page: a window that slides over
// the melodica, and in it the melodica that slides back by just as much.
//
// How long it takes is what it took here the last time. The colour slows down
// towards the end and never stops, so a slow last stretch does not look stuck.
const usual:Record<Port,number>={world:3500,berry:6500,volcano:7000,cherry:8500,banana:7000,grape:7500,cotton:7500,mallow:7500,bay:7500,deep:7500,castle:8000}
const from=(-47-box.x)/box.w,to=(39-box.x)/box.w
export const loader=(port:Port)=>`<script>(function(){
var root=document.getElementById('voyage'),ink=root.querySelector('.ink'),inner=ink.firstChild,front=root.querySelector('.front'),keys=root.querySelectorAll('.key');
var A=${from.toFixed(5)},B=${to.toFixed(5)},began=performance.now(),over=false,pace={},calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var replay=/[?&]replay/.test(location.search)?'.replay':'';
function sung(name){try{return JSON.parse(localStorage.getItem('vooo.'+name+'.journal.v1'+replay)).flags.indexOf('container')>=0}catch(e){return false}}
if('${port}'==='world'?['berry','volcano','cherry','banana','grape','cotton','mallow','bay','deep','castle'].some(sung):sung('${port}'))root.setAttribute('data-sung','');
try{pace=JSON.parse(localStorage.getItem('vooo.pace.v1'))||{}}catch(e){}
var span=Math.max(1200,Math.min(30000,+pace['${port}']||${usual[port]})),long=span*4;
function reach(t){return .95*(1-Math.exp(-2.1*t/span))}
function at(f){return (A+(B-A)*f)*100}
function slide(f){return 'translateX('+(at(f)-100)+'%)'}
function back(f){return 'translateX('+(100-at(f))+'%)'}
function glide(f){return 'translateX('+(((at(f)-${across(-38.8)})/${(77.6/box.w*100).toFixed(4)}-.5)*100).toFixed(3)+'%)'}
var playing=[];
function run(path,time,easing){
  playing.forEach(function(a){a.cancel()});
  var o={duration:time,fill:'both',easing:easing||'linear'};
  playing=[[ink,slide],[inner,back],[front,glide]].map(function(p){return p[0].animate(path.map(function(f){return {transform:p[1](f)}}),o)});
}
// All lights share the clock of the colour. One that only starts later would
// wait for the page, and the page has no time.
function flash(key,at,total){
  var f=function(x){return Math.min(1,Math.max(0,x/total))};
  return key.animate([{opacity:0,offset:0},{opacity:0,offset:f(at)},{opacity:.95,offset:f(at+150)},{opacity:0,offset:f(at+850)},{opacity:0,offset:1}],{duration:total,fill:'both'})
}
var lit=[];
var path=[],n=48;
for(var i=0;i<=n;i++)path.push(reach(long*i/n));
run(path,long);
function crossed(i){return ((${left}+${white}*(i+.5)+47)/86)}
if(!calm)for(var k=0;k<keys.length;k++){var f=crossed(k);if(f<.94)lit[k]=flash(keys[k],-Math.log(1-f/.95)*span/2.1,long)}
var count=setInterval(function(){root.setAttribute('aria-valuenow',Math.floor(reach(performance.now()-began)*10)*10)},900);
// The page was busy, so its own idea of the time is old. The clock knows.
function where(){var t=playing[0].startTime;return reach(performance.now()-(typeof t==='number'?t:began))}
window.__vooLoader={
  // The place is there: fill up to the last key, glow, and let it show. Calls back when it does.
  done:function(instant,then){
    if(over)return;over=true;clearInterval(count);root.classList.remove('sorry');
    if(instant){root.remove();if(then)then();return}
    var f=where(),time=140+300*(1-f);
    root.setAttribute('aria-valuenow',100);
    run([f,1],time,'cubic-bezier(.3,.1,.4,1)');
    if(!calm)for(var k=0;k<keys.length;k++){var c=crossed(k);if(c>f){if(lit[k])lit[k].cancel();flash(keys[k],time*(c-f)/(1-f),time+900)}}
    if(!document.wasDiscarded&&!window.__vooAhead)try{pace['${port}']=Math.round(performance.now()-began);localStorage.setItem('vooo.pace.v1',JSON.stringify(pace))}catch(e){}
    // Glow and fade are handed over at once as well: there may still be work.
    var glow=time+300,total=glow+550,f1=time/total,f2=glow/total,o={duration:total,fill:'forwards'};
    root.classList.add('full');
    root.animate([{opacity:1,offset:0},{opacity:1,offset:f2},{opacity:0,offset:1}],o);
    root.querySelector('.words').animate([{opacity:1,offset:0},{opacity:1,offset:f2},{opacity:0,offset:f2+(1-f2)*.4},{opacity:0,offset:1}],o);
    if(!calm)root.querySelector('.mel').animate([{transform:'scale(1)',offset:0},{transform:'scale(1)',offset:f1},{transform:'scale(1.045)',offset:f1+.2},{transform:'scale(1)',offset:1}],o);
    setTimeout(function(){if(then)then()},glow);setTimeout(function(){root.remove()},total+60);
  },
  fail:function(message){if(over)return;clearInterval(count);root.classList.add('sorry');root.querySelector('p').textContent=message}
};
if(document.prerendering)window.__vooAhead=true;
// Nobody should watch a melodica that will never be full.
function sorry(e){if(!over){console.error(e.reason||e.error||e.message);window.__vooLoader.fail('Sorry, this island could not be drawn here. It needs a browser with WebGPU, such as a recent Chrome, Edge or Safari.')}}
addEventListener('error',function(e){if(e.error)sorry(e)});addEventListener('unhandledrejection',sorry);
})()</script>`

// The sunset is the one of the 2D game's title. Each island has its own hour.
export const voyageStyle=`@view-transition{navigation:auto}#voyage{position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4.4vh;overflow:hidden;text-align:center;color:#4a2c12;background:linear-gradient(180deg,#8f8fb8 0%,#d9a5a6 35%,#f6bd8a 62%,#e39a78 100%)}#voyage.full{pointer-events:none}#voyage[data-to=volcano]{background:linear-gradient(180deg,#77668f 0%,#c07e85 33%,#f0a065 63%,#d97a57 100%)}#voyage[data-to=cherry]{background:linear-gradient(180deg,#8fa0d0 0%,#cda6cd 34%,#f8cdc2 63%,#eaa9ae 100%)}#voyage[data-to=banana]{background:linear-gradient(180deg,#7d8aa6 0%,#c3a894 33%,#f4c878 63%,#d99a5e 100%)}#voyage[data-to=world]{background:linear-gradient(180deg,#7f93bd 0%,#cfa5b0 35%,#f8c794 62%,#dd9f86 100%)}`+
`#voyage .mel{position:relative;width:clamp(240px,44vw,540px);filter:drop-shadow(0 10px 18px rgba(70,35,45,.22))}#voyage svg{display:block;width:100%;height:auto}#voyage .ink{position:absolute;inset:0;overflow:hidden;transform:translateX(-100%);will-change:transform}#voyage .ink>div{transform:translateX(100%);will-change:transform}`+
`#voyage .key{position:absolute;top:${down(top+.2)}%;width:${((white-.4)/box.w*100).toFixed(3)}%;height:${((tall-.4)/box.h*100).toFixed(3)}%;background:#ffd86a;opacity:0}#voyage .shape{position:absolute;left:${across(-38.8)}%;top:${down(-10.3)}%;width:${(77.6/box.w*100).toFixed(3)}%;height:${(20.6/box.h*100).toFixed(3)}%;border-radius:8.5%/32%;overflow:hidden;animation:shimmer 1.3s ease-in-out infinite}#voyage .front{position:absolute;inset:0;transform:translateX(-60%);background:linear-gradient(90deg,#fff6d800 45.5%,#fff6d8f2 50.5%,#fff6d800 54.5%)}`+
`#voyage.full .shape{animation:none;opacity:0;transition:opacity .25s}#voyage .words{min-height:9em;}#voyage .key{will-change:opacity}#voyage span,#voyage em{display:block;font:600 clamp(11px,1.1vw,15px) 'Trebuchet MS',Ubuntu,Arial,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#6d3f2a}#voyage strong{display:block;font:italic 500 clamp(38px,6vw,92px)/1.12 Georgia,'Times New Roman',serif;letter-spacing:-.03em}#voyage em{font:italic 400 clamp(16px,1.6vw,23px) Georgia,serif;letter-spacing:0;text-transform:none;margin-top:.5em;color:#4a2c12}#voyage .sung,#voyage[data-sung] .quiet{display:none}#voyage[data-sung] .sung{display:block}#voyage .mel::after{content:'';position:absolute;inset:-22% -12%;z-index:-1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,238,184,.85),rgba(255,226,150,0));opacity:0;transition:opacity .3s}#voyage.full .mel::after{opacity:1}#voyage p{margin:1em auto 0;max-width:min(560px,86vw);font:700 19px/1.4 Georgia,serif}#voyage p:empty,#voyage.sorry em{display:none!important}#voyage.sorry .shape{display:none}`+
`@keyframes shimmer{50%{opacity:.45}}@media(max-height:430px){#voyage{gap:1vh}#voyage .mel{width:38vw}#voyage .words{min-height:0}}@media(prefers-reduced-motion:reduce){#voyage .shape{animation:none}}`
