import { describe, expect, test } from 'vitest';
import { Sampler, type BrushPoint } from '../../src/brush/sampler';

const pt = (x: number, extra: Partial<BrushPoint> = {}): BrushPoint => ({
  x,
  y: 0,
  p: 1,
  tilt: 0,
  angle: 0,
  t: 0,
  ...extra,
});

function collect(sampler: Sampler, points: BrushPoint[]): BrushPoint[] {
  const out: BrushPoint[] = [];
  for (const p of points) sampler.push(p, (q) => out.push(q));
  return out;
}

describe('Sampler(線に沿って一定の間隔で点を打ち直す)', () => {
  test('最初の点を必ず打ち、以降は間隔ごとに打つ', () => {
    const out = collect(new Sampler(() => 5), [pt(0), pt(20)]);
    expect(out.map((p) => p.x)).toEqual([0, 5, 10, 15, 20]);
  });

  test('端数の距離を、次の点に持ち越す', () => {
    const out = collect(new Sampler(() => 5), [pt(0), pt(3), pt(7), pt(12)]);
    expect(out.map((p) => p.x)).toEqual([0, 5, 10]);
  });

  test('筆圧・傾き・時刻を、位置に応じて補間する', () => {
    const out = collect(new Sampler(() => 5), [
      pt(0, { p: 0, tilt: 0, t: 100 }),
      pt(10, { p: 1, tilt: 0.5, t: 200 }),
    ]);
    expect(out[1]).toMatchObject({ x: 5, p: 0.5, tilt: 0.25, t: 150 });
  });

  test('向きは、近い方の回りで補間する', () => {
    const out = collect(new Sampler(() => 5), [pt(0, { angle: 3 }), pt(10, { angle: -3 })]);
    // 3 から −3 へは、π をまたいで 2π − 6 だけ進む
    expect(out[1]!.angle).toBeCloseTo(3 + (2 * Math.PI - 6) / 2);
  });

  test('間隔は、最後に打った点で決める', () => {
    // 太さに応じて間隔が変わるブラシ: 筆圧 p の点の次は p × 10 だけ離す
    const out = collect(new Sampler((q) => q.p * 10), [pt(0, { p: 0.5 }), pt(20, { p: 0.5 })]);
    expect(out.map((p) => p.x)).toEqual([0, 5, 10, 15, 20]);
  });

  test('間隔が極端に小さくても、0.25 未満にはしない', () => {
    const out = collect(new Sampler(() => 0), [pt(0), pt(1)]);
    expect(out.map((p) => p.x)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
});
