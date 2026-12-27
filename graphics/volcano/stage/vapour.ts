import type {Bank} from '../../src/render/fumaroles'
import type {rng} from '../../src/math'

// Vapour along the cold edges of the mountain, and a long row of it out at sea. The canyon cuts into the banks.
export function* vapour(r:ReturnType<typeof rng>):Iterable<Bank>{
   yield [-50,-79,9.16,3.4,4.6,11]
   yield [-42,-81,3.45,2.4,3.3,7]
   yield [-44,-96,8.45,4.5,4.81,9]
   yield [-34,-85,4.29,4.7,3.6,8]
   yield [-51,-64,11.57,4.1,3.91,12]
   yield [-31,-60,11.86,2.1,2.31,7]
   yield [-30,-72,11.26,3.1,2.98,8]
   yield [-16,-46,7.12,6.59,7.2,12]
   yield [-8,-30,1.35,3.84,4.2,7]
   yield [-48,-38,6.3,6.1,6.3,10]
   yield [-58,-33,4.59,5,4.74,5]
   yield [-77,-18,6.94,6,6.13,9]
   yield [22,-22,6,7,6.23,6]
   for(let i=0;i<17;i++)yield [-168+i*19.5,r(6,47),r(7,12),14.72,r(8.9,14.9),7,.47]
}
