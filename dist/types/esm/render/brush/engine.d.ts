import type { PixelRect } from '../../input/policy.js';
import type { RawSample } from '../../brush/stroke-input.js';
import { type Surface } from '../surface.js';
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
export declare class Bounds {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    include(x: number, y: number, r: number): void;
    merge(b: Bounds): void;
    rect(width: number, height: number): PixelRect | null;
}
/**
 * レイヤーの rect の範囲を、ストローク開始前の内容(backup)に戻してから、
 * ストロークの結果(buffer)を濃さ alpha で重ねる
 */
export declare function composeRect(layer: Surface, backup: Surface, buffer: Surface, rect: PixelRect, alpha: number): void;
