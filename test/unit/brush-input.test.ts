import { describe, expect, test } from 'vitest';
import {
  brushOpacity,
  brushSize,
  PressureEstimator,
  tiltAmount,
  tiltOf,
} from '../../src/brush/input';

describe('tiltOf(傾き。docs/specs/brushes.md の「傾き」)', () => {
  test('altitudeAngle と azimuthAngle がどちらも数値なら、それを使う', () => {
    expect(tiltOf({ altitudeAngle: 0.5, azimuthAngle: 2, tiltX: 30, tiltY: 0 })).toEqual({
      altitude: 0.5,
      azimuth: 2,
    });
  });

  test('そうでなければ tiltX / tiltY から換算する', () => {
    const r = (x: number, y: number) => tiltOf({ tiltX: x, tiltY: y });
    expect(r(0, 0)).toEqual({ altitude: Math.PI / 2, azimuth: 0 });
    expect(r(45, 0).altitude).toBeCloseTo(Math.PI / 4);
    expect(r(45, 0).azimuth).toBeCloseTo(0);
    expect(r(0, 45).azimuth).toBeCloseTo(Math.PI / 2);
    expect(r(-45, 0).azimuth).toBeCloseTo(Math.PI);
    expect(r(0, -30).azimuth).toBeCloseTo((3 * Math.PI) / 2);
    expect(r(0, -30).altitude).toBeCloseTo(Math.PI / 3);
    // 斜めの傾き: tan(altitude) = 1 / sqrt(tan²(tiltX) + tan²(tiltY))
    expect(r(45, 45).altitude).toBeCloseTo(Math.atan(1 / Math.SQRT2));
    expect(r(45, 45).azimuth).toBeCloseTo(Math.PI / 4);
    // altitudeAngle だけがある(azimuthAngle がない)場合も、tiltX / tiltY を使う
    expect(tiltOf({ altitudeAngle: 0.3, tiltX: 0, tiltY: 0 }).altitude).toBe(Math.PI / 2);
  });
});

describe('PressureEstimator(速さからの筆圧の推定。docs/specs/brushes.md の「筆圧」)', () => {
  test('ストロークの開始時は、速さ 1.5 として推定する', () => {
    expect(new PressureEstimator().next({ x: 10, y: 10, t: 100 })).toBeCloseTo(0.5);
  });

  test('速さは、時定数 40 ミリ秒でなめらかにする', () => {
    const e = new PressureEstimator();
    e.next({ x: 0, y: 0, t: 0 });
    // 止まったまま 40 ミリ秒: v = 1.5 × exp(−1)
    const v = 1.5 * Math.exp(-1);
    expect(e.next({ x: 0, y: 0, t: 40 })).toBeCloseTo(1 - v / 3);
  });

  test('経過時間が 4 ミリ秒未満の場合は 4 ミリ秒とする', () => {
    const e = new PressureEstimator();
    e.next({ x: 0, y: 0, t: 10 });
    // 同じ時刻に 3 px 動いた: v_raw = 3 / 4
    const v = 1.5 + (0.75 - 1.5) * (1 - Math.exp(-4 / 40));
    expect(e.next({ x: 3, y: 0, t: 10 })).toBeCloseTo(1 - v / 3);
  });

  test('ゆっくり動かすほど強く、速く動かすほど弱い。範囲は 0.15〜1', () => {
    const run = (speed: number) => {
      const e = new PressureEstimator();
      let p = 0;
      for (let i = 0; i <= 100; i++) p = e.next({ x: i * 10 * speed, y: 0, t: i * 10 });
      return p;
    };
    expect(run(0)).toBeCloseTo(1);
    expect(run(0.3)).toBeCloseTo(0.9);
    expect(run(1.5)).toBeCloseTo(0.5);
    expect(run(10)).toBe(0.15);
  });
});

describe('太さと濃さ(docs/specs/brushes.md の「太さと濃さ」)', () => {
  test('太さ = lineWidth × (1 − sizePressure × (1 − c(P)))', () => {
    expect(brushSize(10, 0.5, 1, 1)).toBeCloseTo(5);
    expect(brushSize(10, 0.5, 0, 1)).toBeCloseTo(10);
    expect(brushSize(10, 0.5, 0.4, 1)).toBeCloseTo(8);
    // Gペンの筆圧の曲線 c(P) = P^1.4
    expect(brushSize(10, 0.5, 1, 1.4)).toBeCloseTo(10 * Math.pow(0.5, 1.4));
  });

  test('濃さ = opacity × (1 − opacityPressure × (1 − P))', () => {
    expect(brushOpacity(0.8, 1, 0.5)).toBeCloseTo(0.4);
    expect(brushOpacity(0.8, 0, 0.1)).toBeCloseTo(0.8);
    expect(brushOpacity(1, 0.5, 0)).toBeCloseTo(0.5);
  });

  test("傾きの度合い T' = (1 − altitude ÷ (π/2)) × tilt", () => {
    expect(tiltAmount(Math.PI / 2, 1)).toBe(0);
    expect(tiltAmount(0, 1)).toBe(1);
    expect(tiltAmount(Math.PI / 4, 0.5)).toBeCloseTo(0.25);
    expect(tiltAmount(0, 0)).toBe(0);
  });
});
