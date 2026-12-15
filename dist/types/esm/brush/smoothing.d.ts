export interface XY {
    x: number;
    y: number;
}
/** ストロークの位置を、指数移動平均でポインターの位置に追従させる */
export declare class Smoother {
    #private;
    private readonly smoothing;
    constructor(smoothing: number);
    push(x: number, y: number, t: number): XY;
    /** ポインターを離した位置まで追いつかせる */
    finish(x: number, y: number): XY;
}
