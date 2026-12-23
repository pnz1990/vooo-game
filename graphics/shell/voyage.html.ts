import type {Island} from '../berry/game/journal'

// The page between two pages. It is the same leaf over the same water on
// the way out and on the way in, so the change of page is not seen. The
// markup is also put into every page while it is built, because it has to be
// there before the first script is.
export type Port=Island|'world'
const words:Record<Port,[string,string]>={
   berry:['Berry Island','Where the garden keeps the time'],
   volcano:['Strawblaze Volcano','Where the ground hums'],
   cherry:['Cherry Sky','Where the wind can dance'],
   world:['The Little Sea','Every island in sight']
}
export const voyage=(to:Port)=>`<div id="voyage" data-to="${to}" role="status"><i class="sea"></i><i class="sea near"></i><svg class="raft" viewBox="-60 -62 120 84" aria-hidden="true"><path d="M-48 2Q-20 16 14 10Q38 6 50 -8Q42 14 16 19Q-22 25 -48 2Z" fill="#a9b95a"/><path d="M-46 3Q-10 14 46 -5" fill="none" stroke="#e6e3a0" stroke-width="1.6"/><path d="M-46 2Q-58 -18 -44 -30Q-36 -36 -32 -28" fill="none" stroke="#b4705a" stroke-width="3" stroke-linecap="round"/><path d="M-36 -28H-28L-27 -17H-37Z" fill="#ffd48a"/><path d="M-7 8L-5 -12Q0 -17 6 -12L9 8Z" fill="#2f6fb4"/><path d="M-6 -14Q-22 -18 -34 -10Q-22 -6 -5 -10Z" fill="#6db4ea"/><circle cx="1" cy="-22" r="9" fill="#ffd9b5"/><path d="M-10 -21Q-11 -36 3 -34Q14 -33 11 -22Q6 -30 -3 -27Q-6 -25 -10 -21Z" fill="#8b4a2c"/></svg><div><span>Vooo’s Adventure</span><strong>${words[to][0]}</strong><em>${words[to][1]}</em></div></div>`
export const voyageStyle=`@view-transition{navigation:auto}#voyage{position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vh;overflow:hidden;text-align:center;color:#fff3cf;--deep:#0f3a48;--mid:#2b7480;--sky:#f0b98a;background:linear-gradient(var(--sky),#f7dcae 47%,var(--mid) 47.2%,var(--deep));transition:opacity .55s;pointer-events:none}#voyage[data-to=volcano]{--sky:#a2566a;--mid:#7c4a5c;--deep:#33202f}#voyage[data-to=cherry]{--sky:#c98fb4;--mid:#a97aa4;--deep:#4a2f58}#voyage.gone{opacity:0}#voyage .raft{width:min(34vmin,230px);margin-top:-6vh;animation:raft 2.7s ease-in-out infinite;filter:drop-shadow(0 9px 5px #0c25313d)}#voyage .sea{position:absolute;left:-20%;width:140%;height:26px;top:55%;background:radial-gradient(ellipse 60px 5px at 50% 50%,#fff3cf55 55%,transparent 60%) 0 0/190px 26px repeat-x;animation:sea 2.4s linear infinite}#voyage .near{top:63%;opacity:.6;scale:1.5;animation-duration:3.1s}#voyage div{position:relative;margin-top:4vh;text-shadow:0 2px 12px #0b2430a8}#voyage span,#voyage em{display:block;font:600 clamp(11px,1.1vw,15px) 'Trebuchet MS',Ubuntu,Arial,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#ffe7ad}#voyage strong{display:block;font:italic 500 clamp(38px,6vw,92px)/1.12 Georgia,'Times New Roman',serif;letter-spacing:-.03em}#voyage em{font:italic 400 clamp(15px,1.5vw,21px) Georgia,serif;letter-spacing:0;text-transform:none;margin-top:.4em}@keyframes raft{50%{translate:0 -7px;rotate:-2.4deg}}@keyframes sea{to{translate:-190px 0}}@media(prefers-reduced-motion:reduce){#voyage *{animation:none!important}}`

