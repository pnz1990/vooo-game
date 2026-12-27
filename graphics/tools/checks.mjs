#!/usr/bin/env node
// node tools/checks.mjs [name ...] : runs every check whose program has not passed yet, and no other (tools/program.mjs).
// So a change to one island runs the checks of that island, a remark or another shader runs none, and a change to Vooo's
// legs runs nearly all.
//    --all    whether they are known or not         --quick   without the long searches
//    --list   only says what would run              --old     the checks of the 2D game, which the islands take sounds from
// Env BAIL=1 stops at the first that fails. LEDGER: the folder where passes are kept (default: beside the packages, so all work trees share it). WORKERS: 6.
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,readdirSync,realpathSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {cpus} from 'node:os'
import {basename,join,relative,resolve} from 'node:path'
import {keyOf,list} from './program.mjs'

const said=process.argv.slice(2),flags=new Set(said.filter(a=>a.startsWith('--'))),names=said.filter(a=>!a.startsWith('--')),old=flags.has('--old')
const here=resolve(import.meta.dirname,'..'),root=old?resolve(here,'..'):here,ending=old?'.test.ts':'.spec.ts'
const long=['banana-gates','banana-tower-gates','banana-underworks','bees','walls','crown','honey','swarm','stair','doors','orchardGate','heights','grape-journey']
const ledger=process.env.LEDGER??join(realpathSync(join(here,'node_modules')),'.checks'),workers=+(process.env.WORKERS??Math.max(2,cpus().length-2)),short=f=>basename(f).replace(ending,'')
mkdirSync(ledger,{recursive:true})
const chosen=list(join(root,old?'tests/unit':'checks')).filter(f=>f.endsWith(ending)).map(f=>relative(root,f)).filter(f=>names.length?names.includes(short(f)):!flags.has('--quick')||!long.includes(short(f)))
if(!chosen.length||names.some(n=>!chosen.some(f=>short(f)===n))){console.error('no such check: '+names.join(' '));process.exit(1)}

const keys={},queue=[...chosen],t0=performance.now()
await Promise.all(Array.from({length:Math.min(8,cpus().length)},async()=>{for(let f;(f=queue.shift());)keys[f]=await keyOf(root,f)}))
const known=f=>!!keys[f]&&existsSync(join(ledger,keys[f])),due=chosen.filter(f=>flags.has('--all')||!known(f)),took=f=>+readFileSync(join(ledger,keys[f]),'utf8').split(' ')[1]
const saved=chosen.filter(f=>!due.includes(f)).reduce((s,f)=>s+took(f),0)
console.log(`${chosen.length} checks, looked through in ${((performance.now()-t0)/1000).toFixed(0)} s. ${chosen.length-due.length} have passed before${saved>1?` (${saved.toFixed(0)} s of work)`:''}, ${due.length} to run${due.length?': '+due.map(short).join(' '):''}`)
if(flags.has('--list')||!due.length)process.exit(0)

const slip=join(ledger,`.run-${process.pid}.json`)
writeFileSync(slip,JSON.stringify({ledger,keys}))
const run=spawnSync(process.execPath,[join(realpathSync(join(root,'node_modules')),'vitest/vitest.mjs'),'run',...process.env.BAIL?['--bail='+process.env.BAIL]:[],`--maxWorkers=${workers}`,'--reporter=default','--reporter='+join(here,'tools/ledger.mjs'),...due],{cwd:root,stdio:'inherit',env:{...process.env,CHECKS:slip}})
rmSync(slip,{force:true})
// What nobody has passed again in six weeks is forgotten.
for(const f of readdirSync(ledger))if(Date.now()-statSync(join(ledger,f)).mtimeMs>42*864e5)rmSync(join(ledger,f),{force:true})
process.exit(run.status??1)
