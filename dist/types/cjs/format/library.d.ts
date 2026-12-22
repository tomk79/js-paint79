export declare const LIBRARY_FORMAT = "paint79-library";
/** 書き出す形式バージョン。読み込めるのは、これ以下のバージョン */
export declare const LIBRARY_VERSION = 1;
/** 書き出す際の、標準パレットの id */
export declare const STANDARD_PALETTE_ID = "standard";
/** ライブラリに含めるパレットの個数の上限(標準パレットを含む) */
export declare const LIBRARY_MAX_PALETTES = 32;
/** ライブラリの大きさ(UTF-8 のバイト数)の上限 */
export declare const LIBRARY_MAX_BYTES: number;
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
/** 読めないライブラリ(docs/specs/library-format.md の「読み込み時の検証」) */
export declare class LibraryError extends Error {
}
/**
 * 文字列を UTF-8 にしたときのバイト数(TextEncoder と同じく、対になっていないサロゲートは
 * 置き換え文字として数える)。大きなライブラリでも、バイト列を作らずに数えるため、自前で数える
 */
export declare function utf8ByteLength(text: string): number;
/** ライブラリのテキストを読み込む。読めないライブラリの場合は LibraryError を投げる */
export declare function parseLibrary(text: string): ParsedLibrary;
/**
 * ライブラリをテキストにする。entries の先頭は標準パレットであること。
 * extras は、既知のプロパティの後に書き出す(既知のプロパティと同じ名前のものは書き出さない。
 * 整数の形の名前は、JavaScript のプロパティの順序の規則で先に並ぶが、JSON としては等価)
 */
export declare function serializeLibrary(entries: readonly PaletteEntry[], extras?: LibraryExtras): string;
/** バイト列を base64 の data URL にする */
export declare function bytesToDataUrl(bytes: Uint8Array, mime: string): string;
/** data URL を MIME タイプとバイト列にする。解釈できない場合は null */
export declare function decodeDataUrl(text: string): {
    mime: string;
    bytes: Uint8Array<ArrayBuffer>;
} | null;
