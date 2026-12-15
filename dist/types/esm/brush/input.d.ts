export interface TiltInput {
    altitudeAngle?: number | undefined;
    azimuthAngle?: number | undefined;
    tiltX: number;
    tiltY: number;
}
export interface Tilt {
    /** 高度角(π/2 で垂直) */
    altitude: number;
    /** 方位角(ペンが向いている方向) */
    azimuth: number;
}
/**
 * ペンの傾き。altitudeAngle / azimuthAngle がなければ、tiltX / tiltY から Pointer Events の仕様の式で換算する
 * (Firefox 等は altitudeAngle を通知しないため)
 */
export declare function tiltOf(e: TiltInput): Tilt;
export interface TimedPoint {
    /** クライアント座標(CSS ピクセル) */
    x: number;
    y: number;
    /** PointerEvent.timeStamp(ミリ秒) */
    t: number;
}
/** 筆圧のない入力で、動かす速さから筆圧を推定する */
export declare class PressureEstimator {
    #private;
    next(p: TimedPoint): number;
}
/** 筆圧 p の点の太さ。gamma は筆圧の曲線 c(P) = P^gamma の指数 */
export declare function brushSize(lineWidth: number, p: number, sizePressure: number, gamma: number): number;
/** 筆圧 p の点の濃さ */
export declare function brushOpacity(opacity: number, opacityPressure: number, p: number): number;
/** 傾きの度合い T'(0: 垂直 〜 1: 紙に寝かせた状態)に、ブラシの tilt を掛けた値 */
export declare function tiltAmount(altitude: number, tilt: number): number;
