import type Paint79 from '../index.js';
import { type BrushToolName } from './logic.js';
import type { MessageKey } from './messages.js';
export interface BrushSettingsContext {
    paint79: Paint79;
    signal: AbortSignal;
    t: (key: MessageKey, params?: Record<string, string>) => string;
    locale: () => string;
}
export declare class BrushSettingsPopover {
    #private;
    private readonly ctx;
    readonly el: HTMLDivElement;
    constructor(ctx: BrushSettingsContext);
    /** 開いたときにフォーカスを移す要素 */
    get firstSlider(): HTMLInputElement | null;
    /** ブラシ tool の設定を表示する */
    show(tool: BrushToolName): void;
    applyLocale(): void;
    /** 値の表示を、Paint79 の設定に合わせる */
    render(): void;
}
