// キャンバスサイズの変更(docs/specs/api.md の「キャンバスサイズの変更(resize())」)
import { describe, expect, test } from 'vitest';
import { anchorOffset, normalizeResizeOptions, RESIZE_ANCHORS } from '../../src/model/resize';

describe('normalizeResizeOptions', () => {
  test('省略した場合の既定値は canvas / center / smooth', () => {
    const defaults = { mode: 'canvas', anchor: 'center', interpolation: 'smooth' };
    expect(normalizeResizeOptions(undefined)).toEqual(defaults);
    expect(normalizeResizeOptions({})).toEqual(defaults);
  });

  test('指定した値を使う', () => {
    expect(
      normalizeResizeOptions({ mode: 'scale', anchor: 'bottom-right', interpolation: 'nearest' }),
    ).toEqual({ mode: 'scale', anchor: 'bottom-right', interpolation: 'nearest' });
  });

  test('基準点は 9 方向', () => {
    expect(RESIZE_ANCHORS).toEqual([
      'top-left',
      'top',
      'top-right',
      'left',
      'center',
      'right',
      'bottom-left',
      'bottom',
      'bottom-right',
    ]);
  });

  test('options がオブジェクトでない、または型が誤っていれば TypeError', () => {
    for (const o of [null, 'scale', 1, [], { mode: 1 }, { anchor: true }, { interpolation: {} }]) {
      expect(() => normalizeResizeOptions(o), JSON.stringify(o)).toThrow(TypeError);
    }
  });

  test('値が定義外なら RangeError', () => {
    for (const o of [{ mode: 'crop' }, { anchor: 'middle' }, { interpolation: 'bicubic' }]) {
      expect(() => normalizeResizeOptions(o), JSON.stringify(o)).toThrow(RangeError);
    }
  });
});

describe('anchorOffset', () => {
  test('左上基準ではずらさない', () => {
    expect(anchorOffset({ width: 10, height: 10 }, { width: 20, height: 30 }, 'top-left')).toEqual({
      x: 0,
      y: 0,
    });
  });

  test('右下基準では、差の分だけずらす(縮小では負)', () => {
    expect(
      anchorOffset({ width: 10, height: 10 }, { width: 20, height: 30 }, 'bottom-right'),
    ).toEqual({ x: 10, y: 20 });
    expect(
      anchorOffset({ width: 30, height: 30 }, { width: 20, height: 10 }, 'bottom-right'),
    ).toEqual({ x: -10, y: -20 });
  });

  test('中央基準では floor(差 × 0.5)', () => {
    expect(anchorOffset({ width: 10, height: 10 }, { width: 21, height: 30 }, 'center')).toEqual({
      x: 5,
      y: 10,
    });
    // 奇数の差で縮小する場合は、切り捨て(左上側を 1 ピクセル多く切る)
    expect(anchorOffset({ width: 11, height: 10 }, { width: 8, height: 10 }, 'center')).toEqual({
      x: -2,
      y: 0,
    });
  });

  test('辺の中央の基準点は、その方向だけ中央にする', () => {
    const from = { width: 10, height: 10 };
    const to = { width: 20, height: 20 };
    expect(anchorOffset(from, to, 'top')).toEqual({ x: 5, y: 0 });
    expect(anchorOffset(from, to, 'bottom')).toEqual({ x: 5, y: 10 });
    expect(anchorOffset(from, to, 'left')).toEqual({ x: 0, y: 5 });
    expect(anchorOffset(from, to, 'right')).toEqual({ x: 10, y: 5 });
    expect(anchorOffset(from, to, 'top-right')).toEqual({ x: 10, y: 0 });
    expect(anchorOffset(from, to, 'bottom-left')).toEqual({ x: 0, y: 10 });
  });
});
