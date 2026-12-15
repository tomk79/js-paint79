// 描いた範囲の計算(DOM 非依存)
import type { PixelRect } from '../input/policy.js';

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
