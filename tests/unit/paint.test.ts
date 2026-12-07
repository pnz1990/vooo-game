import { describe, expect, it } from 'vitest';
import { hexToRgb, mix, shade } from '../../src/render/paint';

describe('colour helpers', () => {
  it('parse hex and the rgb() strings they produce, so mixes can be nested', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(hexToRgb('#f80')).toEqual([255, 136, 0]);
    expect(hexToRgb('rgb(10,20,30)')).toEqual([10, 20, 30]);
    expect(hexToRgb('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30]);
    // a mix of a mix stays the colour it should be, not black
    expect(mix(mix('#ffffff', '#ff0000', 0.5), '#ffffff', 0)).toBe('rgb(255,127,127)');
    expect(hexToRgb(mix(shade('#ffb8de', -0.5), '#000000', 0))).toEqual([127, 92, 111]);
  });
});
