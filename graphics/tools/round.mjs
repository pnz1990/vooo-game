// node tools/round.mjs <island> <new folder> : the round before a release, all of it, in one go. Ten minutes.
// Plays the island through three times: at its own hour, half a day later, and with an eye on whatever hides him.
// Once more for what is painted too late. Then it looks for what leaps, what pops up, what is drawn but lets him
// through and what stops him without being drawn, at the later stages of the story too (`stages`, below).
// And he turns round at the start and at every lantern (`around`).
// What each tool said lies in <folder>/<name>.txt, both films on sheets beside it.
// It ends with a line for each: `ok`, or `look` and what is over its limit. The sheets only a person can judge.
// `HUNG` means that a tool stood still until the clock stopped it. It may well be the game that hangs: play.mjs says
// where he was last. To see where the page is, have `Debugger.enable` sent before, and `Debugger.pause` then.
// Nothing else should run meanwhile. Env PORT the first of twenty, AT how many at once, ONLY=<regex> some of them,
// AGAIN=1 plays nothing and judges what lies in the folder.
import {spawn} from 'node:child_process'
import {appendFileSync,existsSync,mkdirSync,openSync,readdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,resolve} from 'node:path'
import {sheet} from './sheet.mjs'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),[isle='grape',to='test-results/round']=process.argv.slice(2),folder=resolve(to),port=+(process.env.PORT??6500),only=new RegExp(process.env.ONLY??'.')
const again=!!process.env.AGAIN
if(!again&&!process.env.ONLY&&existsSync(folder)&&readdirSync(folder).length){console.log(folder+' is not empty: old pictures would lie among the new ones.');process.exit(1)}
mkdirSync(folder,{recursive:true})
// Rooms one cannot walk into from the start, and a finale that changes the land. Without any, the island is
// looked at once more with every errand done.
const flames='flameWater,flameBreath,flameStone,flameLeaves,shrineOpen,bootsChest,hallOpen,seen:shadow,zilly'
const pause='for(let i=0;i<30;i++)I.move({east:0,north:0,dash:false,soft:false,guard:false,jump:false,hold:false,interact:false,bonk:false,shoot:false},1/60,false)'
const stages={
   grape:{hall:{FLAGS:flames,DO:'I.locate(new V(0,1.1,-6),0)'},finale:{FLAGS:flames+',tablet,vines,songGate,seen:rise',DO:'run.colossus.reset();'+pause}},
   cotton:{works:{FLAGS:'cane0,cane1,cane2,works:hill,works:steps,works:coil,bale,moon,bubble,rain,tablet,lullaby,songGate',DO:'run.jan.reset();'+pause},end:{FLAGS:'cane0,cane1,cane2,works:hill,works:steps,works:coil,bale,moon,bubble,rain,tablet,lullaby,songGate,floofalot,memory,container,home,counted,mobile',DO:'run.trail.reset();run.jan.reset();'+pause}},
}
// Each judge gets all a tool said, and gives back its last word and what is over the limit.
const word=(t,re)=>t.split('\n').find(l=>re.test(l))?.trim()??'said nothing: '+t.trim().slice(-160)
const errors=t=>[...t.matchAll(/^(?:ERR|HUNG).*|^.*(?:Uncaught|NaN).*$/gm)].map(m=>m[0].slice(0,140))
const played=t=>[word(t,/ minutes, /),[...errors(t),...(/played to the end/.test(t)?[]:['did not come to the end']),...(/ 0 falls/.test(t)?[]:['fell'])]]
const seen=t=>[word(t,/ minutes, /),[...errors(t),...t.split('\n').filter(l=>+(l.match(/ for ([\d.]+) s/)?.[1]??0)>1&&/^ *(veiled|leafy|covered|hidden|unseen|blind)/.test(l))]]
const ready=t=>[word(t,/ programs, /),[...errors(t),...t.split('\n').filter(l=>/PROGRAM/.test(l))]]
const steady=t=>{const [,hid,long]=t.match(/unseen ([\d.]+) s \(longest ([\d.]+)\)/)??[,NaN,NaN];return [word(t,/ places, took /),[...errors(t),...(hid<4&&long<.6?[]:[`out of sight for ${hid} s in ten minutes, ${long} s at a time`])]]}
const smooth=t=>[word(t,/ places \d/),[...errors(t),...t.split('\n').filter(l=>/leaps/.test(l)&&!/^ *Lids?:/.test(l))]]
// Plants give way, legs are thinner than he is, and a slope is something he walks up.
const soft=/meadow|grass|fern|bush|leaves|leaf|flower|bloom|petal|reed|vine|toadstool|on the hill|undergrowth|thicket|People|Vooo|second look|ground|^Back \d/i
const solid=t=>[word(t,/glass walls/),[...errors(t),...t.split('\n').filter(l=>{const [,n,kind]=l.match(/places +(\d+) rays +(.*?) +e\.g\./)??[];return kind&&+n>=6&&!soft.test(kind)||/^glass +([3-9]|\d\d)/.test(l)})]]
const whole=t=>[word(t,/holes/),[...errors(t),...(/over 0\.5 %: 0\), holes 0/.test(t)?[]:t.split('\n').filter(l=>/^(pop|hole) /.test(l)).slice(0,6))]]
// Something may pass before the lens. It must not be all there is to see.
const free=t=>[word(t,/before the lens/),[...errors(t),...t.split('\n').filter(l=>+(l.match(/^block (\d+) %/)?.[1]??0)>=40)]]
const turned=t=>[word(t,/ places, four sides/),[...errors(t),...t.split('\n').filter(l=>/^no place/.test(l))]]
const big={FULL:1,W:1920,H:1080,EVERY:8},jobs=[
   ['film','play',big,played,'film'],['late','play',{...big,LATER:360},played,'late'],['eyes','play',{EYES:1},seen,'eyes'],['first','first',{},ready],['around','around',{},turned,'around'],['lens','lens',{LIMIT:60},steady],
   ...[0,1].map(k=>['jerks'+k,'jerks',{SHARE:k+'/2'},smooth]),...[0,1,2].map(k=>['touch'+k,'see-touch',{SHARE:k+'/3',CELL:1.6,LIMIT:100},solid]),
   ...Object.entries(stages[isle]??{done:{ALL:1}}).map(([n,env])=>['touch-'+n,'see-touch',{CELL:1,LIMIT:120,...env},solid]),
   ...[0,1].map(k=>['walk'+k,'pops',{SHARE:k+'/2',WALK:1,BLOCKS:1,LIMIT:220,SHOW:40},free]),...[0,1].map(k=>['pops'+k,'pops',{SHARE:k+'/2',LIMIT:60},whole]),
].filter(j=>only.test(j[0])),t0=Date.now(),since=()=>((Date.now()-t0)/60000).toFixed(1)+' min'
let next=0
const work=async()=>{while(next<jobs.length){
   const at=next++,[name,tool,env,,own]=jobs[at],out=openSync(`${folder}/${name}.txt`,'w')
   await new Promise(done=>{const c=spawn('node',[`tools/${tool}.mjs`,isle,...(own?[folder+'/'+own]:[])],{cwd:root,env:{...process.env,PORT:String(port+at),...Object.fromEntries(Object.entries(env).map(([k,v])=>[k,String(v)]))},stdio:['ignore',out,out],timeout:15*60000});c.on('error',done);c.on('close',(_,sign)=>{if(sign)appendFileSync(`${folder}/${name}.txt`,'\nHUNG: stopped by the clock. If a film stands still at the same place twice, so does the game.\n');done()})})
   console.log(`${name} done after ${since()}`)
}}
if(!again)await Promise.all(Array.from({length:+(process.env.AT??3)},work))
for(const f of ['film','late'])if(!again&&jobs.some(j=>j[0]===f)){const all=readdirSync(folder+'/'+f).filter(n=>/^\d+\.jpg$/.test(n)).sort().map(n=>`${folder}/${f}/${n}`);for(let i=0;i<all.length;i+=42)await sheet(`${folder}/${f}-${i/42+1}.jpg`,6,420,all.slice(i,i+42))}
let open=0;console.log('')
for(const [name,,,judge] of jobs){const [line,over]=judge(readFileSync(`${folder}/${name}.txt`,'utf8'));if(over.length)open++;console.log(`${over.length?'look':'ok  '} ${name.padEnd(12)} ${line.slice(0,230)}`);for(const o of over.slice(0,8))console.log('        '+o.trim().slice(0,220))}
console.log(`${isle}: ${jobs.length-open} of ${jobs.length} clean after ${since()}; now look at the sheets in ${folder}`);process.exit(open?1:0)
