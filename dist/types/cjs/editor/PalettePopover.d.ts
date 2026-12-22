import type Paint79 from '../index.js';
import type { MessageKey } from './messages.js';
import type { PaletteItem, PaletteStore } from './PaletteStore.js';
import type { PopupController } from './popup.js';
export interface PalettePopoverContext {
    paint79: Paint79;
    popups: PopupController;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
    store: PaletteStore;
    /** 色を #rrggbb にする(表示用) */
    hex: (color: string) => string;
    /** 編集画面の中のエディタでは、編集・追加・削除の項目を出さない */
    nested: boolean;
    /** 「編集」「新しいパレット」を押したとき(item は表示中のパレット) */
    edit: (item: PaletteItem, mode: 'edit' | 'new') => void;
}
export declare class PalettePopover {
    #private;
    private readonly ctx;
    readonly el: HTMLDivElement;
    constructor(ctx: PalettePopoverContext);
    /** 表示中のパレット */
    get selected(): string | null;
    /** 表示するパレットを選ぶ(保存・削除の後) */
    select(id: string | null): void;
    isOpen(): boolean;
    toggle(trigger: HTMLElement): void;
    applyLocale(): void;
    /** パレットの名前(標準パレットは UI の言語) */
    name(item: PaletteItem): string;
    /** ライブラリ・選択・読み込み状態を表示に反映する */
    render(): void;
    /** カラーコードの欄と見本を、現在の描画色に合わせる。force でない場合、入力中の値は書き換えない */
    renderColor(force?: boolean): void;
}
