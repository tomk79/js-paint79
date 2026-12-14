import Paint79 from '../index.js';
import { type Locale } from '../model/locale.js';
import type { Paint79Options } from '../model/options.js';
import { type ColorScheme } from './logic.js';
export type { ColorScheme } from './logic.js';
/** アプリケーションが用意するパレット(docs/specs/editor.md の「パレットの一式」) */
export interface PaletteInput {
    /** パレット名 */
    name: string;
    /** パレット画像の Blob、または URL 文字列(data URL を含む) */
    image: Blob | string;
}
export interface Paint79EditorOptions extends Paint79Options {
    colorScheme?: ColorScheme;
    /** パレットの一式。palettechange で受け取った Blob、または PaletteInput の配列 */
    palettes?: Blob | PaletteInput[];
}
/** palettechange イベントのイベントオブジェクト */
export interface PaletteChangeEvent {
    /** 変更後のパレットの一式(docs/specs/palette-format.md) */
    palettes: Blob;
}
export interface Paint79EditorEventMap {
    palettechange: PaletteChangeEvent;
}
export default class Paint79Editor {
    #private;
    constructor(container: HTMLElement, options?: Paint79EditorOptions);
    getPaint79(): Paint79;
    setLocale(locale: string): void;
    getLocale(): Locale;
    setColorScheme(scheme: ColorScheme): void;
    getColorScheme(): ColorScheme;
    setPalettes(palettes: Blob | PaletteInput[]): Promise<void>;
    on<K extends keyof Paint79EditorEventMap>(eventName: K, listener: (event: Paint79EditorEventMap[K]) => void): void;
    off<K extends keyof Paint79EditorEventMap>(eventName: K, listener: (event: Paint79EditorEventMap[K]) => void): void;
    destroy(): void;
}
