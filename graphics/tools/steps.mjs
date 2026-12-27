// node tools/steps.mjs <other work tree>/graphics <spec> … : does he still go exactly where he went?
// Runs the same checks here and in another work tree and holds every step he takes in them against each other: where he is
// and how fast, to the last bit, as one number for each check. For whatever is only meant to become faster: a search that
// ends well may have gone another way. Four at a time.
import {execFile} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=resolve(dirname(fileURLToPath(import.meta.url)),'..'),[,,other,...specs]=process.argv
if(!other||!specs.length){console.log('which work tree, and which checks?');process.exit(1)}
const probe=`import {appendFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {afterAll} from 'vitest'
import {Player} from '../src/gameplay/player'
const h=createHash('sha1'),n=new Float64Array(6),was=Player.prototype.step;let many=0
Player.prototype.step=function(this:Player,...a:Parameters<typeof was>){const r=was.apply(this,a);n.set([this.p.x,this.p.y,this.p.z,this.v.x,this.v.y,this.v.z]);h.update(n);many++;return r}
afterAll(()=>appendFileSync(process.env.STEPS!,many+' steps '+h.digest('hex').slice(0,12)))
await import(\`./\${process.env.SPEC}.spec.ts\`)
`
const room=mkdtempSync(join(tmpdir(),'steps-')),trees=[resolve(other),here],jobs=specs.flatMap(s=>trees.map((t,i)=>({s,t,i}))),got={}
for(const t of trees)writeFileSync(join(t,'checks/zz-steps.spec.ts'),probe)
try{
   await Promise.all([0,1,2,3].map(async()=>{for(let j;(j=jobs.shift());){
      const file=join(room,j.s+j.i);await new Promise(r=>execFile('npx',['vitest','run','checks/zz-steps.spec.ts','--maxWorkers=1'],{cwd:j.t,env:{...process.env,SPEC:j.s,STEPS:file},maxBuffer:1<<26},r))
      try{(got[j.s]??=[])[j.i]=readFileSync(file,'utf8')}catch{(got[j.s]??=[])[j.i]='did not run'}
   }}))
}finally{for(const t of trees)rmSync(join(t,'checks/zz-steps.spec.ts'),{force:true});rmSync(room,{recursive:true,force:true})}
let bad=0
for(const s of specs){const [a,b]=got[s],same=a===b&&a!=='did not run';if(!same)bad++;console.log(s.padEnd(22),same?'the same, '+a:`DIFFERENT: there ${a}, here ${b}`)}
process.exit(bad?1:0)
