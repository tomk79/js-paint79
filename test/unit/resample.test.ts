// 補間しない拡大・縮小(docs/specs/api.md の「キャンバスサイズの変更(resize())」の 'nearest')
import { describe, expect, test } from 'vitest';
import { resampleNearest } from '../../src/render/resample';

/** 各画素を 1 つの値で表した w x h の画像(RGBA の R にその値、A に 255) */
function image(values: number[][]): { data: Uint8ClampedArray; width: number; height: number } {
  const height = values.length;
  const width = values[0]!.length;
  const data = new Uint8ClampedArray(width * height * 4);
  values.forEach((row, y) =>
    row.forEach((v, x) => {
      data.set([v, 0, 0, 255], (y * width + x) * 4);
    }),
  );
  return { data, width, height };
}

/** RGBA の R だけを取り出して 2 次元配列にする */
function reds(data: Uint8ClampedArray, width: number, height: number): number[][] {
  return Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => data[(y * width + x) * 4]!),
  );
}

describe('resampleNearest', () => {
  test('2 倍に拡大すると、各画素が 2 x 2 のブロックになる', () => {
    const src = image([
      [1, 2],
      [3, 4],
    ]);
    const out = resampleNearest(src.data, 2, 2, 4, 4);
    expect(reds(out, 4, 4)).toEqual([
      [1, 1, 2, 2],
      [1, 1, 2, 2],
      [3, 3, 4, 4],
      [3, 3, 4, 4],
    ]);
  });

  test('列 x には、元の列 floor((x + 0.5) × 元の幅 ÷ 新しい幅) を使う', () => {
    // 4 → 3: x = 0, 1, 2 → floor(0.667) = 0, floor(2) = 2, floor(3.333) = 3
    const src = image([[10, 20, 30, 40]]);
    expect(reds(resampleNearest(src.data, 4, 1, 3, 1), 3, 1)).toEqual([[10, 30, 40]]);
    // 3 → 5: floor(0.3) = 0, floor(0.9) = 0, floor(1.5) = 1, floor(2.1) = 2, floor(2.7) = 2
    const src2 = image([[10, 20, 30]]);
    expect(reds(resampleNearest(src2.data, 3, 1, 5, 1), 5, 1)).toEqual([[10, 10, 20, 30, 30]]);
  });

  test('行も同じ規則で選び、透明度を含む 4 チャンネルをそのまま写す', () => {
    const src = new Uint8ClampedArray([1, 2, 3, 4, 5, 6, 7, 8]); // 1 x 2
    const out = resampleNearest(src, 1, 2, 2, 1);
    // 2 → 1 行: floor(0.5 × 2) = 1 行目
    expect([...out]).toEqual([5, 6, 7, 8, 5, 6, 7, 8]);
  });

  test('縦横で異なる比率に拡大・縮小できる', () => {
    const src = image([
      [1, 2],
      [3, 4],
    ]);
    expect(reds(resampleNearest(src.data, 2, 2, 4, 1), 4, 1)).toEqual([[3, 3, 4, 4]]);
  });
});
