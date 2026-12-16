import type Paint79 from '../index.js';
import { BrushSettingsPopover } from './BrushSettingsPopover.js';
import { type SelectionMenuItem } from './logic.js';
import type { MessageKey } from './messages.js';
import type { PopupController } from './popup.js';
export type ZoomAction = 'zoomIn' | 'zoomOut' | 'zoomFit' | 'zoom100';
export interface ToolbarContext {
    paint79: Paint79;
    popups: PopupController;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
    /** 表示倍率の操作(表示倍率はエディタが管理する) */
    zoom: (action: ZoomAction) => void;
    /** 画像サイズのダイアログを開く。trigger はダイアログを開いた項目(閉じたときのフォーカスは、開く前にフォーカスがあった要素に戻す) */
    openImageSize: (trigger: HTMLElement) => void;
    /** 色を #rrggbb にする(表示用) */
    hex: (color: string) => string;
    /** UI の言語(ブラシの設定の値の書式に使う) */
    locale: () => string;
    /** 選択範囲のメニューの項目を実行する(クリップボードはエディタが管理する) */
    selectionAction: (item: SelectionMenuItem) => void;
}
/** 表示倍率の表示に使う値 */
export interface ZoomState {
    /** 現在の表示倍率(UI の言語の書式) */
    value: string;
    /** 100% を、UI の言語の書式にしたもの */
    actual: string;
    canZoomIn: boolean;
    canZoomOut: boolean;
}
export declare class Toolbar {
    #private;
    private readonly ctx;
    readonly el: HTMLDivElement;
    readonly widthPopover: HTMLDivElement;
    /** コンパクトレイアウトでレイヤーパネルを開閉するボタン */
    readonly layersButton: HTMLButtonElement;
    /** コンパクトレイアウトの「その他」メニュー */
    readonly moreMenu: HTMLDivElement;
    /** 標準レイアウトの表示倍率のポップオーバー */
    readonly zoomPopover: HTMLDivElement;
    readonly drawingPopover: HTMLDivElement;
    readonly brushPopover: BrushSettingsPopover;
    readonly selectionToolPopover: HTMLDivElement;
    readonly selectionMenu: HTMLDivElement;
    /** 描画色。押すとパレットのポップオーバーを開く(開閉はエディタが行う) */
    readonly colorButton: HTMLButtonElement;
    constructor(ctx: ToolbarContext);
    applyLocale(): void;
    /** ツール・描画色・線の太さの表示を、Paint79 の状態に合わせる */
    renderTool(): void;
    /** ブラシの設定の表示を、Paint79 の設定に合わせる */
    renderBrush(): void;
    /** 表示倍率の表示を更新する */
    renderZoom(state: ZoomState): void;
    renderHistory(readOnly: boolean): void;
    /** 選択範囲のメニューの項目の有効・無効を反映する */
    renderSelection(state: Record<SelectionMenuItem, boolean>): void;
    /** レイアウトが変わって表示される項目が変わった場合に、Tab で止まる項目を見直す */
    updateRoving(): void;
}
