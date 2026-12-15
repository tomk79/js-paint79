// ブラシの描画エンジンを、ツールに応じて作る(DOM 依存)
import type { BrushSettingsMap } from '../../brush/settings.js';
import type { Tool } from '../../model/options.js';
import type { Surface } from '../surface.js';
import type { BrushEngine } from './engine.js';
import { GPenEngine } from './gpen.js';
import { PencilEngine } from './pencil.js';
import { WatercolorEngine } from './watercolor.js';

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
}

/** ブラシのツールであればそのエンジンを、ペン・消しゴムであれば null を返す */
export function createBrushEngine(tool: Tool, ctx: BrushContext): BrushEngine | null {
  const base = { layer: ctx.layer, backup: ctx.backup, color: ctx.color, lineWidth: ctx.lineWidth };
  switch (tool) {
    case 'gpen':
      return new GPenEngine({ ...base, settings: { ...ctx.settings.gpen } });
    case 'pencil':
      return new PencilEngine({ ...base, settings: { ...ctx.settings.pencil } });
    case 'watercolor':
      return new WatercolorEngine({
        ...base,
        settings: { ...ctx.settings.watercolor },
        pen: ctx.pen,
      });
    default:
      return null;
  }
}
