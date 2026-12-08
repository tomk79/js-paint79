// 読み込み・キャンバスサイズ変更時の上限(DOM 非依存)
// 仕様: docs/specs/api.md の「保存・読み込み」「キャンバスサイズの変更(resize())」

/** レイヤー画像として確保するピクセル数の合計の上限(16384 x 16384) */
export const MAX_OPEN_PIXELS = 16384 * 16384;

/**
 * 確保するレイヤー画像のピクセル数の合計が、上限を超えるかどうか。
 * IHDR に巨大な大きさを記載した小さなファイル等で、過大なメモリを確保させられることを防ぐ。
 */
export function exceedsOpenPixelLimit(c: {
  width: number;
  height: number;
  layers: number;
}): boolean {
  return c.width * c.height * c.layers > MAX_OPEN_PIXELS;
}
