export class FFT {
 constructor(n:number)
 transform(real:Float32Array,imaginary:Float32Array,inverse?:boolean):void
}
export function fft2d(real:Float32Array,imaginary:Float32Array,n:number,inverse?:boolean,plan?:FFT):void
