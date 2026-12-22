// Paint79Editor のパレットの判断ロジック(DOM 非依存)。仕様: docs/specs/editor.md の「パレット」
import { LIBRARY_MAX_PALETTES } from '../format/library.js';
import { readImageSize } from '../format/png.js';

/** 標準パレットの画像の大きさ(docs/specs/editor.md の「標準パレット」) */
export const STANDARD_PALETTE_SIZE = { width: 288, height: 144 } as const;

/** パレット画像の幅・高さの上限 */
export const PALETTE_IMAGE_MAX = 2048;

export interface Chip {
  x: number;
  y: number;
  width: number;
  height: number;
  /** #rrggbb(小文字) */
  color: string;
}

const hex2 = (v: number) => v.toString(16).padStart(2, '0');
const toHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** HSL(h は度、s・l は 0〜1)を sRGB の各成分(0〜255 の整数に四捨五入)にする */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r, g, b] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x];
  const m = l - c / 2;
  return [r, g, b].map((v) => Math.round((v + m) * 255)) as [number, number, number];
}

/** 行 0〜4 の明度 */
const TONE_LIGHTNESS = [0.85, 0.7, 0.5, 0.35, 0.2] as const;

/** 標準パレットのチップ(docs/specs/editor.md の「標準パレット」) */
export function standardPaletteChips(): Chip[] {
  const chips: Chip[] = [];
  const chip = (c: number, r: number, color: string) =>
    chips.push({ x: 2 + 24 * c, y: 2 + 24 * r, width: 20, height: 20, color });
  TONE_LIGHTNESS.forEach((l, r) => {
    for (let c = 0; c < 12; c++) chip(c, r, toHex(...hslToRgb(30 * c, 1, l)));
  });
  for (let c = 0; c < 12; c++) {
    const v = Math.round((255 * (11 - c)) / 11);
    chip(c, 5, toHex(v, v, v));
  }
  return chips;
}

/**
 * 押した位置(クライアント座標)から、読み取るパレット画像のピクセルの座標を求める。
 * rect は画像の表示位置と表示の大きさ。画像の外の場合は null
 */
export function palettePixel(
  point: { x: number; y: number },
  rect: { left: number; top: number; width: number; height: number },
  image: { width: number; height: number },
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.floor(((point.x - rect.left) * image.width) / rect.width);
  const y = Math.floor(((point.y - rect.top) * image.height) / rect.height);
  const inside = x >= 0 && y >= 0 && x < image.width && y < image.height;
  return inside ? { x, y } : null;
}

/** カラーコードの入力を #rrggbb(小文字)にする。正しくない場合は null */
export function parseColorCode(text: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!m) return null;
  const digits = m[1]!.toLowerCase();
  return digits.length === 3 ? `#${[...digits].map((d) => d + d).join('')}` : `#${digits}`;
}

/**
 * パレットの id を作る(docs/specs/library-format.md の「識別子」)。fill は乱数でバイト列を埋める関数
 * (crypto.getRandomValues。テストで値を固定できるよう、引数で受け取る)
 */
export function generatePaletteId(
  fill: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>,
): string {
  return [...fill(new Uint8Array(8))].map(hex2).join('');
}

/** アプリケーションが渡すライブラリを、読み込む形にしたもの(library オプション、setLibrary() の引数) */
export type LibrarySource =
  { kind: 'blob'; blob: Blob } | { kind: 'input'; items: { name: string; image: Blob | string }[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * プレーンなオブジェクト(プロトタイプが null か、プロトタイプのプロトタイプが null)か。
 * Promise や ArrayBuffer 等を、palettes を持たない空の LibraryInput として受け付けないため。
 * iframe 等の別の realm のオブジェクトリテラルも受け付けるよう、Object.prototype とは比べない
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === null || Object.getPrototypeOf(proto) === null;
}

/**
 * library オプション・setLibrary() の引数を検証する(docs/specs/editor.md の「引数の検証」)。
 * LibraryInput の未知のプロパティは、データ形式の未知のプロパティと同じく無視する
 */
export function validateLibraryInput(value: unknown, name = 'library'): LibrarySource {
  if (value instanceof Blob) return { kind: 'blob', blob: value };
  if (!isPlainObject(value)) {
    throw new TypeError(
      `${name} には Blob またはプレーンなオブジェクト({ palettes })を指定してください`,
    );
  }
  const palettes = value.palettes;
  if (palettes === undefined) return { kind: 'input', items: [] };
  if (!Array.isArray(palettes)) {
    throw new TypeError(`${name}.palettes には配列を指定してください`);
  }
  // map() は配列の穴を飛ばすため、Array.from() ですべての添字を調べる(穴は undefined として検証する)
  const items = Array.from(palettes as unknown[], (item: unknown, i) => {
    const at = `${name}.palettes[${i}]`;
    if (!isRecord(item)) throw new TypeError(`${at} にはオブジェクトを指定してください`);
    if (typeof item.name !== 'string') {
      throw new TypeError(`${at}.name には文字列を指定してください`);
    }
    const trimmed = item.name.trim();
    if (trimmed === '') throw new RangeError(`${at}.name に空の名前は指定できません`);
    const image = item.image;
    if (!(image instanceof Blob) && typeof image !== 'string') {
      throw new TypeError(`${at}.image には Blob または URL 文字列を指定してください`);
    }
    return { name: trimmed, image };
  });
  // 先頭に標準パレットを補うため、渡せるのは上限より 1 個少ない数まで
  if (items.length > LIBRARY_MAX_PALETTES - 1) {
    throw new RangeError(
      `${name}.palettes には ${LIBRARY_MAX_PALETTES - 1} 個までのパレットを指定してください(標準パレットを含めて ${LIBRARY_MAX_PALETTES} 個まで)`,
    );
  }
  return { kind: 'input', items };
}

/** ライブラリを差し替えた後に選ぶパレット。選んでいたパレットがなければ先頭 */
export function reconcileSelection(id: string | null, ids: readonly string[]): string | null {
  return id !== null && ids.includes(id) ? id : (ids[0] ?? null);
}

/** パレット画像の大きさが上限を超えるか */
export function exceedsPaletteImageLimit(width: number, height: number): boolean {
  return width > PALETTE_IMAGE_MAX || height > PALETTE_IMAGE_MAX;
}

/** PNG の大きさを読むのに必要な先頭のバイト数(シグネチャ 8 + IHDR チャンク 25) */
export const PNG_HEADER_LENGTH = 33;

/**
 * 先頭のバイト列が PNG で、IHDR の大きさが上限を超えるか。
 * 巨大な画像をデコードしてから上限で拒否すると、その間に大量のメモリを使うため、デコードの前に判定する。
 * PNG でない場合や、大きさを読めない場合は false(デコードした後の大きさで判定する)
 */
export function pngHeaderExceedsPaletteImageLimit(head: Uint8Array): boolean {
  const size = readImageSize(head);
  return size !== null && exceedsPaletteImageLimit(size.width, size.height);
}
