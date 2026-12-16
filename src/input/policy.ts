// ポインター入力に関する判断ロジック(DOM 非依存)
// 仕様: docs/specs/api.md の「ポインター操作による描画」
import { POINTER_TYPES } from '../model/options.js';
import type { SelectionMode } from '../model/selection.js';

export interface StrokeWidthInput {
  lineWidth: number;
  pressureEnabled: boolean;
  pointerType: string;
  pressure: number;
}

/** ストロークの点における線の太さ */
export function strokeWidth(input: StrokeWidthInput): number {
  if (!input.pressureEnabled || input.pointerType !== 'pen') return input.lineWidth;
  return input.lineWidth * Math.min(1, Math.max(input.pressure, 0.1));
}

export interface PointerDownContext {
  pointerType: string;
  readOnly: boolean;
  pointerTypes: readonly string[];
  palmRejection: boolean;
  /** このインスタンスでペン入力を検出したことがあるか(今回の入力を含む) */
  penDetected: boolean;
  /** アクティブレイヤーに描画できるか(ロックされておらず、表示されている) */
  layerDrawable: boolean;
  pointerId: number;
  /** 描画中のストロークのポインターの種類。描画中でなければ null */
  activeStrokePointerType: string | null;
  /** 描画中のストロークのポインター ID。描画中でなければ null */
  activeStrokePointerId: number | null;
  /**
   * ドキュメントの内容を変更しない操作(スポイト、選択ツール)か。読み取り専用モードや、
   * 描画できないアクティブレイヤーでも使える(docs/specs/api.md の「スポイト」、docs/specs/selection.md の「選択ツール」)
   */
  nonEditing: boolean;
}

/**
 * pointerdown を受けたときの動作を決める。
 * - 'start': ストロークを開始する
 * - 'ignore': 無視する
 * - 'replace': 描画中のストロークを取り消し、このポインターでストロークを開始する
 */
export function decidePointerDown(
  c: PointerDownContext,
): 'start' | 'ignore' | 'replace' | 'restart' {
  // 描画中のポインターと同じ ID の pointerdown は、pointerup を取りこぼしたものとみなす
  if (c.activeStrokePointerId !== null && c.pointerId === c.activeStrokePointerId) return 'restart';
  if (c.readOnly && !c.nonEditing) return 'ignore';
  if (!(POINTER_TYPES as readonly string[]).includes(c.pointerType)) return 'ignore';
  if (!c.pointerTypes.includes(c.pointerType)) return 'ignore';
  if (c.palmRejection && c.pointerType === 'touch' && c.penDetected) return 'ignore';
  if (!c.layerDrawable && !c.nonEditing) return 'ignore';
  // 描画中のストロークと操作中のスポイトは、どちらも同時に 1 つだけ
  if (c.activeStrokePointerType !== null) {
    // 手のひらが先に触れていても、ペンで描き始められるようにする
    const palmFirst =
      c.palmRejection && c.activeStrokePointerType === 'touch' && c.pointerType === 'pen';
    return palmFirst ? 'replace' : 'ignore';
  }
  return 'start';
}

export interface ClientRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * クライアント座標を、キャンバスのピクセル座標に変換する。
 * rect は canvas の表示上の矩形(pixelRatio や表示倍率による拡大・縮小を含む)。
 */
export function toCanvasPoint(
  clientX: number,
  clientY: number,
  rect: ClientRectLike,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number } {
  const sx = rect.width > 0 ? canvasWidth / rect.width : 1;
  const sy = rect.height > 0 ? canvasHeight / rect.height : 1;
  return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
}

export interface StrokePoint {
  x: number;
  y: number;
  width: number;
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * ストロークが描画されうる範囲を、ピクセル単位で返す。
 * 始点は自身の太さの点として、各線分は両端の平均の太さで描かれる(render/stroke.ts)ので、それに合わせて計算する。
 * アンチエイリアスの分として 1 ピクセルの余白を含め、キャンバスの範囲に切り詰める。
 */
export function strokeBounds(
  points: readonly StrokePoint[],
  canvas: { width: number; height: number },
): PixelRect | null {
  const first = points[0];
  if (!first) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const include = (x: number, y: number, r: number) => {
    minX = Math.min(minX, x - r);
    minY = Math.min(minY, y - r);
    maxX = Math.max(maxX, x + r);
    maxY = Math.max(maxY, y + r);
  };
  include(first.x, first.y, first.width / 2);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const r = (a.width + b.width) / 4; // 平均の太さの半分
    include(a.x, a.y, r);
    include(b.x, b.y, r);
  }
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
  const x0 = clamp(Math.floor(minX - 1), canvas.width);
  const y0 = clamp(Math.floor(minY - 1), canvas.height);
  const x1 = clamp(Math.ceil(maxX + 1), canvas.width);
  const y1 = clamp(Math.ceil(maxY + 1), canvas.height);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export interface PointerMoveContext {
  /** 描画中のストロークのポインターか */
  isStrokePointer: boolean;
  pointerType: string;
  buttons: number;
}

/**
 * pointermove を受けたときの動作を決める。
 * マウスのボタンがすべて離されている場合は、pointerup を取りこぼしたものとしてストロークを確定する。
 */
export function decidePointerMove(c: PointerMoveContext): 'extend' | 'finish' | 'ignore' {
  if (!c.isStrokePointer) return 'ignore';
  if (c.pointerType === 'mouse' && c.buttons === 0) return 'finish';
  return 'extend';
}

export interface TouchDefaultContext {
  /** タッチイベントで変化した接触の Touch.touchType('stylus' / 'direct'。通知しないブラウザでは undefined) */
  touchTypes: readonly (string | undefined)[];
  readOnly: boolean;
  pointerTypes: readonly string[];
  /** ツールがスポイト・選択ツールか(これらは読み取り専用モードでも使える) */
  nonEditing: boolean;
}

/**
 * canvas 上のタッチイベント(touchstart / touchmove)の既定の動作を抑止するか。
 * iPadOS のスクリブル(手書き入力)や拡大鏡がペンの入力を先に受け取らないよう、ペンで描画できる間
 * (読み取り専用モードでも、スポイトを使える間を含む)の
 * ペンの接触でだけ抑止する。抑止すると click 等が発生しなくなるため、指の接触では抑止しない
 */
export function shouldSuppressTouchDefault(c: TouchDefaultContext): boolean {
  if ((c.readOnly && !c.nonEditing) || !c.pointerTypes.includes('pen')) return false;
  return c.touchTypes.includes('stylus');
}

/**
 * 選択ツールの合成モードを、ポインターを押した時点の修飾キーから決める
 * (docs/specs/selection.md の「選択ツール」)
 */
export function selectionModeFromModifiers(shift: boolean, alt: boolean): SelectionMode {
  if (shift && alt) return 'intersect';
  if (shift) return 'add';
  if (alt) return 'subtract';
  return 'replace';
}

/**
 * 移動の操作で動かす量(docs/specs/selection.md の「移動」)。画素がにじまないよう整数に四捨五入し、
 * Shift を押している間は、絶対値が大きい方向(同じ場合は横)だけに動かす
 */
export function constrainMove(dx: number, dy: number, shift: boolean): { dx: number; dy: number } {
  // -0 を 0 にする(Math.round(-0.4) は -0)
  const round = (v: number) => Math.round(v) + 0;
  if (!shift) return { dx: round(dx), dy: round(dy) };
  return Math.abs(dx) >= Math.abs(dy) ? { dx: round(dx), dy: 0 } : { dx: 0, dy: round(dy) };
}
