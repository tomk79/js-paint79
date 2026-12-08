export declare const RESIZE_MODES: readonly ["canvas", "scale"];
export declare const RESIZE_ANCHORS: readonly ["top-left", "top", "top-right", "left", "center", "right", "bottom-left", "bottom", "bottom-right"];
export declare const RESIZE_INTERPOLATIONS: readonly ["smooth", "nearest"];
export type ResizeMode = (typeof RESIZE_MODES)[number];
export type ResizeAnchor = (typeof RESIZE_ANCHORS)[number];
export type ResizeInterpolation = (typeof RESIZE_INTERPOLATIONS)[number];
export interface ResizeOptions {
    mode?: ResizeMode;
    anchor?: ResizeAnchor;
    interpolation?: ResizeInterpolation;
}
export type ResolvedResizeOptions = Required<ResizeOptions>;
/** resize() のオプションを検証し、既定値を補う */
export declare function normalizeResizeOptions(input: unknown): ResolvedResizeOptions;
/**
 * 余白を足す・端を切る場合に、元の描画内容をずらす量。
 * 描画内容がにじまないよう、整数(切り捨て)に丸める。
 */
export declare function anchorOffset(from: {
    width: number;
    height: number;
}, to: {
    width: number;
    height: number;
}, anchor: ResizeAnchor): {
    x: number;
    y: number;
};
