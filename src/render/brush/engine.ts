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
}

/** 描いた範囲(浮動小数点の座標)を、少し広げた整数の矩形にする。アンチエイリアスの分を含めるため */
export class Bounds {
  minX = Infinity;
  minY = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;

  include(x: number, y: number, r: number): void {
    this.minX = Math.min(this.minX, x - r);
    this.minY = Math.min(this.minY, y - r);
    this.maxX = Math.max(this.maxX, x + r);
    this.maxY = Math.max(this.maxY, y + r);
  }

  merge(b: Bounds): void {
    this.minX = Math.min(this.minX, b.minX);
    this.minY = Math.min(this.minY, b.minY);
    this.maxX = Math.max(this.maxX, b.maxX);
    this.maxY = Math.max(this.maxY, b.maxY);
  }

  rect(width: number, height: number): PixelRect | null {
    if (!(this.minX <= this.maxX)) return null;
    const x0 = Math.max(0, Math.floor(this.minX - 2));
    const y0 = Math.max(0, Math.floor(this.minY - 2));
    const x1 = Math.min(width, Math.ceil(this.maxX + 2));
    const y1 = Math.min(height, Math.ceil(this.maxY + 2));
    if (x1 <= x0 || y1 <= y0) return null;
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  }
}

/**
 * レイヤーの rect の範囲を、ストローク開始前の内容(backup)に戻してから、
 * ストロークの結果(buffer)を濃さ alpha で重ねる
 */
export function composeRect(
  layer: Surface,
  backup: Surface,
  buffer: Surface,
  rect: PixelRect,
  alpha: number,
): void {
  const { x, y, width: w, height: h } = rect;
  const ctx = context(layer);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(x, y, w, h);
  ctx.drawImage(backup, x, y, w, h, x, y, w, h);
  ctx.globalAlpha = alpha;
  ctx.drawImage(buffer, x, y, w, h, x, y, w, h);
  ctx.restore();
}
