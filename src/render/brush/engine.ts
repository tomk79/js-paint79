// ブラシの描画エンジンの共通部分(DOM 依存)
import type { PixelRect } from '../../input/policy.js';
import type { RawSample } from '../../brush/stroke-input.js';
import { context, type Surface } from '../surface.js';

/** 1 本のストロークを描くブラシ */
export interface BrushEngine {
  /** 入力の点を追加して、レイヤーに描く */
  add(samples: readonly RawSample[]): void;
  /** ポインターを離した。up は離した位置で、pointerup の取りこぼしによる確定では null */
  end(up: RawSample | null): void;
  /** このストロークで変更した範囲。何も描いていなければ null */
  dirtyRect(): PixelRect | null;
  /** ポインターを離した後、乾くまでの間か(水彩) */
  isDrying?(): boolean;
  /** 時刻 now(requestAnimationFrame の時刻)までの乾燥を進めて、レイヤーに描く */
  advance?(now: number): void;
  /** 残りの乾燥を一気に行って乾かし、レイヤーに描く */
  dryAll?(): void;
}

/**
 * レイヤーの rect の範囲を、ストローク開始前の内容(backup)に戻してから、
 * ストロークの結果(buffer)を濃さ alpha で重ねる。
 * clip があれば、その範囲(選択範囲)の外は変更しない(docs/specs/selection.md の「描画の制限」)
 */
export function composeRect(
  layer: Surface,
  backup: Surface,
  buffer: Surface,
  rect: PixelRect,
  alpha: number,
  clip: Path2D | null = null,
): void {
  const { x, y, width: w, height: h } = rect;
  const ctx = context(layer);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // 範囲の外の画素は一度も変更しないため、ストローク開始前の内容のまま残る
  if (clip) ctx.clip(clip);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(x, y, w, h);
  ctx.drawImage(backup, x, y, w, h, x, y, w, h);
  ctx.globalAlpha = alpha;
  ctx.drawImage(buffer, x, y, w, h, x, y, w, h);
  ctx.restore();
}
