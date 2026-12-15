import { Bounds } from './bounds.js';
/** 紙のうち色が乗る割合(grain が 1 の場合)。筆圧が弱い・寝かせているほど、紙の山だけに乗る */
export declare function pencilLevel(p: number, t: number): number;
export interface PencilTip {
    /** 向きに沿った半径 */
    rx: number;
    /** 向きと直交する半径 */
    ry: number;
    /** 濃さに掛ける係数 */
    density: number;
}
/** 太さ size、傾き T' のブラシ先。寝かせると芯の腹が紙に当たり、向きに沿って長く、薄くなる */
export declare function pencilTip(size: number, t: number): PencilTip;
/** ブラシ先を打つ点 */
export interface PencilDab {
    x: number;
    y: number;
    /** 筆圧 */
    p: number;
    /** 傾きの度合い T' */
    tilt: number;
    /** ブラシ先の向き(ラジアン) */
    angle: number;
}
/** ブラシ先を打つ間隔。ブラシ先の長さに比例させ、点の数によって濃さが変わらないようにする */
export declare function pencilSpacing(size: number, tilt: number): number;
/**
 * 1 本のストロークの濃さのマップ。ブラシ先を打つたびに、各ピクセルの濃さを、紙の凹凸で決まる上限に近づける。
 * 上限を超えないので、1 本のストロークの中で何度なぞっても、ブラシ先の濃さの最大値より濃くならない
 */
export declare class PencilCoverage {
    #private;
    /** ストローク全体で変更した範囲 */
    readonly bounds: Bounds;
    constructor(width: number, height: number, grain: number);
    /** ピクセル (x, y) の濃さ(0〜1) */
    at(x: number, y: number): number;
    /** 濃さのマップ(行優先、幅 width) */
    get data(): Float32Array;
    /** 前回呼び出してから変更した範囲を返し、空にする */
    takeDirty(): Bounds;
    /** 太さ size、濃さ opacity のブラシ先を打つ */
    dab(pt: PencilDab, size: number, opacity: number): void;
}
