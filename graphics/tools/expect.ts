// What the walks of checks/ need of vitest, for when they are played in the page.
const same=(a:unknown,b:unknown)=>Object.is(a,b)||JSON.stringify(a)===JSON.stringify(b)
export function expect(a:unknown,say=''){
   const test=(ok:boolean,what:string)=>{if(!ok)throw Error(`expected ${JSON.stringify(a)} ${what} ${say}`)},n=a as number
   const all={toBe:(b:unknown)=>test(Object.is(a,b),'to be '+String(b)),toEqual:(b:unknown)=>test(same(a,b),'to equal '+JSON.stringify(b)),toBeDefined:()=>test(a!==undefined,'to be defined'),toBeUndefined:()=>test(a===undefined,'to be undefined'),toContain:(b:unknown)=>test((a as unknown[]).includes(b),'to contain '+String(b)),
      toBeTruthy:()=>test(!!a,'to be truthy'),
      toBeLessThan:(b:number)=>test(n<b,'< '+b),toBeGreaterThan:(b:number)=>test(n>b,'> '+b),
      toBeLessThanOrEqual:(b:number)=>test(n<=b,'<= '+b),toBeGreaterThanOrEqual:(b:number)=>test(n>=b,'>= '+b),toBeCloseTo:(b:number,k=2)=>test(Math.abs(n-b)<.5*10**-k,'close to '+b)}
   return all
}
export const vi={stubGlobal(){}}
