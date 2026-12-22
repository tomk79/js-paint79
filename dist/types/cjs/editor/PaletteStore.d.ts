import { type LibrarySource } from './palette-logic.js';
/** ライブラリに書き出すデータ。string は受け取った文字列(読み込めない場合も、そのまま書き出す) */
type PaletteData = {
    kind: 'string';
    value: string;
} | {
    kind: 'blob';
    blob: Blob;
};
/** 表示と色の取得に使う画像 */
export type PaletteImage = ImageBitmap | HTMLCanvasElement;
/**
 * 保存すると上限を超える。kind は超える上限(ライブラリの個数・ライブラリの大きさ・パレットの画像の大きさ)。
 * image は、保存する画像を読み込めない場合を含む(保存すると読み込めないパレットになるため)
 */
export declare class PaletteLimitError extends Error {
    readonly kind: 'count' | 'size' | 'image';
    constructor(kind: 'count' | 'size' | 'image');
}
export interface PaletteItem {
    readonly id: string;
    readonly standard: boolean;
    /** 標準パレットでは null(UI の言語で表示する) */
    readonly name: string | null;
    /** 書き出すデータ。null は未編集の標準パレット */
    readonly data: PaletteData | null;
    /** 画像。null は読み込めないパレット */
    readonly image: PaletteImage | null;
}
/** 標準パレットの画像を描く(docs/specs/editor.md の「標準パレット」) */
export declare function createStandardPaletteCanvas(): HTMLCanvasElement;
export declare class PaletteStore {
    #private;
    constructor(onChange: (blob: Blob) => void);
    get items(): readonly PaletteItem[];
    /** 読めないライブラリを渡された状態か */
    get unreadable(): boolean;
    get loading(): boolean;
    /** パレットの編集・追加・削除ができるか(読み込み中と、読めないライブラリを渡された状態ではできない) */
    get editable(): boolean;
    find(id: string | null): PaletteItem | undefined;
    /** ライブラリ・読み込み状態が変わったときに呼ぶ関数を登録する。戻り値で解除する */
    subscribe(fn: () => void): () => void;
    /** 標準パレットの画像の Blob(編集画面で開くため) */
    standardBlob(): Promise<Blob>;
    /** パレットの画像の Blob(編集画面で開くため)。読み込めないパレットでは null */
    blobOf(item: PaletteItem): Promise<Blob | null>;
    /**
     * ライブラリを読み込んで差し替える(library オプション、setLibrary())。
     * 読めないライブラリの場合は、標準パレットだけにして reject する
     */
    load(input: LibrarySource): Promise<void>;
    /**
     * 編集画面での保存。id が null の場合は末尾に追加する。blob が null の場合は、標準パレットを
     * 未編集に戻す。undefined の場合は、画像を変えない(名前だけを変える)。
     * 保存したパレットの id を返す。保存先のパレットがライブラリから消えていた場合は null。
     * 保存するとライブラリの上限を超える場合は、保存せずに PaletteLimitError を投げる。
     * signal が中断された場合(編集画面を閉じた場合)は、保存せずに null を返す
     */
    save(id: string | null, name: string | null, blob: Blob | null | undefined, signal?: AbortSignal): Promise<string | null>;
    /** パレットを削除する。標準パレットは削除できない */
    remove(id: string): void;
    destroy(): void;
}
export {};
