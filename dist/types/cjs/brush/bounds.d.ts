import type { PixelRect } from '../input/policy.js';
/** 描いた範囲(浮動小数点の座標)を、少し広げた整数の矩形にする。アンチエイリアスの分を含めるため */
export declare class Bounds {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    include(x: number, y: number, r: number): void;
    merge(b: Bounds): void;
    rect(width: number, height: number): PixelRect | null;
}
