// ライブラリのデータ形式(docs/specs/library-format.md)
import { describe, expect, test } from 'vitest';
import {
  bytesToDataUrl,
  decodeDataUrl,
  LIBRARY_MAX_BYTES,
  LIBRARY_MAX_PALETTES,
  LibraryError,
  parseLibrary,
  serializeLibrary,
  utf8ByteLength,
  type PaletteEntry,
} from '../../src/format/library';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const set = (palettes: unknown, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ format: 'paint79-library', version: 1, palettes, ...extra });
/** 読み込んだライブラリのパレット */
const palettesOf = (text: string) => parseLibrary(text).palettes;
const standard: PaletteEntry = { id: 'standard', standard: true, name: null, image: null };

describe('parseLibrary()', () => {
  test('標準パレットと名前付きのパレットを読み込む', () => {
    const text = set([
      { id: 'standard', standard: true, image: null },
      { id: 'a1', name: 'ブランド色', image: PNG },
    ]);
    expect(palettesOf(text)).toEqual([
      standard,
      { id: 'a1', standard: false, name: 'ブランド色', image: PNG },
    ]);
  });

  test('編集した標準パレットの画像を読み込む', () => {
    expect(palettesOf(set([{ id: 's', standard: true, image: PNG }]))).toEqual([
      { id: 's', standard: true, name: null, image: PNG },
    ]);
  });

  test('標準パレットの name は無視する', () => {
    expect(palettesOf(set([{ id: 's', standard: true, name: 'x', image: null }]))).toEqual([
      { id: 's', standard: true, name: null, image: null },
    ]);
  });

  test('標準パレットがない場合は、先頭に未編集の標準パレットを補う', () => {
    expect(palettesOf(set([{ id: 'a1', name: 'A', image: PNG }]))).toEqual([
      standard,
      { id: 'a1', standard: false, name: 'A', image: PNG },
    ]);
  });

  test('標準パレットがない場合に補う id は、既存の id と重ならない', () => {
    const result = palettesOf(set([{ id: 'standard', name: 'A', image: PNG }]));
    expect(result[0]!.standard).toBe(true);
    expect(result[0]!.id).not.toBe('standard');
    expect(new Set(result.map((p) => p.id)).size).toBe(2);
  });

  test('先頭以外にある標準パレットは、先頭に移す', () => {
    const result = palettesOf(
      set([
        { id: 'a1', name: 'A', image: PNG },
        { id: 'standard', standard: true, image: null },
      ]),
    );
    expect(result.map((p) => p.id)).toEqual(['standard', 'a1']);
  });

  test('palettes の要素の未知のプロパティは無視する', () => {
    const result = palettesOf(
      set([{ id: 'a1', name: 'A', image: PNG, extra: 1 }], { future: true }),
    );
    expect(result[1]).toEqual({ id: 'a1', standard: false, name: 'A', image: PNG });
  });

  test('トップレベルの未知のプロパティは、値のまま extras に入れる', () => {
    const presets = [{ tool: 'pencil', color: '#ff0000', lineWidth: 3, nested: { a: [1, null] } }];
    const { extras } = parseLibrary(set([], { presets, flag: false, note: null }));
    expect(extras).toEqual({ presets, flag: false, note: null });
  });

  test('未知のプロパティがない場合、extras は空のオブジェクト', () => {
    expect(parseLibrary(set([])).extras).toEqual({});
  });

  test('解析した値を JSON として書き出せない場合(未知のプロパティの入れ子が深すぎる場合)は LibraryError を投げる', () => {
    // JSON.parse は解析できるが、JSON.stringify はスタックが尽きて書き出せない深さ
    const depth = 100_000;
    const text = set([], { deep: 0 }).replace('0', '['.repeat(depth) + ']'.repeat(depth));
    expect(() => JSON.parse(text)).not.toThrow();
    expect(() => parseLibrary(text)).toThrow(LibraryError);
  });

  test('旧形式(paint79-palettes)は LibraryError を投げる', () => {
    const text = JSON.stringify({ format: 'paint79-palettes', version: 1, palettes: [] });
    expect(() => parseLibrary(text)).toThrow(LibraryError);
  });

  test('data URL でない文字列の image も、そのまま読み込む(画像の判定は呼び出し側が行う)', () => {
    expect(palettesOf(set([{ id: 'a1', name: 'A', image: 'x' }]))[1]!.image).toBe('x');
  });

  test.each([
    ['JSON でない', '{'],
    ['最上位がオブジェクトでない', '[]'],
    ['format が違う', JSON.stringify({ format: 'x', version: 1, palettes: [] })],
    [
      'version が正の整数でない',
      JSON.stringify({ format: 'paint79-library', version: 1.5, palettes: [] }),
    ],
    ['version が 0', JSON.stringify({ format: 'paint79-library', version: 0, palettes: [] })],
    ['新しい version', JSON.stringify({ format: 'paint79-library', version: 2, palettes: [] })],
    [
      'palettes が配列でない',
      JSON.stringify({ format: 'paint79-library', version: 1, palettes: {} }),
    ],
    ['要素がオブジェクトでない', set([1])],
    ['id がない', set([{ name: 'A', image: PNG }])],
    ['id が空', set([{ id: '', name: 'A', image: PNG }])],
    [
      'id が重複',
      set([
        { id: 'a', name: 'A', image: PNG },
        { id: 'a', name: 'B', image: PNG },
      ]),
    ],
    ['name がない', set([{ id: 'a', image: PNG }])],
    ['name が空', set([{ id: 'a', name: ' ', image: PNG }])],
    ['image が数値', set([{ id: 'a', name: 'A', image: 1 }])],
    ['標準パレット以外の image が null', set([{ id: 'a', name: 'A', image: null }])],
    ['standard が真偽値でない', set([{ id: 'a', standard: 1, image: null }])],
    [
      '標準パレットが 2 つ',
      set([
        { id: 'a', standard: true, image: null },
        { id: 'b', standard: true, image: null },
      ]),
    ],
  ])('%s: LibraryError を投げる', (_, text) => {
    expect(() => palettesOf(text)).toThrow(LibraryError);
  });

  test('パレットの個数が、標準パレットを含めて 32 個までなら読み込む', () => {
    expect(LIBRARY_MAX_PALETTES).toBe(32);
    const rest = Array.from({ length: 31 }, (_, i) => ({ id: `p${i}`, name: `p${i}`, image: PNG }));
    expect(
      palettesOf(set([{ id: 'standard', standard: true, image: null }, ...rest])),
    ).toHaveLength(32);
    // 標準パレットを補って 32 個になる場合も読み込む
    expect(palettesOf(set(rest))).toHaveLength(32);
  });

  test('パレットの個数が、標準パレットを補った後で 32 個を超える場合は LibraryError', () => {
    const rest = Array.from({ length: 32 }, (_, i) => ({ id: `p${i}`, name: `p${i}`, image: PNG }));
    expect(() => palettesOf(set(rest))).toThrow(LibraryError);
    expect(() =>
      palettesOf(set([{ id: 'standard', standard: true, image: null }, ...rest])),
    ).toThrow(LibraryError);
  });

  test('ライブラリの大きさが UTF-8 で 16 MiB までなら読み込み、超える場合は LibraryError', () => {
    expect(LIBRARY_MAX_BYTES).toBe(16 * 1024 * 1024);
    // 読み込めないパレットの image(data URL でない文字列)で、ライブラリの大きさを調整する
    const sized = (bytes: number, char = 'x') => {
      const base = set([{ id: 'a', name: 'あ', image: '' }]);
      const room = bytes - utf8ByteLength(base);
      return set([{ id: 'a', name: 'あ', image: char.repeat(room / utf8ByteLength(char)) }]);
    };
    expect(utf8ByteLength(sized(LIBRARY_MAX_BYTES))).toBe(LIBRARY_MAX_BYTES);
    expect(palettesOf(sized(LIBRARY_MAX_BYTES))).toHaveLength(2);
    expect(() => palettesOf(sized(LIBRARY_MAX_BYTES + 1))).toThrow(LibraryError);
    // トップレベルの未知のプロパティも、大きさに含める
    const withExtra = (bytes: number) => {
      const base = set([], { future: '' });
      return set([], { future: 'x'.repeat(bytes - utf8ByteLength(base)) });
    };
    expect(parseLibrary(withExtra(LIBRARY_MAX_BYTES)).palettes).toHaveLength(1);
    expect(() => parseLibrary(withExtra(LIBRARY_MAX_BYTES + 1))).toThrow(LibraryError);
    // 文字数ではなく、UTF-8 のバイト数で数える(1 文字 4 バイトの文字で、文字数は上限の半分)
    expect(() => palettesOf(sized(LIBRARY_MAX_BYTES + 4, '😀'))).toThrow(LibraryError);
  });

  test('新しい version の場合は、そのことがわかるエラーにする', () => {
    const text = JSON.stringify({ format: 'paint79-library', version: 2, palettes: [] });
    expect(() => palettesOf(text)).toThrow(/version/);
  });
});

describe('utf8ByteLength()', () => {
  test('文字列を UTF-8 にしたときのバイト数を返す', () => {
    expect(utf8ByteLength('')).toBe(0);
    expect(utf8ByteLength('a')).toBe(1);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('あ')).toBe(3);
    expect(utf8ByteLength('😀')).toBe(4);
    expect(utf8ByteLength('aあ😀')).toBe(new TextEncoder().encode('aあ😀').length);
  });

  test('対になっていないサロゲートは、置き換え文字(3 バイト)として数える', () => {
    expect(utf8ByteLength('\ud800')).toBe(3);
    expect(utf8ByteLength('\udc00a')).toBe(4);
  });
});

describe('serializeLibrary()', () => {
  test('形式・バージョン・パレットを書き出す。標準パレットには name を書かない', () => {
    const text = serializeLibrary([standard, { id: 'a1', standard: false, name: 'A', image: PNG }]);
    expect(JSON.parse(text)).toEqual({
      format: 'paint79-library',
      version: 1,
      palettes: [
        { id: 'standard', standard: true, image: null },
        { id: 'a1', name: 'A', image: PNG },
      ],
    });
  });

  test('extras を、format・version・palettes の後に値のまま書き出す', () => {
    const extras = { presets: [{ tool: 'gpen', color: '#000000' }], flag: true };
    const text = serializeLibrary([standard], extras);
    expect(Object.keys(JSON.parse(text))).toEqual([
      'format',
      'version',
      'palettes',
      'presets',
      'flag',
    ]);
    expect(JSON.parse(text)).toMatchObject(extras);
  });

  test('extras の format・version・palettes は書き出さない(既知のプロパティを上書きしない)', () => {
    const text = serializeLibrary([standard], { format: 'x', version: 9, palettes: [], a: 1 });
    expect(JSON.parse(text)).toEqual({
      format: 'paint79-library',
      version: 1,
      palettes: [{ id: 'standard', standard: true, image: null }],
      a: 1,
    });
  });

  test('読み込んで書き出すと、トップレベルの未知のプロパティが等価なまま残る', () => {
    const original = set([{ id: 'a1', name: 'A', image: PNG }], {
      presets: [{ tool: 'pencil', settings: { grain: 0.5 } }],
      future: { deep: [1, 'two', { three: 3 }] },
    });
    const { palettes, extras } = parseLibrary(original);
    const written = JSON.parse(serializeLibrary(palettes, extras));
    const expected = JSON.parse(original);
    expected.palettes.unshift({ id: 'standard', standard: true, image: null });
    expect(written).toEqual(expected);
  });

  test('__proto__ という名前の未知のプロパティも、値のまま残る', () => {
    const original = '{"format":"paint79-library","version":1,"palettes":[],"__proto__":{"a":1}}';
    const { palettes, extras } = parseLibrary(original);
    expect(Object.keys(extras)).toEqual(['__proto__']);
    expect(JSON.parse(serializeLibrary(palettes, extras))).toEqual(
      JSON.parse(
        '{"format":"paint79-library","version":1,"palettes":[{"id":"standard","standard":true,"image":null}],"__proto__":{"a":1}}',
      ),
    );
  });

  test('書き出したものを読み込むと、元に戻る', () => {
    const entries: PaletteEntry[] = [
      { id: 'standard', standard: true, name: null, image: PNG },
      { id: 'a1', standard: false, name: 'A', image: PNG },
      { id: 'b2', standard: false, name: 'B', image: 'broken' },
    ];
    expect(palettesOf(serializeLibrary(entries))).toEqual(entries);
  });
});

describe('data URL', () => {
  test('バイト列を data URL にし、元に戻せる', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 255, 137, 80, 78, 71]);
    const url = bytesToDataUrl(bytes, 'image/png');
    expect(url).toBe('data:image/png;base64,AAEC+v+JUE5H');
    expect(decodeDataUrl(url)).toEqual({ mime: 'image/png', bytes });
  });

  test('大きなバイト列も変換できる', () => {
    const bytes = new Uint8Array(300_000).map((_, i) => i % 256);
    expect(decodeDataUrl(bytesToDataUrl(bytes, 'image/png'))?.bytes).toEqual(bytes);
  });

  test('base64 の data URL も、パーセントエンコードを解いてからデコードする(ブラウザと同じ)', () => {
    // "AQI=" は [1, 2]。パディングの = を %3D、+ を %2B と書いたもの
    expect(decodeDataUrl('data:image/png;base64,AQI%3D')).toEqual({
      mime: 'image/png',
      bytes: new Uint8Array([1, 2]),
    });
    expect(decodeDataUrl('data:image/png;base64,%2B%2F8%3D')?.bytes).toEqual(
      new Uint8Array([0xfb, 0xff]),
    );
  });

  test('base64 でない data URL は、パーセントエンコードを解く', () => {
    expect(decodeDataUrl('data:text/plain,a%20b')).toEqual({
      mime: 'text/plain',
      bytes: new Uint8Array([97, 32, 98]),
    });
  });

  test('パーセントエンコードは、UTF-8 でないバイトも解く', () => {
    expect(decodeDataUrl('data:application/octet-stream,%FF%00z')?.bytes).toEqual(
      new Uint8Array([255, 0, 122]),
    );
  });

  test.each(['', 'http://example.com/a.png', 'data:image/png;base64,@@@', 'data:image/png'])(
    '%s は data URL として解釈できない',
    (text) => {
      expect(decodeDataUrl(text)).toBeNull();
    },
  );
});
