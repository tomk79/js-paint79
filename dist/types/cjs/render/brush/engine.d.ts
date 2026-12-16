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
export declare function composeRect(layer: Surface, backup: Surface, buffer: Surface, rect: PixelRect, alpha: number, clip?: Path2D | null): void;
