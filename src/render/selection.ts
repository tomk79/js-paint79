// 選択範囲を使った画素の処理(DOM 依存)
// 仕様: docs/specs/selection.md
import type { PixelRect } from '../input/policy.js';
import type { Layer } from '../model/LayerStack.js';
import { maskRunsPath, type Mask } from '../model/selection.js';
import { cloneSurface, context, createSurface, type Surface } from './surface.js';

/**
 * 浮いた状態(docs/specs/selection.md の「浮いた状態」)。layer の画素は、常に base の上に image を
 * (x, y) に重ねたものと一致する。base と image は作った後に変更しない(履歴が参照するため)
 */
export interface Floating {
  readonly layer: Layer<Surface>;
  /** 動かす画素を取り除いた(複製の場合は取り除かない)レイヤーの画素。キャンバスと同じ大きさ */
  readonly base: Surface;
  /** 動かす画素。キャンバスの外にはみ出した部分も保持する */
  readonly image: Surface;
  readonly x: number;
  readonly y: number;
}

/** 選択範囲と浮いた状態。履歴が参照するため、作った後に変更しない */
export interface SelectionState {
  readonly mask: Mask | null;
  readonly floating: Floating | null;
}

export const NO_SELECTION: SelectionState = { mask: null, floating: null };

// 選択範囲の画素だけを覆うパス。マスクは変更しないため、マスクごとに 1 度だけ作る
const paths = new WeakMap<Mask, Path2D>();

/** 選択されている画素だけを覆うパス(キャンバス座標)。canvas の切り抜き(clip)に使う */
export function maskPath(m: Mask): Path2D {
  let path = paths.get(m);
  if (!path) {
    // 区間は重ならず、辺はすべて整数の座標にあるため、切り抜きの境界がにじまない
    path = new Path2D(maskRunsPath(m));
    paths.set(m, path);
  }
  return path;
}

/** 変換と合成を既定に戻した状態で、選択範囲で切り抜いて fn を実行する */
function withClip(target: Surface, m: Mask, fn: (ctx: CanvasRenderingContext2D) => void): void {
  const ctx = context(target);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clip(maskPath(m));
  fn(ctx);
  ctx.restore();
}

/** src の、選択範囲の中の画素を、選択範囲の矩形(m.width × m.height)の canvas に取り出す */
export function extractMasked(src: Surface, m: Mask): Surface {
  const out = createSurface(m.width, m.height);
  const ctx = context(out);
  ctx.translate(-m.x, -m.y);
  ctx.clip(maskPath(m));
  ctx.drawImage(src, 0, 0);
  return out;
}

/** 選択範囲の中の画素を透明にする */
export function eraseMasked(target: Surface, m: Mask): void {
  withClip(target, m, (ctx) => ctx.clearRect(m.x, m.y, m.width, m.height));
}

/**
 * src の rect の範囲を切り出した canvas を作る。m があれば、選択範囲の外の画素は透明にする
 * (docs/specs/selection.md の「コピー・カット・消去」)
 */
export function cropMasked(src: Surface, rect: PixelRect, m: Mask | null): Surface {
  const out = createSurface(rect.width, rect.height);
  const ctx = context(out);
  ctx.translate(-rect.x, -rect.y);
  if (m) ctx.clip(maskPath(m));
  ctx.drawImage(src, 0, 0);
  return out;
}

/** 浮いた状態の画像が、キャンバス座標で占める矩形(キャンバスの外を含む) */
export function floatingRect(f: Floating, x = f.x, y = f.y): PixelRect {
  return { x, y, width: f.image.width, height: f.image.height };
}

/**
 * レイヤーの画素から、浮いた状態を作る(docs/specs/selection.md の「移動」)。
 * 選択範囲があればその中の画素を、なければレイヤー全体を動かす画素にする。
 * duplicate が true なら、元の場所に画素を残す。レイヤーの画素は変更しない
 */
export function liftFloating(layer: Layer<Surface>, m: Mask | null, duplicate: boolean): Floating {
  const base = cloneSurface(layer.surface);
  if (m) {
    const image = extractMasked(layer.surface, m);
    if (!duplicate) eraseMasked(base, m);
    return { layer, base, image, x: m.x, y: m.y };
  }
  const image = cloneSurface(layer.surface);
  if (!duplicate) context(base).clearRect(0, 0, base.width, base.height);
  return { layer, base, image, x: 0, y: 0 };
}

/** 2 つの矩形を囲む矩形を、キャンバスの範囲に切り詰める。範囲がなければ null */
export function unionWithin(
  a: PixelRect,
  b: PixelRect,
  canvas: { width: number; height: number },
): PixelRect | null {
  const x0 = Math.max(0, Math.min(a.x, b.x));
  const y0 = Math.max(0, Math.min(a.y, b.y));
  const x1 = Math.min(canvas.width, Math.max(a.x + a.width, b.x + b.width));
  const y1 = Math.min(canvas.height, Math.max(a.y + a.height, b.y + b.height));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/**
 * レイヤーの rect の範囲を、浮いた状態の画像を (x, y) に置いた結果で描き直す。
 * rect は、前の位置と新しい位置の両方を含む範囲
 */
export function placeFloating(f: Floating, x: number, y: number, rect: PixelRect | null): void {
  if (!rect) return;
  const ctx = context(f.layer.surface);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.clip();
  ctx.clearRect(rect.x, rect.y, rect.width, rect.height);
  ctx.drawImage(f.base, 0, 0);
  ctx.drawImage(f.image, x, y);
  ctx.restore();
}
