import { describe, expect, test } from 'vitest';
import { StrokeInput, type RawSample } from '../../src/brush/stroke-input';

const sample = (x: number, t: number, extra: Partial<RawSample> = {}): RawSample => ({
  x,
  y: 0,
  cx: x,
  cy: 0,
  t,
  pressure: null,
  tilt: null,
  ...extra,
});

describe('StrokeInput(入力をブラシの点に変換する。docs/specs/brushes.md の「入力」)', () => {
  test('筆圧があれば 0〜1 に切り詰めて使い、なければ速さから推定する', () => {
    const pen = new StrokeInput({ smoothing: 0, tilt: 1 });
    expect(pen.push(sample(0, 0, { pressure: 0.3 })).p).toBe(0.3);
    expect(pen.push(sample(10, 10, { pressure: 1.5 })).p).toBe(1);
    const mouse = new StrokeInput({ smoothing: 0, tilt: 1 });
    // 書き始めは速さ 1.5 として推定する
    expect(mouse.push(sample(0, 0)).p).toBeCloseTo(0.5);
  });

  test("ペンの傾きから T' と向きを求める", () => {
    const s = new StrokeInput({ smoothing: 0, tilt: 0.5 });
    const p = s.push(sample(0, 0, { pressure: 1, tilt: { altitude: 0, azimuth: 2 } }));
    expect(p.tilt).toBeCloseTo(0.5);
    expect(p.angle).toBe(2);
  });

  test("傾きの情報がなければ、T' は 0、向きは動かしている向き", () => {
    const s = new StrokeInput({ smoothing: 0, tilt: 1 });
    s.push(sample(0, 0));
    const p = s.push({ ...sample(0, 10), y: 10, cy: 10 });
    expect(p.tilt).toBe(0);
    expect(p.angle).toBeCloseTo(Math.PI / 2);
  });

  test('手ブレ補正を適用する', () => {
    const s = new StrokeInput({ smoothing: 0.5, tilt: 1 });
    s.push(sample(0, 0));
    expect(s.push(sample(10, 40)).x).toBeCloseTo(10 * (1 - Math.exp(-1)));
  });

  test('finish() は離した位置まで追いつき、筆圧は直前の点の値を使う', () => {
    const s = new StrokeInput({ smoothing: 1, tilt: 1 });
    s.push(sample(0, 0, { pressure: 0.7 }));
    s.push(sample(50, 10, { pressure: 0.6 }));
    const p = s.finish(sample(60, 20, { pressure: 0 }));
    expect(p).toMatchObject({ x: 60, y: 0, p: 0.6 });
  });
});
