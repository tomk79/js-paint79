import type { BrushSettingsMap } from '../../brush/settings.js';
import type { Tool } from '../../model/options.js';
import type { Surface } from '../surface.js';
import type { BrushEngine } from './engine.js';
export type { BrushEngine } from './engine.js';
export interface BrushContext {
    layer: Surface;
    /** ストローク開始前のレイヤーの内容 */
    backup: Surface;
    color: string;
    lineWidth: number;
    /** ストロークの開始時点の設定 */
    settings: BrushSettingsMap;
    /** ペンの入力か */
    pen: boolean;
    /** 描画を制限する範囲(選択範囲)。null なら制限しない */
    clip: Path2D | null;
}
/** ブラシのツールであればそのエンジンを、ペン・消しゴムであれば null を返す */
export declare function createBrushEngine(tool: Tool, ctx: BrushContext): BrushEngine | null;
