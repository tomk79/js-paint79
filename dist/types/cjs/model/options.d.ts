import { type BlendMode } from '../format/paint79-chunk.js';
import type { BrushSettingsMap } from '../brush/settings.js';
import { type Locale } from './locale.js';
import { type Point, type SelectionMode } from './selection.js';
export declare const TOOLS: readonly ["pen", "eraser", "eyedropper", "pencil", "gpen", "watercolor", "marquee", "lasso", "move"];
export type Tool = (typeof TOOLS)[number];
export declare const POINTER_TYPES: readonly ["mouse", "touch", "pen"];
export type PointerType = (typeof POINTER_TYPES)[number];
export interface Paint79Options {
    width?: number;
    height?: number;
    background?: string | null;
    tool?: Tool;
    color?: string;
    lineWidth?: number;
    pressure?: boolean;
    pointerTypes?: PointerType[];
    palmRejection?: boolean;
    historyLimit?: number;
    pixelRatio?: number;
    readOnly?: boolean;
    locale?: string;
    brushSettings?: {
        [K in keyof BrushSettingsMap]?: Partial<BrushSettingsMap[K]>;
    };
}
export type ResolvedOptions = Required<Omit<Paint79Options, 'locale' | 'brushSettings'>> & {
    locale: Locale;
};
export interface OptionsEnvironment {
    containerWidth: number;
    containerHeight: number;
    devicePixelRatio: number;
}
export interface LayerProps {
    name: string;
    visible: boolean;
    opacity: number;
    locked: boolean;
    blendMode: BlendMode;
}
export declare function validatePositiveNumber(value: unknown, name: string): number;
/** キャンバスサイズ(ピクセル数)の検証。正の整数のみ受け付ける */
export declare function validatePixelSize(value: unknown, name: string): number;
export declare function validateBoolean(value: unknown, name: string): boolean;
export declare function validateEnum<T extends string>(value: unknown, values: readonly T[], name: string): T;
export declare const validateTool: (value: unknown) => Tool;
export declare const validateColor: (value: unknown) => string;
export declare const validateLineWidth: (value: unknown) => number;
export declare function validateBackground(value: unknown): string | null;
export declare function validateIndex(value: unknown, max: number, name?: string): number;
/** 有限の数値。数値でなければ TypeError、有限数でなければ RangeError */
export declare function validateFiniteNumber(value: unknown, name: string): number;
/** 整数。数値でなければ TypeError、整数でなければ RangeError */
export declare function validateInteger(value: unknown, name: string): number;
/** 投げ縄の点の列(docs/specs/api.md の selectLasso())。呼び出し側の配列の変更に影響されないよう複製する */
export declare function validatePoints(value: unknown, name?: string): Point[];
/** selectRect() / selectLasso() の options。mode の既定値は 'replace' */
export declare function validateSelectOptions(value: unknown): {
    mode: SelectionMode;
};
/** copy() の options。merged の既定値は false */
export declare function validateCopyOptions(value: unknown): {
    merged: boolean;
};
/** paste() の options。x, y を省略した場合は undefined(キャンバスの中央に貼り付ける) */
export declare function validatePasteOptions(value: unknown): {
    x?: number;
    y?: number;
};
/** オプションを検証し、既定値を補う */
export declare function normalizeOptions(input: unknown, env: OptionsEnvironment): ResolvedOptions;
/** レイヤーの属性を検証する。指定された既知の属性だけを返す */
export declare function validateLayerProps(input: unknown): Partial<LayerProps>;
