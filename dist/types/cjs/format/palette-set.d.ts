export declare const PALETTE_SET_FORMAT = "paint79-palettes";
/** 書き出す形式バージョン。読み込めるのは、これ以下のバージョン */
export declare const PALETTE_SET_VERSION = 1;
/** 書き出す際の、標準パレットの id */
export declare const STANDARD_PALETTE_ID = "standard";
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
