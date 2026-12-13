/**
 * 読み取ったピクセル(RGBA。getImageData と同じく、乗算済みでない値)から、描画色にする色を求める。
 * 透明度は除く。完全に透明なピクセルには色がないため、null(描画色を変更しない)
 */
export declare function pickedColor(rgba: ArrayLike<number>): string | null;
/** ポインターの位置(キャンバスのピクセル座標)から、色を読み取るピクセルの座標を求める */
export declare function pickedPixel(point: {
    x: number;
    y: number;
}, canvas: {
    width: number;
    height: number;
}): {
    x: number;
    y: number;
} | null;
