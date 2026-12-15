import { describe, expect, test } from 'vitest';
import { gpenRadii, tangentQuad, taperFactor } from '../../src/brush/gpen';

describe('taperFactor(入り・抜きの係数。docs/specs/brushes.md の「Gペン」)', () => {
  test('長さ len 未満の距離 d では sin(π/2 × d / len)、それ以外は 1', () => {
    expect(taperFactor(0, 20)).toBe(0);
    expect(taperFactor(10, 20)).toBeCloseTo(Math.sin(Math.PI / 4));
    expect(taperFactor(20, 20)).toBe(1);
    expect(taperFactor(30, 20)).toBe(1);
    // 長さが 0 なら細くしない
    expect(taperFactor(0, 0)).toBe(1);
  });
});

describe('gpenRadii', () => {
  const nodes = [0, 10, 20, 30, 40].map((d) => ({ w: 10, d }));

  test('入りを適用する。抜きは、ポインターを離した後だけ適用する', () => {
    const drawing = gpenRadii(nodes, 20, 20, false);
    expect(drawing[0]).toBe(0);
    expect(drawing[1]).toBeCloseTo(5 * Math.sin(Math.PI / 4));
    expect(drawing.slice(2)).toEqual([5, 5, 5]);
    const ended = gpenRadii(nodes, 20, 20, true);
    expect(ended[3]).toBeCloseTo(5 * Math.sin(Math.PI / 4));
    expect(ended[4]).toBe(0);
    expect(ended[2]).toBe(5);
  });

  test('動かさずに離した場合(点が 1 つ)は、入りと抜きを適用しない', () => {
    expect(gpenRadii([{ w: 8, d: 0 }], 20, 20, true)).toEqual([4]);
  });
});

describe('tangentQuad(2 つの円の共通外接線でできる四角形)', () => {
  const area = (pts: [number, number][]) =>
    pts.reduce((s, [x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length]!;
      return s + x * ny - nx * y;
    }, 0);

  test('同じ半径なら、2 つの円の中心を結ぶ長方形', () => {
    const q = tangentQuad(0, 0, 2, 10, 0, 2)!;
    const ys = q.map(([, y]) => Math.round(y * 1000) / 1000).sort();
    expect(ys).toEqual([-2, -2, 2, 2]);
    const xs = q.map(([x]) => Math.round(x * 1000) / 1000).sort((a, b) => a - b);
    expect(xs).toEqual([0, 0, 10, 10]);
  });

  test('円を描く向き(角度が増える向き)と同じ向きに並べる。塗りの nonzero で円と合わさるようにするため', () => {
    expect(area(tangentQuad(0, 0, 2, 10, 0, 2)!)).toBeGreaterThan(0);
    expect(area(tangentQuad(10, 5, 1, 0, 0, 3)!)).toBeGreaterThan(0);
  });

  test('一方の円が他方に含まれる場合は null', () => {
    expect(tangentQuad(0, 0, 5, 1, 0, 1)).toBeNull();
    expect(tangentQuad(0, 0, 1, 0, 0, 1)).toBeNull();
  });
});
