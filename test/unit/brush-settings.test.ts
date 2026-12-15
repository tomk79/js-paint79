import { describe, expect, test } from 'vitest';
import {
  defaultBrushSettings,
  normalizeBrushSettingsOption,
  validateBrushSettings,
  validateBrushTool,
} from '../../src/brush/settings';

describe('defaultBrushSettings', () => {
  test('各ブラシの既定値は docs/specs/brushes.md の「ブラシの設定」の表のとおり', () => {
    expect(defaultBrushSettings('pencil')).toEqual({
      opacity: 0.9,
      sizePressure: 0.3,
      opacityPressure: 0.6,
      smoothing: 0.1,
      grain: 0.85,
      tilt: 0.8,
    });
    expect(defaultBrushSettings('gpen')).toEqual({
      opacity: 1,
      sizePressure: 1,
      opacityPressure: 0,
      smoothing: 0.3,
      taperStart: 20,
      taperEnd: 30,
    });
    expect(defaultBrushSettings('watercolor')).toEqual({
      opacity: 0.6,
      sizePressure: 0.7,
      opacityPressure: 0.3,
      smoothing: 0.2,
      water: 0.6,
      mixing: 0.5,
      edge: 0.5,
      granulation: 0.4,
      tilt: 0.7,
    });
  });

  test('呼び出すたびに新しいオブジェクトを返す', () => {
    const a = defaultBrushSettings('pencil');
    a.opacity = 0;
    expect(defaultBrushSettings('pencil').opacity).toBe(0.9);
  });
});

describe('validateBrushTool', () => {
  test('ブラシの名前を受け付ける', () => {
    expect(validateBrushTool('pencil')).toBe('pencil');
    expect(validateBrushTool('gpen')).toBe('gpen');
    expect(validateBrushTool('watercolor')).toBe('watercolor');
  });

  test('文字列でなければ TypeError、ブラシでない文字列は RangeError', () => {
    expect(() => validateBrushTool(1)).toThrow(TypeError);
    expect(() => validateBrushTool(undefined)).toThrow(TypeError);
    expect(() => validateBrushTool('pen')).toThrow(RangeError);
    expect(() => validateBrushTool('eraser')).toThrow(RangeError);
  });
});

describe('validateBrushSettings', () => {
  test('そのブラシの項目だけを受け付け、指定された項目だけを返す', () => {
    expect(validateBrushSettings('pencil', { grain: 0.2, opacity: 1 })).toEqual({
      grain: 0.2,
      opacity: 1,
    });
    expect(validateBrushSettings('gpen', { taperStart: 0, taperEnd: 500.5 })).toEqual({
      taperStart: 0,
      taperEnd: 500.5,
    });
    expect(validateBrushSettings('watercolor', {})).toEqual({});
  });

  test('オブジェクトでなければ TypeError', () => {
    expect(() => validateBrushSettings('pencil', null)).toThrow(TypeError);
    expect(() => validateBrushSettings('pencil', 1)).toThrow(TypeError);
    expect(() => validateBrushSettings('pencil', [])).toThrow(TypeError);
  });

  test('そのブラシにない項目は TypeError', () => {
    expect(() => validateBrushSettings('gpen', { grain: 0.5 })).toThrow(TypeError);
    expect(() => validateBrushSettings('pencil', { water: 0.5 })).toThrow(TypeError);
    expect(() => validateBrushSettings('watercolor', { size: 1 })).toThrow(TypeError);
  });

  test('値が数値でなければ TypeError', () => {
    expect(() => validateBrushSettings('pencil', { opacity: '1' })).toThrow(TypeError);
    expect(() => validateBrushSettings('pencil', { opacity: undefined })).toThrow(TypeError);
  });

  test('範囲外の値は RangeError', () => {
    for (const v of [-0.01, 1.01, NaN, Infinity]) {
      expect(() => validateBrushSettings('watercolor', { water: v })).toThrow(RangeError);
    }
    for (const v of [-1, NaN, Infinity]) {
      expect(() => validateBrushSettings('gpen', { taperEnd: v })).toThrow(RangeError);
    }
    expect(validateBrushSettings('pencil', { tilt: 0 })).toEqual({ tilt: 0 });
    expect(validateBrushSettings('pencil', { tilt: 1 })).toEqual({ tilt: 1 });
  });
});

describe('normalizeBrushSettingsOption', () => {
  test('省略した場合は、すべてのブラシを既定値にする', () => {
    const all = {
      pencil: defaultBrushSettings('pencil'),
      gpen: defaultBrushSettings('gpen'),
      watercolor: defaultBrushSettings('watercolor'),
    };
    expect(normalizeBrushSettingsOption(undefined)).toEqual(all);
    expect(normalizeBrushSettingsOption({})).toEqual(all);
  });

  test('指定した項目だけを既定値から変更する', () => {
    const r = normalizeBrushSettingsOption({ gpen: { taperEnd: 80 }, watercolor: { water: 1 } });
    expect(r.gpen).toEqual({ ...defaultBrushSettings('gpen'), taperEnd: 80 });
    expect(r.watercolor).toEqual({ ...defaultBrushSettings('watercolor'), water: 1 });
    expect(r.pencil).toEqual(defaultBrushSettings('pencil'));
  });

  test('オブジェクトでない場合と、ブラシでないキーは TypeError。各ブラシの値は validateBrushSettings で検証する', () => {
    expect(() => normalizeBrushSettingsOption(1)).toThrow(TypeError);
    expect(() => normalizeBrushSettingsOption({ pen: {} })).toThrow(TypeError);
    expect(() => normalizeBrushSettingsOption({ pencil: 1 })).toThrow(TypeError);
    expect(() => normalizeBrushSettingsOption({ pencil: { opacity: 2 } })).toThrow(RangeError);
  });
});
