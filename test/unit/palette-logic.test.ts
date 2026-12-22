// Paint79Editor のパレットの判断ロジック(docs/specs/editor.md の「パレット」)
import { runInNewContext } from 'node:vm';
import { describe, expect, test } from 'vitest';
import {
  exceedsPaletteImageLimit,
  generatePaletteId,
  palettePixel,
  parseColorCode,
  PNG_HEADER_LENGTH,
  pngHeaderExceedsPaletteImageLimit,
  reconcileSelection,
  STANDARD_PALETTE_SIZE,
  standardPaletteChips,
  validateLibraryInput,
} from '../../src/editor/palette-logic';
import { concat, ihdr, makePng, SIGNATURE } from '../helpers/png';

describe('標準パレット', () => {
  const chips = standardPaletteChips();
  const at = (c: number, r: number) => chips.find((p) => p.x === 2 + 24 * c && p.y === 2 + 24 * r);

  test('288 × 144 ピクセルに、20 × 20 のチップを 12 列 × 6 行に並べる', () => {
    expect(STANDARD_PALETTE_SIZE).toEqual({ width: 288, height: 144 });
    expect(chips).toHaveLength(72);
    for (const chip of chips) {
      expect(chip.width).toBe(20);
      expect(chip.height).toBe(20);
    }
    expect(at(11, 5)).toBeDefined();
  });

  test.each([
    [0, 0, '#ffb3b3'], // 色相 0°、明度 85%
    [0, 2, '#ff0000'], // 色相 0°、明度 50%
    [4, 2, '#00ff00'], // 色相 120°、明度 50%
    [8, 3, '#0000b3'], // 色相 240°、明度 35%
    [0, 4, '#660000'], // 色相 0°、明度 20%
    [1, 2, '#ff8000'], // 色相 30°、明度 50%
    [0, 5, '#ffffff'],
    [1, 5, '#e8e8e8'],
    [11, 5, '#000000'],
  ])('列 %i・行 %i のチップの色は %s', (c, r, color) => {
    expect(at(c, r)?.color).toBe(color);
  });
});

describe('palettePixel()', () => {
  const rect = { left: 10, top: 20, width: 576, height: 288 };
  const image = { width: 288, height: 144 };

  test.each([
    [10, 20, { x: 0, y: 0 }],
    [11.9, 21.9, { x: 0, y: 0 }],
    [12, 22, { x: 1, y: 1 }],
    [585.9, 307.9, { x: 287, y: 143 }],
  ])('(%f, %f) は画像の %o のピクセル', (x, y, expected) => {
    expect(palettePixel({ x, y }, rect, image)).toEqual(expected);
  });

  test.each([
    [9.9, 20],
    [10, 19.9],
    [586, 20],
    [10, 308],
  ])('画像の外 (%f, %f) では null', (x, y) => {
    expect(palettePixel({ x, y }, rect, image)).toBeNull();
  });

  test('表示の大きさが 0 の場合は null', () => {
    expect(palettePixel({ x: 10, y: 20 }, { ...rect, width: 0 }, image)).toBeNull();
  });
});

describe('parseColorCode()', () => {
  test.each([
    ['#ff8800', '#ff8800'],
    ['#FF8800', '#ff8800'],
    ['ff8800', '#ff8800'],
    ['#f80', '#ff8800'],
    ['F80', '#ff8800'],
    ['  #abc  ', '#aabbcc'],
  ])('%s は %s', (text, expected) => {
    expect(parseColorCode(text)).toBe(expected);
  });

  test.each(['', '#', '#ff88', '#gg0000', '##fff', '#ff880000', 'red', '# fff'])(
    '%s は正しくない',
    (text) => {
      expect(parseColorCode(text)).toBeNull();
    },
  );
});

describe('generatePaletteId()', () => {
  test('8 バイトの乱数を 16 進数 16 桁(小文字)にする', () => {
    const fill = (bytes: Uint8Array<ArrayBuffer>) => {
      bytes.set([0x01, 0xab, 0x00, 0xff, 0x10, 0x9c, 0x7e, 0x02]);
      return bytes;
    };
    expect(generatePaletteId(fill)).toBe('01ab00ff109c7e02');
  });
});

describe('validateLibraryInput()', () => {
  test('Blob はライブラリとして受け付ける', () => {
    const blob = new Blob(['{}']);
    expect(validateLibraryInput(blob)).toEqual({ kind: 'blob', blob });
  });

  test('palettes の配列は、名前の前後の空白を除いて受け付ける', () => {
    const image = new Blob([]);
    expect(
      validateLibraryInput({
        palettes: [
          { name: ' ブランド色 ', image },
          { name: 'B', image: '/b.png' },
        ],
      }),
    ).toEqual({
      kind: 'input',
      items: [
        { name: 'ブランド色', image },
        { name: 'B', image: '/b.png' },
      ],
    });
  });

  test('空の配列も受け付ける', () => {
    expect(validateLibraryInput({ palettes: [] })).toEqual({ kind: 'input', items: [] });
  });

  test('palettes を省略した場合は、パレットなしとして受け付ける', () => {
    expect(validateLibraryInput({})).toEqual({ kind: 'input', items: [] });
    expect(validateLibraryInput({ palettes: undefined })).toEqual({ kind: 'input', items: [] });
  });

  test('プロトタイプが null のオブジェクトと、別の realm のオブジェクトリテラルも受け付ける', () => {
    const bare = Object.assign(Object.create(null) as object, { palettes: [] });
    expect(validateLibraryInput(bare)).toEqual({ kind: 'input', items: [] });
    // iframe 等の別の realm で作ったオブジェクトリテラルは、プロトタイプが別の Object.prototype になる
    const foreign: unknown = runInNewContext('({ palettes: [] })');
    expect(Object.getPrototypeOf(foreign)).not.toBe(Object.prototype);
    expect(validateLibraryInput(foreign)).toEqual({ kind: 'input', items: [] });
  });

  test('未知のプロパティは無視する', () => {
    expect(validateLibraryInput({ palettes: [], presets: [1] })).toEqual({
      kind: 'input',
      items: [],
    });
  });

  test.each([
    ['文字列', 'x'],
    ['null', null],
    ['undefined', undefined],
    // 配列を直接渡す形(以前の形)は受け付けない
    ['配列', []],
    // プレーンなオブジェクトでない値を、空の LibraryInput として受け付けない
    ['Promise', Promise.resolve(new Blob([]))],
    ['ArrayBuffer', new ArrayBuffer(1)],
    ['Uint8Array', new Uint8Array(1)],
    ['Map', new Map()],
    ['クラスのインスタンス', new (class Library {})()],
    ['palettes が null', { palettes: null }],
    ['palettes がオブジェクト', { palettes: {} }],
    ['palettes の要素が null', { palettes: [null] }],
    // map() 等は穴を飛ばすが、undefined の要素と同じく検証する
    ['palettes に穴がある', { palettes: new Array(1) }],
    [
      'palettes の途中に穴がある',
      {
        palettes: Object.assign([{ name: 'A', image: '/a.png' }], {
          2: { name: 'B', image: '/b.png' },
        }),
      },
    ],
    ['name が文字列でない', { palettes: [{ name: 1, image: '/a.png' }] }],
    ['image がない', { palettes: [{ name: 'A' }] }],
    ['image が数値', { palettes: [{ name: 'A', image: 1 }] }],
  ])('%s の場合は TypeError', (_, value) => {
    expect(() => validateLibraryInput(value)).toThrow(TypeError);
  });

  test('エラーメッセージは、引数の名前からのパスで示す', () => {
    expect(() => validateLibraryInput({ palettes: [{ name: 1, image: '' }] })).toThrow(
      'library.palettes[0].name',
    );
    expect(() => validateLibraryInput({ palettes: 1 }, 'x')).toThrow('x.palettes');
  });

  test('name が空の場合は RangeError', () => {
    expect(() => validateLibraryInput({ palettes: [{ name: '  ', image: '/a.png' }] })).toThrow(
      RangeError,
    );
  });

  test('palettes の要素は 31 個まで受け付け、超える場合は RangeError(標準パレットを補うと 32 個を超えるため)', () => {
    const list = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ name: `p${i}`, image: '/a.png' }));
    expect(validateLibraryInput({ palettes: list(31) })).toMatchObject({ kind: 'input' });
    expect(() => validateLibraryInput({ palettes: list(32) })).toThrow(RangeError);
  });
});

describe('reconcileSelection()', () => {
  test('選んでいたパレットが新しいライブラリにあれば、それを選ぶ', () => {
    expect(reconcileSelection('b', ['a', 'b', 'c'])).toBe('b');
  });

  test('新しいライブラリにない場合は、先頭を選ぶ', () => {
    expect(reconcileSelection('x', ['a', 'b'])).toBe('a');
    expect(reconcileSelection(null, ['a', 'b'])).toBe('a');
  });
});

describe('exceedsPaletteImageLimit()', () => {
  test.each([
    [2048, 2048, false],
    [2049, 1, true],
    [1, 2049, true],
  ])('%i × %i は上限を超える: %s', (w, h, expected) => {
    expect(exceedsPaletteImageLimit(w, h)).toBe(expected);
  });
});

describe('pngHeaderExceedsPaletteImageLimit()', () => {
  const head = (w: number, h: number) => concat(SIGNATURE, ihdr(w, h));

  test.each([
    [2048, 2048, false],
    [2049, 1, true],
    [1, 2049, true],
    [100000, 100000, true],
  ])('IHDR が %i × %i の PNG は上限を超える: %s', (w, h, expected) => {
    expect(pngHeaderExceedsPaletteImageLimit(head(w, h))).toBe(expected);
  });

  test('PNG_HEADER_LENGTH バイトだけで判定できる', () => {
    const png = makePng({ width: 2049, height: 1 });
    expect(pngHeaderExceedsPaletteImageLimit(png.subarray(0, PNG_HEADER_LENGTH))).toBe(true);
  });

  test('PNG でない場合と、IHDR が途中で切れている場合は false(デコードしてから判定する)', () => {
    expect(pngHeaderExceedsPaletteImageLimit(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(false);
    expect(pngHeaderExceedsPaletteImageLimit(head(4096, 4096).subarray(0, 30))).toBe(false);
  });
});
