export declare const BRUSH_TOOLS: readonly ["pencil", "gpen", "watercolor"];
export type BrushTool = (typeof BRUSH_TOOLS)[number];
interface CommonSettings {
    opacity: number;
    sizePressure: number;
    opacityPressure: number;
    smoothing: number;
}
export interface PencilSettings extends CommonSettings {
    grain: number;
    tilt: number;
}
export interface GPenSettings extends CommonSettings {
    taperStart: number;
    taperEnd: number;
}
export interface WatercolorSettings extends CommonSettings {
    water: number;
    mixing: number;
    edge: number;
    granulation: number;
    tilt: number;
}
export interface BrushSettingsMap {
    pencil: PencilSettings;
    gpen: GPenSettings;
    watercolor: WatercolorSettings;
}
export declare function defaultBrushSettings<T extends BrushTool>(tool: T): BrushSettingsMap[T];
export declare const validateBrushTool: (value: unknown) => BrushTool;
/** ブラシの設定を検証し、指定された項目だけを返す。不正な値があれば、何も返さずに例外を投げる */
export declare function validateBrushSettings<T extends BrushTool>(tool: T, input: unknown): Partial<BrushSettingsMap[T]>;
/** コンストラクタの brushSettings オプションを検証し、既定値を補う */
export declare function normalizeBrushSettingsOption(input: unknown): BrushSettingsMap;
export {};
