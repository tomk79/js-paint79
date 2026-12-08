/**
 * RGBA の画像を、補間せずに(最も近い画素の色で)拡大・縮小する。
 * 結果をブラウザによらず同じにするため、canvas の補間を使わずに計算する
 */
export declare function resampleNearest(src: Uint8ClampedArray, sw: number, sh: number, dw: number, dh: number): Uint8ClampedArray<ArrayBuffer>;
