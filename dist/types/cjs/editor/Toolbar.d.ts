import type Paint79 from '../index.js';
import type { MessageKey } from './messages.js';
import type { PopupController } from './popup.js';
export interface ToolbarContext {
    paint79: Paint79;
    popups: PopupController;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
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
    constructor(ctx: ToolbarContext);
    applyLocale(): void;
    /** ツール・描画色・線の太さの表示を、Paint79 の状態に合わせる */
    renderTool(): void;
    renderHistory(readOnly: boolean): void;
    /** レイアウトが変わって表示される項目が変わった場合に、Tab で止まる項目を見直す */
    updateRoving(): void;
}
