import type Paint79 from '../index.js';
import type { MessageKey } from './messages.js';
import type { PopupController } from './popup.js';
export interface ImageSizeDialogContext {
    paint79: Paint79;
    popups: PopupController;
    /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
    /** パレットの編集画面の編集エリアか(画像サイズをパレット画像の上限までにする) */
    nested: boolean;
}
export declare class ImageSizeDialog {
    #private;
    private readonly ctx;
    readonly el: HTMLDivElement;
    constructor(ctx: ImageSizeDialogContext);
    get isOpen(): boolean;
    /** ダイアログを開く。各項目を、開いたときの値に戻す */
    open(trigger: HTMLElement): void;
    /** キャンバスサイズが変わった場合に、現在のサイズの表示と、縦横比の計算に使う大きさを更新する */
    refreshSize(): void;
    applyLocale(): void;
    /** フォーカスを移せる要素(表示されていて、有効なもの)。ラジオボタンは、選ばれているものだけ */
    focusables(): HTMLElement[];
}
