// スポイトに関する判断ロジック(DOM 非依存)
// 仕様: docs/specs/api.md の「スポイト」

const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0');

/**
 * 読み取ったピクセル(RGBA。getImageData と同じく、乗算済みでない値)から、描画色にする色を求める。
 * 透明度は除く。完全に透明なピクセルには色がないため、null(描画色を変更しない)
 */
export function pickedColor(rgba: ArrayLike<number>): string | null {
  if ((rgba[3] ?? 0) === 0) return null;
  const r = rgba[0] ?? 0;
  const g = rgba[1] ?? 0;
  const b = rgba[2] ?? 0;
  return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
}

/** ポインターの位置(キャンバスのピクセル座標)から、色を読み取るピクセルの座標を求める */
export function pickedPixel(
  point: { x: number; y: number },
  canvas: { width: number; height: number },
): { x: number; y: number } | null {
  const x = Math.floor(point.x);
  const y = Math.floor(point.y);
  // 押したままキャンバスの外へ動かした場合は、端のピクセルを読まずに描画色をそのままにする
  const inside = x >= 0 && y >= 0 && x < canvas.width && y < canvas.height;
  return inside ? { x, y } : null;
}
