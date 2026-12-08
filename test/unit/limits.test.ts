import { describe, expect, test } from 'vitest';
import { MAX_OPEN_PIXELS, exceedsOpenPixelLimit } from '../../src/model/limits';

describe('exceedsOpenPixelLimit', () => {
  test('上限は 16384 x 16384', () => {
    expect(MAX_OPEN_PIXELS).toBe(16384 * 16384);
  });

  test('確保するレイヤー画像のピクセル数の合計で判定する', () => {
    // 4000 x 3000 のレイヤー 20 枚(2.4 億ピクセル)は上限内
    expect(exceedsOpenPixelLimit({ width: 4000, height: 3000, layers: 20 })).toBe(false);
    // 10000 x 10000 のレイヤー 3 枚(3 億ピクセル)は上限を超える
    expect(exceedsOpenPixelLimit({ width: 10000, height: 10000, layers: 3 })).toBe(true);
  });

  test('ちょうど上限は許容する', () => {
    expect(exceedsOpenPixelLimit({ width: 16384, height: 16384, layers: 1 })).toBe(false);
    expect(exceedsOpenPixelLimit({ width: 16384, height: 16385, layers: 1 })).toBe(true);
  });
});
