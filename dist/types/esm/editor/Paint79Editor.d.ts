import Paint79 from '../index.js';
import { type Locale } from '../model/locale.js';
import type { Paint79Options } from '../model/options.js';
import { type ColorScheme } from './logic.js';
export type { ColorScheme } from './logic.js';
/** アプリケーションが用意するパレット(docs/specs/editor.md の「ライブラリ」) */
export interface PaletteInput {
    /** パレット名 */
    name: string;
    /** パレット画像の Blob、または URL 文字列(data URL を含む) */
    image: Blob | string;
}
/** アプリケーションが用意するライブラリ(docs/specs/editor.md の「ライブラリ」) */
export interface LibraryInput {
    /** パレットの配列。先頭に、未編集の標準パレットを補う */
    palettes?: PaletteInput[];
}
export interface Paint79EditorOptions extends Paint79Options {
    colorScheme?: ColorScheme;
    /** ライブラリ。librarychange で受け取った Blob、または LibraryInput */
    library?: Blob | LibraryInput;
}
/** librarychange イベントのイベントオブジェクト */
export interface LibraryChangeEvent {
    /** 変更後のライブラリ(docs/specs/library-format.md) */
    library: Blob;
}
export interface Paint79EditorEventMap {
    librarychange: LibraryChangeEvent;
}
export default class Paint79Editor {
    #private;
    constructor(container: HTMLElement, options?: Paint79EditorOptions);
    getPaint79(): Paint79;
    setLocale(locale: string): void;
    getLocale(): Locale;
    setColorScheme(scheme: ColorScheme): void;
    getColorScheme(): ColorScheme;
    setLibrary(library: Blob | LibraryInput): Promise<void>;
    on<K extends keyof Paint79EditorEventMap>(eventName: K, listener: (event: Paint79EditorEventMap[K]) => void): void;
    off<K extends keyof Paint79EditorEventMap>(eventName: K, listener: (event: Paint79EditorEventMap[K]) => void): void;
    destroy(): void;
}
