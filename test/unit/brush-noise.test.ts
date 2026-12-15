import { describe, expect, it } from 'vitest';
import { mulberry32, paperHeight, PAPER_PERIOD } from '../../src/brush/noise';

describe('mulberry32', () => {
  it('同じシードからは同じ列を、0 以上 1 未満で生成する', () => {
    const a = mulberry32(79);
    const b = mulberry32(79);
    const xs = Array.from({ length: 100 }, () => a());
    expect(Array.from({ length: 100 }, () => b())).toEqual(xs);
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
    expect(new Set(xs).size).toBe(100);
  });
});

describe('paperHeight', () => {
  for (const kind of ['fine', 'coarse'] as const) {
    it(`${kind}: 高さは 0〜1 に均等に分布する(筆圧で、紙の何割に色が乗るかを決められるようにするため)`, () => {
      const hist = new Array<number>(10).fill(0);
      for (let y = 0; y < PAPER_PERIOD; y++) {
        for (let x = 0; x < PAPER_PERIOD; x++) {
          const h = paperHeight(kind, x, y);
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThanOrEqual(1);
          hist[Math.min(9, Math.floor(h * 10))]!++;
        }
      }
      const n = PAPER_PERIOD * PAPER_PERIOD;
      for (const c of hist) expect(Math.abs(c / n - 0.1)).toBeLessThan(0.02);
    });

    it(`${kind}: キャンバスの座標に固定され、PAPER_PERIOD ごとに繰り返す`, () => {
      for (const [x, y] of [
        [0, 0],
        [17, 250],
        [383, 5],
      ] as const) {
        expect(paperHeight(kind, x + PAPER_PERIOD, y)).toBe(paperHeight(kind, x, y));
        expect(paperHeight(kind, x, y + 2 * PAPER_PERIOD)).toBe(paperHeight(kind, x, y));
      }
    });
  }

  it('細かい紙(鉛筆)と粗い紙(水彩)は、異なる模様', () => {
    let diff = 0;
    for (let x = 0; x < 100; x++)
      diff += Math.abs(paperHeight('fine', x, 7) - paperHeight('coarse', x, 7));
    expect(diff / 100).toBeGreaterThan(0.1);
  });

  it('粗い紙は、細かい紙より、隣り合うピクセルの高さの差が小さい', () => {
    const roughness = (kind: 'fine' | 'coarse') => {
      let sum = 0;
      for (let y = 0; y < 100; y++) {
        for (let x = 0; x < 100; x++)
          sum += Math.abs(paperHeight(kind, x + 1, y) - paperHeight(kind, x, y));
      }
      return sum;
    };
    expect(roughness('coarse')).toBeLessThan(roughness('fine'));
  });
});
