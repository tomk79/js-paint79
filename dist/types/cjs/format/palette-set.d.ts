export declare const PALETTE_SET_FORMAT = "paint79-palettes";
/** 書き出す形式バージョン。読み込めるのは、これ以下のバージョン */
export declare const PALETTE_SET_VERSION = 1;
/** 書き出す際の、標準パレットの id */
export declare const STANDARD_PALETTE_ID = "standard";
/** 一式に含めるパレットの個数の上限(標準パレットを含む) */
export declare const PALETTE_SET_MAX_PALETTES = 32;
/** 一式の大きさ(UTF-8 のバイト数)の上限 */
export declare const PALETTE_SET_MAX_BYTES: number;
/**
 * 一式の中の 1 つのパレット。標準パレットでは name は null。
 * image は data URL(読み込めない場合も、受け取った文字列のまま保持する)。null は未編集の標準パレット
 */
export interface PaletteEntry {
    id: string;
    standard: boolean;
    name: string | null;
    image: string | null;
}
/** 読めない一式(docs/specs/palette-format.md の「読み込み時の検証」) */
export declare class PaletteSetError extends Error {
}
/**
 * 文字列を UTF-8 にしたときのバイト数(TextEncoder と同じく、対になっていないサロゲートは
 * 置き換え文字として数える)。大きな一式でも、バイト列を作らずに数えるため、自前で数える
 */
export declare function utf8ByteLength(text: string): number;
/** 一式のテキストを読み込む。読めない一式の場合は PaletteSetError を投げる */
export declare function parsePaletteSet(text: string): PaletteEntry[];
/** 一式をテキストにする。entries の先頭は標準パレットであること */
export declare function serializePaletteSet(entries: readonly PaletteEntry[]): string;
/** バイト列を base64 の data URL にする */
export declare function bytesToDataUrl(bytes: Uint8Array, mime: string): string;
/** data URL を MIME タイプとバイト列にする。解釈できない場合は null */
export declare function decodeDataUrl(text: string): {
    mime: string;
    bytes: Uint8Array<ArrayBuffer>;
} | null;
