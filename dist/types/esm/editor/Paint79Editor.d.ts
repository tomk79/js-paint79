import Paint79 from '../index.js';
import { type Locale } from '../model/locale.js';
import type { Paint79Options } from '../model/options.js';
import { type ColorScheme } from './logic.js';
export type { ColorScheme } from './logic.js';
export interface Paint79EditorOptions extends Paint79Options {
    colorScheme?: ColorScheme;
}
export default class Paint79Editor {
    #private;
    constructor(container: HTMLElement, options?: Paint79EditorOptions);
    getPaint79(): Paint79;
    setLocale(locale: string): void;
    getLocale(): Locale;
    setColorScheme(scheme: ColorScheme): void;
    getColorScheme(): ColorScheme;
    destroy(): void;
}
