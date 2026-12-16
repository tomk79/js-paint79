import type { PixelRect } from '../input/policy.js';
import type { Layer } from '../model/LayerStack.js';
import { type Mask } from '../model/selection.js';
import { type Surface } from './surface.js';
/**
 * 浮いた状態(docs/specs/selection.md の「浮いた状態」)。layer の画素は、常に base の上に image を
 * (x, y) に重ねたものと一致する。base と image は作った後に変更しない(履歴が参照するため)
 */
export interface Floating {
    readonly layer: Layer<Surface>;
    /** 動かす画素を取り除いた(複製の場合は取り除かない)レイヤーの画素。キャンバスと同じ大きさ */
    readonly base: Surface;
    /** 動かす画素。キャンバスの外にはみ出した部分も保持する */
    readonly image: Surface;
    readonly x: number;
    readonly y: number;
}
/** 選択範囲と浮いた状態。履歴が参照するため、作った後に変更しない */
export interface SelectionState {
    readonly mask: Mask | null;
    readonly floating: Floating | null;
}
export declare const NO_SELECTION: SelectionState;
/** 選択されている画素だけを覆うパス(キャンバス座標)。canvas の切り抜き(clip)に使う */
export declare function maskPath(m: Mask): Path2D;
/** src の、選択範囲の中の画素を、選択範囲の矩形(m.width × m.height)の canvas に取り出す */
export declare function extractMasked(src: Surface, m: Mask): Surface;
/** 選択範囲の中の画素を透明にする */
export declare function eraseMasked(target: Surface, m: Mask): void;
/**
 * src の rect の範囲を切り出した canvas を作る。m があれば、選択範囲の外の画素は透明にする
 * (docs/specs/selection.md の「コピー・カット・消去」)
 */
export declare function cropMasked(src: Surface, rect: PixelRect, m: Mask | null): Surface;
/** 浮いた状態の画像が、キャンバス座標で占める矩形(キャンバスの外を含む) */
export declare function floatingRect(f: Floating, x?: number, y?: number): PixelRect;
/**
 * レイヤーの画素から、浮いた状態を作る(docs/specs/selection.md の「移動」)。
 * 選択範囲があればその中の画素を、なければレイヤー全体を動かす画素にする。
 * duplicate が true なら、元の場所に画素を残す。レイヤーの画素は変更しない
 */
export declare function liftFloating(layer: Layer<Surface>, m: Mask | null, duplicate: boolean): Floating;
/** 2 つの矩形を囲む矩形を、キャンバスの範囲に切り詰める。範囲がなければ null */
export declare function unionWithin(a: PixelRect, b: PixelRect, canvas: {
    width: number;
    height: number;
}): PixelRect | null;
/**
 * レイヤーの rect の範囲を、浮いた状態の画像を (x, y) に置いた結果で描き直す。
 * rect は、前の位置と新しい位置の両方を含む範囲
 */
export declare function placeFloating(f: Floating, x: number, y: number, rect: PixelRect | null): void;
