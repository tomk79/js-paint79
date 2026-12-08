/** レイヤー画像として確保するピクセル数の合計の上限(16384 x 16384) */
export declare const MAX_OPEN_PIXELS: number;
/**
 * 確保するレイヤー画像のピクセル数の合計が、上限を超えるかどうか。
 * IHDR に巨大な大きさを記載した小さなファイル等で、過大なメモリを確保させられることを防ぐ。
 */
export declare function exceedsOpenPixelLimit(c: {
    width: number;
    height: number;
    layers: number;
}): boolean;
