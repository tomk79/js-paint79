// 過去の形式バージョンで書き出した Paint79 PNG を読み込めることの確認(AGENTS.md の「データ形式の互換性」)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { extractPaint79Data, hasPaint79Data } from '../../src/format/paint79-chunk';
import { decodeDataUrl, parseLibrary, serializeLibrary } from '../../src/format/library';
import { hasUnsafeToCopyPrivateChunk, readChunks, readImageSize } from '../../src/format/png';

describe('形式バージョン 1(test/fixtures/paint79-v1.png)', () => {
  const bytes = new Uint8Array(readFileSync(join(__dirname, '../fixtures/paint79-v1.png')));

  test('レイヤー情報を復元できる', () => {
    const result = extractPaint79Data(bytes);
    expect(result.status).toBe('restored');
    if (result.status !== 'restored') return;
    const { layers, ...rest } = result.data;
    expect(rest).toMatchObject({ width: 120, height: 80, pixelRatio: 1, background: '#ffffff' });
    expect(layers.map((l) => [l.name, l.visible, l.opacity, l.blendMode])).toEqual([
      ['背景', true, 1, 'normal'],
      ['線画', true, 0.5, 'multiply'],
      ['非表示', false, 1, 'normal'],
    ]);
    expect(result.data.activeLayerId).toBe(layers[1]!.id);
    // 各レイヤー画像は PNG
    for (const l of layers) expect(readChunks(l.image)[0]!.type).toBe('IHDR');
  });

  test('Paint79 のデータを含み、「変更してはいけない PNG」と判定される', () => {
    expect(hasPaint79Data(bytes)).toBe(true);
    expect(hasUnsafeToCopyPrivateChunk(bytes)).toBe(true);
  });
});

describe('形式バージョン 1、pixelRatio 2 で書き出したもの(test/fixtures/paint79-v1-pr2.png)', () => {
  const bytes = new Uint8Array(readFileSync(join(__dirname, '../fixtures/paint79-v1-pr2.png')));

  test('レイヤー情報を復元できる', () => {
    const result = extractPaint79Data(bytes);
    expect(result.status).toBe('restored');
    if (result.status !== 'restored') return;
    const { layers, ...rest } = result.data;
    expect(rest).toMatchObject({ width: 60, height: 40, pixelRatio: 2, background: '#ffffff' });
    expect(layers.map((l) => [l.name, l.visible, l.opacity, l.blendMode])).toEqual([
      ['背景', true, 1, 'normal'],
      ['線画', true, 0.5, 'multiply'],
      ['非表示', false, 1, 'normal'],
    ]);
    expect(result.data.activeLayerId).toBe(layers[1]!.id);
    // キャンバスサイズは完成イメージのピクセルサイズ(拡大・縮小しない)
    expect(result.size).toEqual({ width: 120, height: 80 });
    // 完成イメージ・各レイヤー画像は 120 × 80(ヘッダーの大きさ × pixelRatio)
    expect(readImageSize(bytes)).toEqual({ width: 120, height: 80 });
    for (const l of layers) expect(readImageSize(l.image)).toEqual({ width: 120, height: 80 });
  });

  test('Paint79 のデータを含み、「変更してはいけない PNG」と判定される', () => {
    expect(hasPaint79Data(bytes)).toBe(true);
    expect(hasUnsafeToCopyPrivateChunk(bytes)).toBe(true);
  });
});

// ライブラリ(docs/specs/library-format.md)の形式バージョン 1。
// scripts/generate-fixture-library-v1.mjs で、実際のエディタが librarychange で渡したものを保存した
describe('ライブラリの形式バージョン 1(test/fixtures/library-v1.json)', () => {
  const text = readFileSync(join(__dirname, '../fixtures/library-v1.json'), 'utf8');

  test('標準パレット、LibraryInput で渡したパレット、利用者が作ったパレットを読み込める', () => {
    const { palettes: entries, extras } = parseLibrary(text);
    expect(extras).toEqual({});
    expect(entries.map((e) => [e.id, e.standard, e.name])).toEqual([
      ['standard', true, null],
      [expect.stringMatching(/^[0-9a-f]{16}$/), false, '三原色'],
      [expect.stringMatching(/^[0-9a-f]{16}$/), false, '三原色(線入り)'],
    ]);
    // 未編集の標準パレット
    expect(entries[0]!.image).toBeNull();
    // LibraryInput で渡した画像は、受け取ったバイト列のまま(60 × 20 の PNG)
    const given = decodeDataUrl(entries[1]!.image!)!;
    expect(given.mime).toBe('image/png');
    expect(hasPaint79Data(given.bytes)).toBe(false);
    expect(readImageSize(given.bytes)).toEqual({ width: 60, height: 20 });
    // 編集画面で保存した画像は、Paint79 PNG
    const saved = decodeDataUrl(entries[2]!.image!)!;
    expect(saved.mime).toBe('image/png');
    const result = extractPaint79Data(saved.bytes);
    expect(result.status).toBe('restored');
    expect(readImageSize(saved.bytes)).toEqual({ width: 60, height: 20 });
  });

  test('読み込んで書き出すと、同じ内容になる', () => {
    const { palettes, extras } = parseLibrary(text);
    expect(JSON.parse(serializeLibrary(palettes, extras))).toEqual(JSON.parse(text));
  });
});
