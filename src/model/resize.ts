// キャンバスサイズの変更のオプションと、描画内容の配置(DOM 非依存)
// 仕様: docs/specs/api.md の「キャンバスサイズの変更(resize())」
import { validateEnum } from './options.js';

export const RESIZE_MODES = ['canvas', 'scale'] as const;
export const RESIZE_ANCHORS = [
  'top-left',
  'top',
  'top-right',
  'left',
  'center',
  'right',
  'bottom-left',
  'bottom',
  'bottom-right',
] as const;
export const RESIZE_INTERPOLATIONS = ['smooth', 'nearest'] as const;

export type ResizeMode = (typeof RESIZE_MODES)[number];
export type ResizeAnchor = (typeof RESIZE_ANCHORS)[number];
export type ResizeInterpolation = (typeof RESIZE_INTERPOLATIONS)[number];

export interface ResizeOptions {
  mode?: ResizeMode;
  anchor?: ResizeAnchor;
  interpolation?: ResizeInterpolation;
}

export type ResolvedResizeOptions = Required<ResizeOptions>;

/** resize() のオプションを検証し、既定値を補う */
export function normalizeResizeOptions(input: unknown): ResolvedResizeOptions {
  if (input === undefined) input = {};
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TypeError('options にはオブジェクトを指定してください');
  }
  const o = input as Record<string, unknown>;
  return {
    mode: o.mode === undefined ? 'canvas' : validateEnum(o.mode, RESIZE_MODES, 'mode'),
    anchor: o.anchor === undefined ? 'center' : validateEnum(o.anchor, RESIZE_ANCHORS, 'anchor'),
    interpolation:
      o.interpolation === undefined
        ? 'smooth'
        : validateEnum(o.interpolation, RESIZE_INTERPOLATIONS, 'interpolation'),
  };
}

/** 基準点の、横方向・縦方向の位置(0: 左・上、0.5: 中央、1: 右・下) */
function anchorRatio(anchor: ResizeAnchor): { x: number; y: number } {
  const x = anchor.endsWith('left') ? 0 : anchor.endsWith('right') ? 1 : 0.5;
  const y = anchor.startsWith('top') ? 0 : anchor.startsWith('bottom') ? 1 : 0.5;
  return { x, y };
}

/**
 * 余白を足す・端を切る場合に、元の描画内容をずらす量。
 * 描画内容がにじまないよう、整数(切り捨て)に丸める。
 */
export function anchorOffset(
  from: { width: number; height: number },
  to: { width: number; height: number },
  anchor: ResizeAnchor,
): { x: number; y: number } {
  const a = anchorRatio(anchor);
  return {
    x: Math.floor((to.width - from.width) * a.x),
    y: Math.floor((to.height - from.height) * a.y),
  };
}
