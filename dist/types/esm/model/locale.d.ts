export declare const LOCALES: readonly ["en", "ja", "zh-CN", "zh-TW", "ar", "hi", "es", "fr", "bn", "ru", "pt", "ur", "id", "de", "ko", "vi"];
export type Locale = (typeof LOCALES)[number];
/** BCP 47 の言語タグを、対応言語の言語コードに対応付ける(docs/specs/i18n.md の「言語の決定」) */
export declare function resolveLocale(tag: string): Locale;
/** locale を検証する。対応していない言語は例外にせず en とする(docs/specs/api.md の「引数の検証」) */
export declare function validateLocale(value: unknown, name?: string): Locale;
/** 新しいレイヤーの名前。通し番号は言語によらず ASCII の数字で表す */
export declare function newLayerName(locale: Locale, n: number): string;
export declare function copyLayerName(locale: Locale, name: string): string;
export declare function backgroundLayerName(locale: Locale): string;
export declare function isRtlLocale(locale: Locale): boolean;
