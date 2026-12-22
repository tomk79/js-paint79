/** 標準パレットの画像の大きさ(docs/specs/editor.md の「標準パレット」) */
export declare const STANDARD_PALETTE_SIZE: {
    readonly width: 288;
    readonly height: 144;
};
/** パレット画像の幅・高さの上限 */
export declare const PALETTE_IMAGE_MAX = 2048;
export interface Chip {
    x: number;
    y: number;
    width: number;
    height: number;
    /** #rrggbb(小文字) */
    color: string;
}
/** 標準パレットのチップ(docs/specs/editor.md の「標準パレット」) */
export declare function standardPaletteChips(): Chip[];
/**
 * 押した位置(クライアント座標)から、読み取るパレット画像のピクセルの座標を求める。
 * rect は画像の表示位置と表示の大きさ。画像の外の場合は null
 */
export declare function palettePixel(point: {
    x: number;
    y: number;
}, rect: {
    left: number;
    top: number;
    width: number;
    height: number;
}, image: {
    width: number;
    height: number;
}): {
    x: number;
    y: number;
} | null;
/** カラーコードの入力を #rrggbb(小文字)にする。正しくない場合は null */
export declare function parseColorCode(text: string): string | null;
/**
 * パレットの id を作る(docs/specs/library-format.md の「識別子」)。fill は乱数でバイト列を埋める関数
 * (crypto.getRandomValues。テストで値を固定できるよう、引数で受け取る)
 */
export declare function generatePaletteId(fill: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>): string;
/** アプリケーションが渡すライブラリを、読み込む形にしたもの(library オプション、setLibrary() の引数) */
export type LibrarySource = {
    kind: 'blob';
    blob: Blob;
} | {
    kind: 'input';
    items: {
        name: string;
        image: Blob | string;
    }[];
};
/**
 * library オプション・setLibrary() の引数を検証する(docs/specs/editor.md の「引数の検証」)。
 * LibraryInput の未知のプロパティは、データ形式の未知のプロパティと同じく無視する
 */
export declare function validateLibraryInput(value: unknown, name?: string): LibrarySource;
/** ライブラリを差し替えた後に選ぶパレット。選んでいたパレットがなければ先頭 */
export declare function reconcileSelection(id: string | null, ids: readonly string[]): string | null;
/** パレット画像の大きさが上限を超えるか */
export declare function exceedsPaletteImageLimit(width: number, height: number): boolean;
/** PNG の大きさを読むのに必要な先頭のバイト数(シグネチャ 8 + IHDR チャンク 25) */
export declare const PNG_HEADER_LENGTH = 33;
/**
 * 先頭のバイト列が PNG で、IHDR の大きさが上限を超えるか。
 * 巨大な画像をデコードしてから上限で拒否すると、その間に大量のメモリを使うため、デコードの前に判定する。
 * PNG でない場合や、大きさを読めない場合は false(デコードした後の大きさで判定する)
 */
export declare function pngHeaderExceedsPaletteImageLimit(head: Uint8Array): boolean;
