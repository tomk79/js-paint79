/** 動力学を適用したストロークの点 */
export interface BrushPoint {
    /** キャンバスのピクセル座標 */
    x: number;
    y: number;
    /** 筆圧(0〜1) */
    p: number;
    /** 傾きの度合い T'(0〜1) */
    tilt: number;
    /** ブラシ先の向き(ラジアン) */
    angle: number;
    /** PointerEvent.timeStamp */
    t: number;
}
export declare function lerpPoint(a: BrushPoint, b: BrushPoint, t: number): BrushPoint;
/**
 * 入力の点をつないだ線に沿って、一定の間隔で点を打つ。
 * 間隔は最後に打った点から決め、端数の距離は次の入力に持ち越す。
 * 点の数や動かす速さによって、ブラシ先の密度が変わらないようにするため
 */
export declare class Sampler {
    #private;
    private readonly spacing;
    constructor(spacing: (p: BrushPoint) => number);
    push(p: BrushPoint, emit: (p: BrushPoint) => void): void;
}
