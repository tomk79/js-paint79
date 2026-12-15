import { type Tilt } from './input.js';
import type { BrushPoint } from './sampler.js';
export interface RawSample {
    /** キャンバスのピクセル座標 */
    x: number;
    y: number;
    /** クライアント座標(速さの計算に使う) */
    cx: number;
    cy: number;
    /** PointerEvent.timeStamp */
    t: number;
    /** ペンの筆圧。筆圧を使わない場合は null */
    pressure: number | null;
    /** ペンの傾き。傾きの情報がない場合は null */
    tilt: Tilt | null;
}
/** 1 本のストロークの入力を、筆圧・傾き・手ブレ補正を適用したブラシの点に変換する */
export declare class StrokeInput {
    #private;
    private readonly opts;
    constructor(opts: {
        smoothing: number;
        tilt: number;
    });
    push(s: RawSample): BrushPoint;
    /**
     * ポインターを離した位置の点。位置だけを使い、筆圧と傾きは直前の点の値を使う
     * (ペンを離した瞬間の筆圧は 0 になるため)
     */
    finish(s: RawSample): BrushPoint;
}
