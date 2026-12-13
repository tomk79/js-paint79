import { describe, expect, test } from 'vitest';
import { pickedColor, pickedPixel } from '../../src/input/eyedropper';

// docs/specs/api.md の「スポイト」
describe('pickedColor', () => {
  test('ピクセルの色を、#rrggbb 形式(小文字)で返す', () => {
    expect(pickedColor([255, 0, 0, 255])).toBe('#ff0000');
    expect(pickedColor([18, 52, 171, 255])).toBe('#1234ab');
    expect(pickedColor([0, 0, 0, 255])).toBe('#000000');
  });

  test('完全に透明なピクセルでは null(描画色を変更しない)', () => {
    expect(pickedColor([0, 0, 0, 0])).toBeNull();
    expect(pickedColor([255, 0, 0, 0])).toBeNull();
  });

  test('半透明のピクセルでは、透明度を除いた色を返す', () => {
    expect(pickedColor([0, 128, 255, 1])).toBe('#0080ff');
    expect(pickedColor([0, 128, 255, 128])).toBe('#0080ff');
  });
});

describe('pickedPixel', () => {
  const canvas = { width: 100, height: 50 };

  test('ポインターの位置を含むピクセルの座標(切り捨て)を返す', () => {
    expect(pickedPixel({ x: 10.7, y: 20.2 }, canvas)).toEqual({ x: 10, y: 20 });
    expect(pickedPixel({ x: 0, y: 0 }, canvas)).toEqual({ x: 0, y: 0 });
    expect(pickedPixel({ x: 99.99, y: 49.99 }, canvas)).toEqual({ x: 99, y: 49 });
  });

  test('キャンバスの外の位置では null(描画色を変更しない)', () => {
    expect(pickedPixel({ x: -0.5, y: 10 }, canvas)).toBeNull();
    expect(pickedPixel({ x: 10, y: -1 }, canvas)).toBeNull();
    expect(pickedPixel({ x: 100, y: 10 }, canvas)).toBeNull();
    expect(pickedPixel({ x: 10, y: 50 }, canvas)).toBeNull();
    expect(pickedPixel({ x: NaN, y: 10 }, canvas)).toBeNull();
  });
});
