// ライブラリのデータ形式(DOM 非依存)。仕様: docs/specs/library-format.md

export const LIBRARY_FORMAT = 'paint79-library';
/** 書き出す形式バージョン。読み込めるのは、これ以下のバージョン */
export const LIBRARY_VERSION = 1;
/** 書き出す際の、標準パレットの id */
export const STANDARD_PALETTE_ID = 'standard';

/** ライブラリに含めるパレットの個数の上限(標準パレットを含む) */
export const LIBRARY_MAX_PALETTES = 32;

/** ライブラリの大きさ(UTF-8 のバイト数)の上限 */
export const LIBRARY_MAX_BYTES = 16 * 1024 * 1024;

/** この形式が意味を定めているトップレベルのプロパティ。これ以外は extras として保持する */
const KNOWN_KEYS: readonly string[] = ['format', 'version', 'palettes'];

/**
 * ライブラリの中の 1 つのパレット。標準パレットでは name は null。
 * image は data URL(読み込めない場合も、受け取った文字列のまま保持する)。null は未編集の標準パレット
 */
export interface PaletteEntry {
  id: string;
  standard: boolean;
  name: string | null;
  image: string | null;
}

/**
 * トップレベルの未知のプロパティ(JSON の値)。新しいバージョンの Paint79 が足した情報を、
 * 古いバージョンが書き出すときに失わせないため、読み込んだ値のまま保持する
 */
export type LibraryExtras = Readonly<Record<string, unknown>>;

/** 読み込んだライブラリ */
export interface ParsedLibrary {
  /** 先頭は標準パレット */
  palettes: PaletteEntry[];
  extras: LibraryExtras;
}

/**
 * 既知のプロパティを除いたプロパティ。代入で組み立てると、`__proto__` という名前のプロパティが
 * プロトタイプの設定になって失われるため、Object.fromEntries で自身のプロパティとして作る
 */
function unknownProperties(data: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([key]) => !KNOWN_KEYS.includes(key)));
}

/** 読めないライブラリ(docs/specs/library-format.md の「読み込み時の検証」) */
export class LibraryError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseEntry(value: unknown, index: number): PaletteEntry {
  const fail = (reason: string) => new LibraryError(`palettes[${index}] の${reason}`);
  if (!isRecord(value)) throw fail('値がオブジェクトではありません');
  const { id, standard = false, name, image } = value;
  if (typeof id !== 'string' || id === '') throw fail('id が空でない文字列ではありません');
  if (typeof standard !== 'boolean') throw fail('standard が真偽値ではありません');
  if (standard) {
    if (image !== null && typeof image !== 'string')
      throw fail('image が文字列でも null でもありません');
    // 標準パレットの名前は UI の言語で表示するため、保存されていても使わない
    return { id, standard, name: null, image };
  }
  if (typeof name !== 'string' || name.trim() === '')
    throw fail('name が空でない文字列ではありません');
  if (typeof image !== 'string') throw fail('image が文字列ではありません');
  return { id, standard, name, image };
}

/**
 * 文字列を UTF-8 にしたときのバイト数(TextEncoder と同じく、対になっていないサロゲートは
 * 置き換え文字として数える)。大きなライブラリでも、バイト列を作らずに数えるため、自前で数える
 */
export function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0x80) bytes += 1;
    else if (c < 0x800) bytes += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i++;
      } else {
        bytes += 3;
      }
    } else bytes += 3;
  }
  return bytes;
}

/** ライブラリのテキストを読み込む。読めないライブラリの場合は LibraryError を投げる */
export function parseLibrary(text: string): ParsedLibrary {
  if (utf8ByteLength(text) > LIBRARY_MAX_BYTES) {
    throw new LibraryError(`ライブラリの大きさが ${LIBRARY_MAX_BYTES} バイトを超えています`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new LibraryError('JSON として解析できません');
  }
  if (!isRecord(data)) throw new LibraryError('最上位がオブジェクトではありません');
  if (data.format !== LIBRARY_FORMAT) throw new LibraryError('ライブラリではありません');
  const { version } = data;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new LibraryError('version が正の整数ではありません');
  }
  if (version > LIBRARY_VERSION) {
    throw new LibraryError(`対応していない version です: ${version}`);
  }
  if (!Array.isArray(data.palettes)) throw new LibraryError('palettes が配列ではありません');
  const entries = data.palettes.map(parseEntry);
  const ids = new Set(entries.map((p) => p.id));
  if (ids.size !== entries.length) throw new LibraryError('id が重複しています');
  const standards = entries.filter((p) => p.standard);
  if (standards.length > 1) throw new LibraryError('標準パレットが 2 つ以上あります');
  const rest = entries.filter((p) => !p.standard);
  // 標準パレットがないライブラリも、壊れているとはみなさない。補う id は、既存の id と重ならないようにする
  let id = STANDARD_PALETTE_ID;
  for (let n = 2; ids.has(id) && standards.length === 0; n++) id = `${STANDARD_PALETTE_ID}-${n}`;
  const standard = standards[0] ?? { id, standard: true, name: null, image: null };
  if (rest.length + 1 > LIBRARY_MAX_PALETTES) {
    throw new LibraryError(`パレットが ${LIBRARY_MAX_PALETTES} 個を超えています`);
  }
  const extras = unknownProperties(data);
  // 書き出せない値(入れ子が深すぎる等)を受け付けると、パレットを変更したときに書き出せず、
  // 未知のプロパティを失わせることになるため、ここで読めないライブラリとする
  try {
    JSON.stringify(extras);
  } catch (e) {
    throw new LibraryError('JSON として書き出せません', { cause: e });
  }
  return { palettes: [standard, ...rest], extras };
}

/**
 * ライブラリをテキストにする。entries の先頭は標準パレットであること。
 * extras は、既知のプロパティの後に書き出す(既知のプロパティと同じ名前のものは書き出さない。
 * 整数の形の名前は、JavaScript のプロパティの順序の規則で先に並ぶが、JSON としては等価)
 */
export function serializeLibrary(
  entries: readonly PaletteEntry[],
  extras: LibraryExtras = {},
): string {
  return JSON.stringify({
    format: LIBRARY_FORMAT,
    version: LIBRARY_VERSION,
    palettes: entries.map((p) =>
      p.standard
        ? { id: p.id, standard: true, image: p.image }
        : { id: p.id, name: p.name, image: p.image },
    ),
    ...unknownProperties(extras),
  });
}

/** バイト列を base64 の data URL にする */
export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  // String.fromCharCode に一度に渡せる引数の数には上限があるため、分けて変換する
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

/** data URL を MIME タイプとバイト列にする。解釈できない場合は null */
export function decodeDataUrl(
  text: string,
): { mime: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const m = /^data:([^,]*?),(.*)$/s.exec(text);
  if (!m) return null;
  const params = m[1]!.split(';');
  const base64 = params[params.length - 1]!.trim().toLowerCase() === 'base64';
  if (base64) params.pop();
  const mime = params[0]!.trim().toLowerCase();
  const payload = m[2]!;
  try {
    // ブラウザと同じく、本体のパーセントエンコードを先に解く(base64 の場合も、%3D 等を含みうる)
    if (base64) {
      // base64 の本体は ASCII のため、%XX を文字のまま置き換える(大きな画像でも配列を作らない)
      const text = payload.includes('%')
        ? payload.replace(/%([0-9a-f]{2})/gi, (_, hex: string) =>
            String.fromCharCode(parseInt(hex, 16)),
          )
        : payload;
      const binary = atob(text.replace(/[\t\n\f\r ]+/g, ''));
      return { mime, bytes: Uint8Array.from(binary, (c) => c.charCodeAt(0)) };
    }
    return { mime, bytes: new Uint8Array(percentDecode(payload)) };
  } catch {
    return null;
  }
}

/** data URL の本体のパーセントエンコードを解いたバイト列 */
function percentDecode(payload: string): number[] {
  // decodeURIComponent は UTF-8 にならないバイト列(%FF 等)を解けないため、バイトごとに解く
  const bytes: number[] = [];
  const encoder = new TextEncoder();
  for (let i = 0; i < payload.length; i++) {
    const hex = payload.slice(i + 1, i + 3);
    if (payload[i] === '%' && /^[0-9a-f]{2}$/i.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      const cp = payload.codePointAt(i)!;
      if (cp > 0xffff) i++;
      bytes.push(...encoder.encode(String.fromCodePoint(cp)));
    }
  }
  return bytes;
}
