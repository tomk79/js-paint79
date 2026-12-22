import type Paint79 from '../index.js';
import type { Locale } from '../model/locale.js';
import type { ColorScheme } from './logic.js';
import type { MessageKey } from './messages.js';
import { type PaletteItem, type PaletteStore } from './PaletteStore.js';
/** 編集エリアのエディタ(Paint79Editor の公開 API のうち、ここで使うもの) */
export interface NestedEditor {
    getPaint79(): Paint79;
    setLocale(locale: string): void;
    setColorScheme(scheme: ColorScheme): void;
    destroy(): void;
}
export interface PaletteEditDialogContext {
    /** 外側のエディタの Paint79(描画色・線の太さを引き継ぐ) */
    paint79: Paint79;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
    store: PaletteStore;
    locale: () => Locale;
    colorScheme: () => ColorScheme;
    pixelRatio: () => number;
    /** 編集エリアのエディタを作る */
    createNested: (container: HTMLElement, size: {
        width: number;
        height: number;
    }) => NestedEditor;
    /** 開いている間、外側のエディタの操作を受け付けなくする */
    setInert: (inert: boolean) => void;
    /** 閉じたとき。id は選ぶパレット(null の場合は選択を変えない) */
    closed: (id: string | null) => void;
}
export declare class PaletteEditDialog {
    #private;
    private readonly ctx;
    readonly el: HTMLDivElement;
    constructor(ctx: PaletteEditDialogContext);
    get isOpen(): boolean;
    /** item を編集する。mode が new の場合は、item を複製した新しいパレットを編集する */
    open(item: PaletteItem, mode: 'edit' | 'new'): void;
    /** キャンセル(キャンセルのボタン、Esc キー)。変更がある場合は確認する */
    cancel(): void;
    /** ライブラリ・読み込み状態の変化に合わせる(docs/specs/editor.md の「ライブラリの差し替え」) */
    sync(): void;
    applyLocale(): void;
    applyColorScheme(): void;
    destroy(): void;
}
