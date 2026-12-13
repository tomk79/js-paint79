// パレットの一式のデータ形式(docs/specs/palette-format.md)
import { describe, expect, test } from 'vitest';
import {
  bytesToDataUrl,
  decodeDataUrl,
  PaletteSetError,
  parsePaletteSet,
  serializePaletteSet,
  type PaletteEntry,
} from '../../src/format/palette-set';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const set = (palettes: unknown, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ format: 'paint79-palettes', version: 1, palettes, ...extra });
const standard: PaletteEntry = { id: 'standard', standard: true, name: null, image: null };

describe('parsePaletteSet()', () => {
  test('標準パレットと名前付きのパレットを読み込む', () => {
    const text = set([
      { id: 'standard', standard: true, image: null },
      { id: 'a1', name: 'ブランド色', image: PNG },
    ]);
    expect(parsePaletteSet(text)).toEqual([
      standard,
      { id: 'a1', standard: false, name: 'ブランド色', image: PNG },
    ]);
  });

  test('編集した標準パレットの画像を読み込む', () => {
    expect(parsePaletteSet(set([{ id: 's', standard: true, image: PNG }]))).toEqual([
      { id: 's', standard: true, name: null, image: PNG },
    ]);
  });

  test('標準パレットの name は無視する', () => {
    expect(parsePaletteSet(set([{ id: 's', standard: true, name: 'x', image: null }]))).toEqual([
      { id: 's', standard: true, name: null, image: null },
    ]);
  });

  test('標準パレットがない場合は、先頭に未編集の標準パレットを補う', () => {
    expect(parsePaletteSet(set([{ id: 'a1', name: 'A', image: PNG }]))).toEqual([
      standard,
      { id: 'a1', standard: false, name: 'A', image: PNG },
    ]);
  });

  test('標準パレットがない場合に補う id は、既存の id と重ならない', () => {
    const result = parsePaletteSet(set([{ id: 'standard', name: 'A', image: PNG }]));
    expect(result[0]!.standard).toBe(true);
    expect(result[0]!.id).not.toBe('standard');
    expect(new Set(result.map((p) => p.id)).size).toBe(2);
  });

  test('先頭以外にある標準パレットは、先頭に移す', () => {
    const result = parsePaletteSet(
      set([
        { id: 'a1', name: 'A', image: PNG },
        { id: 'standard', standard: true, image: null },
      ]),
    );
    expect(result.map((p) => p.id)).toEqual(['standard', 'a1']);
  });

  test('未知のプロパティは無視する', () => {
    const result = parsePaletteSet(
      set([{ id: 'a1', name: 'A', image: PNG, extra: 1 }], { future: true }),
    );
    expect(result[1]).toEqual({ id: 'a1', standard: false, name: 'A', image: PNG });
  });

  test('data URL でない文字列の image も、そのまま読み込む(画像の判定は呼び出し側が行う)', () => {
    expect(parsePaletteSet(set([{ id: 'a1', name: 'A', image: 'x' }]))[1]!.image).toBe('x');
  });

  test.each([
    ['JSON でない', '{'],
    ['最上位がオブジェクトでない', '[]'],
    ['format が違う', JSON.stringify({ format: 'x', version: 1, palettes: [] })],
    [
      'version が正の整数でない',
      JSON.stringify({ format: 'paint79-palettes', version: 1.5, palettes: [] }),
    ],
    ['version が 0', JSON.stringify({ format: 'paint79-palettes', version: 0, palettes: [] })],
    ['新しい version', JSON.stringify({ format: 'paint79-palettes', version: 2, palettes: [] })],
    [
      'palettes が配列でない',
      JSON.stringify({ format: 'paint79-palettes', version: 1, palettes: {} }),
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
  ])('%s: PaletteSetError を投げる', (_, text) => {
    expect(() => parsePaletteSet(text)).toThrow(PaletteSetError);
  });

  test('新しい version の場合は、そのことがわかるエラーにする', () => {
    const text = JSON.stringify({ format: 'paint79-palettes', version: 2, palettes: [] });
    expect(() => parsePaletteSet(text)).toThrow(/version/);
  });
});

describe('serializePaletteSet()', () => {
  test('形式・バージョン・パレットを書き出す。標準パレットには name を書かない', () => {
    const text = serializePaletteSet([
      standard,
      { id: 'a1', standard: false, name: 'A', image: PNG },
    ]);
    expect(JSON.parse(text)).toEqual({
      format: 'paint79-palettes',
      version: 1,
      palettes: [
        { id: 'standard', standard: true, image: null },
        { id: 'a1', name: 'A', image: PNG },
      ],
    });
  });

  test('書き出したものを読み込むと、元に戻る', () => {
    const entries: PaletteEntry[] = [
      { id: 'standard', standard: true, name: null, image: PNG },
      { id: 'a1', standard: false, name: 'A', image: PNG },
      { id: 'b2', standard: false, name: 'B', image: 'broken' },
    ];
    expect(parsePaletteSet(serializePaletteSet(entries))).toEqual(entries);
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
