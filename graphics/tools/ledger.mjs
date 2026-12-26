// The reporter tools/checks.mjs hands to vitest: writes down every check that passes, the moment it does, so that a run
// somebody breaks off still counts for something. If anything went wrong outside of the tests, it takes all of it back.
import {readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const {ledger,keys}=JSON.parse(readFileSync(process.env.CHECKS,'utf8')),written=[]
export default class{
   onTestModuleEnd(m){
      const key=keys[m.relativeModuleId]
      if(!key||!m.ok()||m.errors().length||m.state()==='queued')return
      const at=join(ledger,key);written.push(at)
      writeFileSync(at,`${m.relativeModuleId} ${(m.diagnostic().duration/1000).toFixed(1)} ${new Date().toISOString()}\n`)
   }
   onTestRunEnd(_,errors){if(errors.length)for(const at of written)rmSync(at,{force:true})}
}
