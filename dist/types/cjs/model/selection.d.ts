import type { PixelRect } from '../input/policy.js';
/** 合成モード(docs/specs/selection.md の「合成モード」) */
export declare const SELECTION_MODES: readonly ["replace", "add", "subtract", "intersect"];
export type SelectionMode = (typeof SELECTION_MODES)[number];
export interface Point {
    x: number;
    y: number;
}
export interface CanvasSize {
    width: number;
    height: number;
}
/**
 * 選択範囲。キャンバス座標の矩形 (x, y, width, height) の中の各画素が選択されているか(1)、いないか(0)を、
 * 行優先で data に持つ。移動するとキャンバスの外にはみ出すことがある。
 * 一度作ったマスクは変更しない(履歴が同じオブジェクトを参照するため)
 */
export interface Mask {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly data: Uint8Array;
}
/** 選択されている画素を囲む最小のマスクにする。選択されている画素がなければ null */
export declare function trim(m: Mask): Mask | null;
/** マスクの画素 (x, y)(キャンバス座標)が選択されているか */
export declare function isSelected(m: Mask, x: number, y: number): boolean;
/**
 * 2 点を対角とする矩形の選択範囲。中心が矩形の内側(辺の上を含む)にある画素を選択する。
 * キャンバスの外の部分は含めない。選択される画素がなければ null
 */
export declare function rectMask(a: Point, b: Point, canvas: CanvasSize): Mask | null;
/** 矩形の選択範囲。キャンバスの範囲に切り詰めない(ペーストした画像の矩形。docs/specs/selection.md の「ペースト」) */
export declare function boxMask(rect: {
    x: number;
    y: number;
    width: number;
    height: number;
}): Mask;
/** キャンバス全体の選択範囲 */
export declare function fullMask(canvas: CanvasSize): Mask;
/**
 * 点の列を閉じた多角形(投げ縄)の選択範囲。内外は非ゼロ回転数規則で決め、
 * 中心が内側または辺の上にある画素を選択する。点が 3 つ未満の場合は内側を持たないため null
 */
export declare function polygonMask(points: readonly Point[], canvas: CanvasSize): Mask | null;
/**
 * それまでの選択範囲 current と、新しい図形 shape を、合成モードで組み合わせる。
 * 結果にキャンバスの外の部分は含めない。選択される画素がなければ null
 */
export declare function combineMasks(current: Mask | null, shape: Mask | null, mode: SelectionMode, canvas: CanvasSize): Mask | null;
/** キャンバスのうち、選択されていない画素を選択する。選択される画素がなければ null */
export declare function invertMask(m: Mask, canvas: CanvasSize): Mask | null;
/** マスクを dx, dy(整数)だけ動かす */
export declare function translateMask(m: Mask, dx: number, dy: number): Mask;
/**
 * 選択範囲のうち、キャンバスの中にある部分を囲む最小の矩形。キャンバスの中に選択された画素がなければ null
 * (docs/specs/api.md の getSelectionBounds())
 */
export declare function maskBoundsWithin(m: Mask, canvas: CanvasSize): PixelRect | null;
/**
 * 選択されている画素を、行ごとの連続した区間の矩形として表すパス(SVG のパスの書式)。
 * 区間は重ならないため、塗りの規則によらず、ちょうど選択されている画素を覆う。canvas の切り抜きに使う
 */
export declare function maskRunsPath(m: Mask): string;
/**
 * 選択範囲の境界(選択されている画素と、されていない画素の間の辺)だけを表すパス(SVG のパスの書式)。
 * 輪郭ごとに 1 本の閉じたパスにし、同じ直線上で続く辺はまとめる。選択範囲の枠の表示に使う。
 * 辺を短く分けると、破線の模様が辺ごとにやり直しになり、斜めの辺の階段で線が見えなくなることがあるため、
 * 輪郭をたどってつなげる
 */
export declare function maskEdgesPath(m: Mask): string;
