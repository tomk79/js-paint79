import type Paint79 from '../index.js';
import type { MessageKey } from './messages.js';
export interface LayerPanelContext {
    paint79: Paint79;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
}
export declare class LayerPanel {
    #private;
    private readonly ctx;
    readonly el: HTMLElement;
    readonly closeButton: HTMLButtonElement;
    constructor(ctx: LayerPanelContext);
    /** フォーカスを移せる要素(表示されているもの) */
    focusables(): HTMLElement[];
    /** パネルを開いたときにフォーカスを移す要素。アクティブレイヤーの項目を優先する */
    firstFocusable(): HTMLElement | null;
    applyLocale(): void;
    /** 一覧と操作の表示を、Paint79 の状態に合わせる */
    render(): void;
}
