// 画像の拡大・縮小(DOM 非依存)
// 仕様: docs/specs/api.md の「キャンバスサイズの変更(resize())」

/**
 * 元の画像の画素の位置。出力の位置 i(0 起点)に対し floor((i + 0.5) × 元の大きさ ÷ 新しい大きさ)。
 * 浮動小数点の誤差で境界の画素がずれないよう、整数の演算で求める
 */
function sourceIndices(src: number, dst: number): Int32Array {
  const out = new Int32Array(dst);
  for (let i = 0; i < dst; i++) {
    out[i] = Math.min(src - 1, Math.floor(((2 * i + 1) * src) / (2 * dst)));
  }
  return out;
}

/**
 * RGBA の画像を、補間せずに(最も近い画素の色で)拡大・縮小する。
 * 結果をブラウザによらず同じにするため、canvas の補間を使わずに計算する
 */
export function resampleNearest(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(dw * dh * 4);
  const xs = sourceIndices(sw, dw);
  const ys = sourceIndices(sh, dh);
  // 32 ビット単位で写す(RGBA の 4 チャンネルをそのまま)。Uint32Array は 4 バイト境界から始める必要がある
  const aligned = src.byteOffset % 4 === 0 ? src : src.slice();
  const from = new Uint32Array(aligned.buffer, aligned.byteOffset, sw * sh);
  const to = new Uint32Array(out.buffer);
  for (let y = 0; y < dh; y++) {
    const row = ys[y]! * sw;
    const base = y * dw;
    for (let x = 0; x < dw; x++) to[base + x] = from[row + xs[x]!]!;
  }
  return out;
}
