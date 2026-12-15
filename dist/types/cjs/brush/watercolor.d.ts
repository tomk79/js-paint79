import { Bounds } from './bounds.js';
import type { WatercolorSettings } from './settings.js';
import { type RawSample } from './stroke-input.js';
import type { PixelRect } from '../input/policy.js';
export type Rgb = readonly [number, number, number];
/** 絵の具を、量で重み付けして混ぜた色(sRGB、0〜255) */
export declare function mixPaint(paints: readonly {
    rgb: Rgb;
    amount: number;
}[]): [number, number, number];
/** 太さ size、傾き T' の筆の形。rx は向きに沿った半径、ry は直交する半径 */
export declare function watercolorTip(size: number, tilt: number, pen: boolean): {
    rx: number;
    ry: number;
};
/** にじみの計算 1 回あたりの時間(ミリ秒) */
export declare const STEP_MS = 16;
/** 乾くまでに行うにじみの計算の回数 */
export declare function dryingSteps(water: number): number;
export interface WatercolorStrokeOptions {
    /** キャンバスのピクセルサイズ */
    width: number;
    height: number;
    /** ストローク前のアクティブレイヤーの、矩形の範囲の RGBA(行優先)。混色に使うのはこのレイヤーだけ */
    read: (x: number, y: number, width: number, height: number) => Uint8ClampedArray;
    /** 描画色(sRGB と不透明度、0〜255) */
    color: readonly [number, number, number, number];
    lineWidth: number;
    /** ペンの入力か(筆の形を、ペンの傾きで決めるか、動かす向きで決めるか) */
    pen: boolean;
    /** ストロークの開始時点の設定 */
    settings: WatercolorSettings;
}
/**
 * 水彩の 1 本のストローク。水と色素をセルごとに計算し、にじみ・縁の色溜まり・色むら・混色を表す。
 * 計算は入力の時刻と決まった回数だけで進めるので、同じ入力からは同じ結果になる
 */
export declare class WatercolorStroke {
    #private;
    /** 変化した範囲(ストローク全体) */
    readonly bounds: Bounds;
    constructor(options: WatercolorStrokeOptions);
    /** 乾燥中か(ポインターを離した後、乾くまでの間) */
    get drying(): boolean;
    add(samples: readonly RawSample[]): void;
    /** ポインターを離した。up は離した位置(取りこぼしによる確定では null)、now は離した時刻 */
    end(up: RawSample | null, now: number): void;
    /**
     * 時刻 now までの乾燥の計算を、最大 maxSteps 回進める。行った回数を返す。
     * 遅れても飛ばさず、乾くまでの計算の回数を一定に保つ(待っても一気に乾かしても、結果を同じにするため)
     */
    advance(now: number, maxSteps?: number): number;
    /** 残りの乾燥の計算を一気に行い、乾かす */
    dryAll(): void;
    /** 前回呼び出してから表示が変わった範囲(キャンバスの座標)を返す */
    takeChanged(): PixelRect | null;
    /** キャンバスの矩形の範囲の、今の色(RGBA、行優先) */
    render(rect: PixelRect): Uint8ClampedArray<ArrayBuffer>;
}
