import { describe, expect, test } from 'vitest';
import { Smoother } from '../../src/brush/smoothing';

describe('Smoother(手ブレ補正。docs/specs/brushes.md の「手ブレ補正」)', () => {
  test('smoothing が 0 なら、位置をそのまま返す', () => {
    const s = new Smoother(0);
    expect(s.push(1, 2, 0)).toEqual({ x: 1, y: 2 });
    expect(s.push(30, 40, 1)).toEqual({ x: 30, y: 40 });
  });

  test('最初の点はそのまま返し、以降は時定数 smoothing × 80 ミリ秒で追従する', () => {
    const s = new Smoother(0.5);
    expect(s.push(0, 0, 100)).toEqual({ x: 0, y: 0 });
    const a = 1 - Math.exp(-40 / 40);
    const p = s.push(10, -20, 140);
    expect(p.x).toBeCloseTo(10 * a);
    expect(p.y).toBeCloseTo(-20 * a);
  });

  test('finish() は、離した位置まで追いつかせた点を返す', () => {
    const s = new Smoother(1);
    s.push(0, 0, 0);
    s.push(100, 0, 10);
    expect(s.finish(100, 0)).toEqual({ x: 100, y: 0 });
  });
});
