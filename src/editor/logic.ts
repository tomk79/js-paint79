// Paint79Editor の判断ロジック(DOM 非依存)
// 仕様: docs/specs/editor.md
import type { BlendMode } from '../index.js';
import type { MessageKey } from './messages.js';

/**
 * レイヤーパネルで選べる合成モード(docs/specs/api.md で定義された 6 種類)。
 * ファイル形式の内部の定数に依存せず、公開されている型で値を制約する
 */
export const BLEND_MODE_OPTIONS = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
] as const satisfies readonly BlendMode[];

export type LayoutMode = 'standard' | 'compact';

/** 標準レイアウトにする最小の大きさ(CSS のコンテナクエリと同じ値にすること) */
export const STANDARD_MIN_WIDTH = 640;
export const STANDARD_MIN_HEIGHT = 480;

export function layoutMode(width: number, height: number): LayoutMode {
  return width >= STANDARD_MIN_WIDTH && height >= STANDARD_MIN_HEIGHT ? 'standard' : 'compact';
}

/** キャンバスを描画エリアに収める表示倍率。拡大はしない(docs/specs/editor.md の「描画エリア」) */
export function fitScale(areaW: number, areaH: number, w: number, h: number): number {
  return Math.max(0, Math.min(1, areaW / w, areaH / h));
}

/** 表示倍率の段階(docs/specs/editor.md の「表示倍率」) */
export const ZOOM_STEPS = [0.1, 0.25, 1 / 3, 0.5, 2 / 3, 1, 1.5, 2, 3, 4, 6, 8, 12, 16] as const;
/** 表示倍率の範囲(ZOOM_STEPS の最初と最後) */
export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 16;

/** 浮動小数点の誤差で、現在の段階と同じ値を「隣の段階」とみなさないための許容誤差(相対) */
const ZOOM_EPSILON = 1e-9;

/** 表示倍率の隣の段階。direction は 1 で拡大、-1 で縮小。それ以上進めない場合は null */
export function zoomStep(scale: number, direction: 1 | -1): number | null {
  if (direction > 0) {
    return ZOOM_STEPS.find((s) => s > scale * (1 + ZOOM_EPSILON)) ?? null;
  }
  return [...ZOOM_STEPS].reverse().find((s) => s < scale * (1 - ZOOM_EPSILON)) ?? null;
}

export interface Size {
  width: number;
  height: number;
}

/** 描画エリアでのキャンバスの表示。x, y は描画エリアの左上から見た、キャンバスの左上の位置(CSS ピクセル) */
export interface View {
  scale: number;
  x: number;
  y: number;
}

/**
 * 1 方向について、キャンバスの表示上の大きさ(size × scale)が描画エリアより大きいか。
 * 画面に合わせた倍率(area / size)で表示した場合に、浮動小数点の誤差で area をわずかに超えることが
 * あるため、1/1000 CSS ピクセル未満の差ははみ出しとみなさない
 */
export function overflows(size: number, scale: number, area: number): boolean {
  return size * scale - area > 1e-3;
}

/** 1 方向の表示位置。描画エリア以下なら中央、大きければ余白が見えない範囲に収める */
function clampAxis(pos: number, size: number, scale: number, area: number): number {
  const displayed = size * scale;
  if (!overflows(size, scale, area)) return (area - displayed) / 2;
  return Math.min(0, Math.max(area - displayed, pos));
}

/** 表示位置を、docs/specs/editor.md の「表示位置」の制約に収める */
export function clampView(view: View, area: Size, canvas: Size): View {
  return {
    scale: view.scale,
    x: clampAxis(view.x, canvas.width, view.scale, area.width),
    y: clampAxis(view.y, canvas.height, view.scale, area.height),
  };
}

/** 描画エリアの (cx, cy) にあるキャンバス上の点を動かさずに、表示倍率を scale にする */
export function zoomAround(view: View, scale: number, cx: number, cy: number): View {
  const ratio = scale / view.scale;
  return { scale, x: cx - (cx - view.x) * ratio, y: cy - (cy - view.y) * ratio };
}

/** 表示倍率を範囲に収める。fit は画面に合わせた表示の倍率(それより小さい場合は下限になる) */
export function clampZoom(scale: number, fit: number): number {
  return Math.min(ZOOM_MAX, Math.max(Math.min(ZOOM_MIN, fit), scale));
}

/** 画面に合わせた表示(docs/specs/editor.md の「画面に合わせる」) */
export function fitView(area: Size, canvas: Size): View {
  const scale = fitScale(area.width, area.height, canvas.width, canvas.height);
  return clampView({ scale, x: 0, y: 0 }, area, canvas);
}

/** ホイールの回転量をピクセルに換算する。deltaMode は WheelEvent.deltaMode(0: ピクセル、1: 行、2: ページ) */
function wheelPixels(delta: number, deltaMode: number, pageSize: number): number {
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * pageSize;
  return delta;
}

/** 修飾キーを押しながらのホイールで、表示倍率に掛ける係数。回転量に応じて連続的に拡縮する */
export function wheelZoomFactor(deltaY: number, deltaMode: number, pageSize: number): number {
  return Math.exp(-wheelPixels(deltaY, deltaMode, pageSize) * 0.002);
}

/** 修飾キーのないホイールで、表示位置(キャンバスの位置)を動かす量 */
export function wheelPan(
  deltaX: number,
  deltaY: number,
  deltaMode: number,
  shift: boolean,
  pageSize: number,
): { dx: number; dy: number } {
  let x = wheelPixels(deltaX, deltaMode, pageSize);
  let y = wheelPixels(deltaY, deltaMode, pageSize);
  // Shift + ホイールを横方向に変換しないブラウザ・OS では、縦の回転量を横に使う
  if (shift && x === 0) [x, y] = [y, 0];
  // 0 - v とするのは、-0 を作らないため
  return { dx: 0 - x, dy: 0 - y };
}

/**
 * ピクセルを補間せずに表示するか。画像の 1 ピクセルが 2 × 2 デバイスピクセル以上に
 * 拡大される場合(docs/specs/editor.md の「ドット表示」)
 */
export function isPixelated(scale: number, devicePixelRatio: number, pixelRatio: number): boolean {
  return (scale * devicePixelRatio) / pixelRatio >= 2;
}

/** 表示倍率を、UI の言語の書式で百分率の整数にする */
export function formatZoom(scale: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
    scale,
  );
}

export interface KeyInput {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  isComposing: boolean;
  /** フォーカスがテキストの入力欄にあるか */
  inTextField: boolean;
}

export type ShortcutAction =
  | 'undo'
  | 'redo'
  | 'pen'
  | 'eraser'
  | 'eyedropper'
  | 'drawingTool'
  | 'escape'
  | 'zoomIn'
  | 'zoomOut'
  | 'zoomFit'
  | 'zoom100'
  | 'marquee'
  | 'lasso'
  | 'move'
  | 'selectAll'
  | 'deselect'
  | 'invertSelection'
  | 'cut'
  | 'copy'
  | 'copyMerged'
  | 'paste'
  | 'pasteInPlace'
  | 'eraseSelection';

/** Mod を押しているときの、選択範囲のショートカット(Shift なし・あり) */
const MOD_LETTERS: Record<string, [ShortcutAction | null, ShortcutAction | null]> = {
  z: ['undo', 'redo'],
  a: ['selectAll', null],
  d: ['deselect', null],
  i: [null, 'invertSelection'],
  x: ['cut', null],
  c: ['copy', 'copyMerged'],
  v: ['paste', 'pasteInPlace'],
};

/** 修飾キーなしの文字のショートカット */
const PLAIN_LETTERS: Record<string, ShortcutAction> = {
  b: 'pen',
  e: 'eraser',
  i: 'eyedropper',
  m: 'marquee',
  l: 'lasso',
  v: 'move',
};

/**
 * ショートカットとして扱う文字。ラテン文字の配列では key の文字を使い(AZERTY 等で位置が異なるため)、
 * それ以外の配列(キリル文字等)では物理キーの位置(code)から求める
 */
function letterOf(input: KeyInput): string | null {
  if (/^[a-z]$/i.test(input.key)) return input.key.toLowerCase();
  const m = /^Key([A-Z])$/.exec(input.code);
  return m ? m[1]!.toLowerCase() : null;
}

/**
 * ショートカットとして扱う数字。数字を Shift なしで入力できない配列(AZERTY 等)では key が数字に
 * ならないため、数字のキーの位置(code)から求める
 */
function digitOf(input: KeyInput): string | null {
  if (/^[0-9]$/.test(input.key)) return input.key;
  const m = /^(?:Digit|Numpad)([0-9])$/.exec(input.code);
  return m ? m[1]! : null;
}

/** Mod を押しているときの、表示倍率のショートカット */
function zoomShortcut(input: KeyInput): ShortcutAction | null {
  // + を入力するキーは配列によって異なり、Shift が必要な場合もある(日本語配列では Shift + ;)
  if (['+', '=', ';'].includes(input.key)) return 'zoomIn';
  if (input.shiftKey) return null;
  if (input.key === '-') return 'zoomOut';
  const digit = digitOf(input);
  if (digit === '0') return 'zoomFit';
  if (digit === '1') return 'zoom100';
  return null;
}

/** キー入力をショートカットの操作に対応付ける(docs/specs/editor.md の「ショートカット」) */
export function decideShortcut(input: KeyInput, isMac: boolean): ShortcutAction | null {
  if (input.isComposing || input.inTextField || input.altKey) return null;
  const mod = isMac ? input.metaKey : input.ctrlKey;
  // Mod でない側の Ctrl / Cmd は、上表にない修飾キーとして扱う
  const otherMod = isMac ? input.ctrlKey : input.metaKey;
  if (input.key === 'Escape') {
    return mod || otherMod || input.shiftKey ? null : 'escape';
  }
  if (input.key === 'Delete' || input.key === 'Backspace') {
    return input.ctrlKey || input.metaKey || input.shiftKey ? null : 'eraseSelection';
  }
  if (mod && !otherMod) {
    const zoom = zoomShortcut(input);
    if (zoom) return zoom;
  }
  const letter = letterOf(input);
  if (letter === null) return null;
  if (!isMac && input.ctrlKey && !input.metaKey && !input.shiftKey && letter === 'y') {
    return 'redo';
  }
  if (otherMod) return null;
  if (mod) {
    const pair = MOD_LETTERS[letter];
    return pair ? pair[input.shiftKey ? 1 : 0] : null;
  }
  if (input.shiftKey) return letter === 'b' ? 'drawingTool' : null;
  return PLAIN_LETTERS[letter] ?? null;
}

/**
 * 矢印キーで画素を動かす量(docs/specs/editor.md の「ショートカット」)。Shift を押すと 10 ピクセル。
 * 矢印キーでない場合、上表にない修飾キーが押されている場合は null
 */
export function nudgeOffset(input: KeyInput): { dx: number; dy: number } | null {
  if (input.isComposing || input.inTextField) return null;
  if (input.ctrlKey || input.metaKey || input.altKey) return null;
  const step = input.shiftKey ? 10 : 1;
  switch (input.key) {
    case 'ArrowLeft':
      return { dx: -step, dy: 0 };
    case 'ArrowRight':
      return { dx: step, dy: 0 };
    case 'ArrowUp':
      return { dx: 0, dy: -step };
    case 'ArrowDown':
      return { dx: 0, dy: step };
    default:
      return null;
  }
}

/** 選択ツール(コンパクトレイアウトの「選択ツール」で選ぶツール)。この順に並べる */
export const SELECTION_TOOLS = ['marquee', 'lasso', 'move'] as const;
export type SelectionToolName = (typeof SELECTION_TOOLS)[number];

export function isSelectionTool(tool: string): tool is SelectionToolName {
  return (SELECTION_TOOLS as readonly string[]).includes(tool);
}

/** 選択範囲のメニューの項目(docs/specs/editor.md の「選択範囲のメニュー」)。この順に並べる */
export const SELECTION_MENU_ITEMS = [
  'selectAll',
  'deselect',
  'invertSelection',
  'cut',
  'copy',
  'copyMerged',
  'paste',
  'pasteInPlace',
  'eraseSelection',
] as const;
export type SelectionMenuItem = (typeof SELECTION_MENU_ITEMS)[number];

export interface SelectionMenuInput {
  hasSelection: boolean;
  /** 選択範囲がすべてキャンバスの外にあるか(hasSelection() が true で、getSelectionBounds() が null) */
  outside: boolean;
  readOnly: boolean;
  /** アクティブレイヤーがロックされておらず、表示されているか */
  layerDrawable: boolean;
}

/** 選択範囲のメニューの各項目が有効か */
export function selectionMenuState(c: SelectionMenuInput): Record<SelectionMenuItem, boolean> {
  const cut = !c.readOnly && c.layerDrawable && !c.outside;
  return {
    selectAll: true,
    deselect: c.hasSelection,
    invertSelection: c.hasSelection,
    cut,
    copy: !c.outside,
    copyMerged: !c.outside,
    paste: !c.readOnly,
    pasteInPlace: !c.readOnly,
    eraseSelection: cut && c.hasSelection,
  };
}

/**
 * 貼り付ける画像を探す順(docs/specs/editor.md の「クリップボード」)。
 * - internalInPlace: エディタの中の画像を、保存した位置に貼る
 * - internal: エディタの中の画像を貼る
 * - system: システムのクリップボードの画像を探し、なければエディタの中の画像を貼る
 * internal は、エディタの中のクリップボード(synced はシステムに書き込めたか)。空なら null
 */
export function pastePlan(
  inPlace: boolean,
  internal: { synced: boolean } | null,
): 'internalInPlace' | 'internal' | 'system' {
  if (internal && inPlace) return 'internalInPlace';
  // システムのクリップボードにある画像は、このエディタでコピーしたものではないため
  if (internal && !internal.synced) return 'internal';
  return 'system';
}

/**
 * 貼り付ける位置。画像の中心を、描画エリアの中央に表示しているキャンバス上の点に合わせ、整数に丸める。
 * view は CSS ピクセル、戻り値はキャンバスのピクセル
 */
export function pastePosition(
  view: View,
  area: Size,
  pixelRatio: number,
  image: Size,
): { x: number; y: number } {
  const cx = ((area.width / 2 - view.x) / view.scale) * pixelRatio;
  const cy = ((area.height / 2 - view.y) / view.scale) * pixelRatio;
  return { x: Math.floor(cx - image.width / 2), y: Math.floor(cy - image.height / 2) };
}

/** 押している間、ドラッグで表示位置を移動するキー(Space)か */
export function isHandKey(input: KeyInput): boolean {
  if (input.isComposing || input.inTextField) return false;
  if (input.ctrlKey || input.metaKey || input.altKey || input.shiftKey) return false;
  return input.key === ' ';
}

/** レイヤーパネルの操作の有効・無効。edit は名前・表示・不透明度・合成モード・ロックの変更 */
export interface LayerActions {
  add: boolean;
  duplicate: boolean;
  remove: boolean;
  mergeDown: boolean;
  moveUp: boolean;
  moveDown: boolean;
  edit: boolean;
}

/** レイヤーは背面から前面の順(getLayers() と同じ)で渡す */
export function layerActions(
  layers: readonly { id: string }[],
  activeId: string,
  readOnly: boolean,
): LayerActions {
  const index = layers.findIndex((l) => l.id === activeId);
  const editable = !readOnly && index >= 0;
  const notBottom = editable && index > 0;
  return {
    add: !readOnly,
    duplicate: editable,
    remove: editable && layers.length > 1,
    mergeDown: notBottom,
    moveUp: editable && index < layers.length - 1,
    moveDown: notBottom,
    edit: editable,
  };
}

/** UI で選べる線の太さの範囲 */
export const LINE_WIDTH_MIN = 1;
export const LINE_WIDTH_MAX = 100;

/** 線の太さの表示値。範囲外・整数でない値は丸めて表示する(値そのものは変更しない) */
export function displayLineWidth(w: number): number {
  return Math.min(LINE_WIDTH_MAX, Math.max(LINE_WIDTH_MIN, Math.round(w)));
}

export function opacityToPercent(opacity: number): number {
  return Math.round(opacity * 100);
}

export function percentToOpacity(percent: number): number {
  return percent / 100;
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0');

/**
 * canvas の fillStyle が返す正規化済みの色(#rrggbb または rgb()/rgba())を、透明度を除いた
 * #rrggbb にする。<input type="color"> が扱えるのは #rrggbb だけのため
 */
export function hexColor(normalized: string): string {
  if (/^#[0-9a-f]{6}$/i.test(normalized)) return normalized.toLowerCase();
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(normalized);
  if (!m) return '#000000';
  return `#${[m[1], m[2], m[3]].map((v) => hex2(Math.min(255, Number(v)))).join('')}`;
}

export const COLOR_SCHEMES = ['auto', 'light', 'dark'] as const;
export type ColorScheme = (typeof COLOR_SCHEMES)[number];

export function validateColorScheme(value: unknown, name = 'colorScheme'): ColorScheme {
  if (typeof value !== 'string') throw new TypeError(`${name} には文字列を指定してください`);
  if (!(COLOR_SCHEMES as readonly string[]).includes(value)) {
    throw new RangeError(`${name} には auto, light, dark のいずれかを指定してください: ${value}`);
  }
  return value as ColorScheme;
}

/** ツールバー内で矢印キー等を押したときに、フォーカスを移す項目のインデックス */
export function nextToolbarIndex(
  current: number,
  count: number,
  key: string,
  rtl: boolean,
): number | null {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  // 右から左の言語では、ツールバーの並びが左右反転するため、矢印の向きも反転する
  const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
  const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward) return (current + 1) % count;
  if (key === backward) return (current - 1 + count) % count;
  return null;
}

/**
 * 画像サイズのダイアログの幅・高さの入力。1 以上の整数でなければ null。
 * Number() は '1e3' や前後の空白以外の表記も受け付けるため、ASCII の数字だけを許す
 */
export function parseSizeInput(text: string): number | null {
  const t = text.trim();
  if (!/^[0-9]+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) && n >= 1 ? n : null;
}

/**
 * 縦横比を保つ場合の、もう一方の値。比率は入力中の値ではなく現在のキャンバスサイズから求める
 * (入力を繰り返しても、丸めの誤差が積み重ならないようにするため)
 */
export function aspectSize(
  changed: 'width' | 'height',
  value: number,
  current: { width: number; height: number },
): number {
  const [other, base] =
    changed === 'width' ? [current.height, current.width] : [current.width, current.height];
  // 比率を先に求めると、浮動小数点の誤差でちょうど .5 の値が切り捨てられることがあるため、
  // 整数どうしを掛けてから割る
  return Math.max(1, Math.round((value * other) / base));
}

export interface OperationStartInput {
  tool: string;
  /** キャンバスを押したか(描画エリアの余白ではなく) */
  onCanvas: boolean;
  pointerType: string;
  button: number;
  pointerTypes: readonly string[];
  palmRejection: boolean;
  /** ペン入力を検出したことがあるか(今回の入力を含む) */
  penDetected: boolean;
  /** 記録中の操作(ストローク・スポイト・選択・移動)のポインターの種類。操作中でなければ null */
  activeType: string | null;
  readOnly: boolean;
  /** アクティブレイヤーがロックされておらず、表示されているか */
  layerDrawable: boolean;
}

/**
 * pointerdown でスポイト・選択・移動の操作が始まるか。これらは strokestart を発生させないため、
 * Paint79 と同じ開始の条件(docs/specs/api.md の「スポイト」、docs/specs/selection.md の「操作中の扱い」)を、
 * エディタが知っているオプションと状態から判断する。読み取り専用モードとアクティブレイヤーの状態は、
 * スポイトと選択の開始には影響せず、移動はストロークと同じく、それらの場合に始まらない
 */
export function startsOperation(c: OperationStartInput): boolean {
  if (!['eyedropper', 'marquee', 'lasso', 'move'].includes(c.tool) || !c.onCanvas) return false;
  if (c.tool === 'move' && (c.readOnly || !c.layerDrawable)) return false;
  if (c.pointerType === 'mouse' && c.button !== 0) return false;
  if (!c.pointerTypes.includes(c.pointerType)) return false;
  if (c.palmRejection && c.pointerType === 'touch' && c.penDetected) return false;
  if (c.activeType !== null) {
    // 手のひら(タッチ)の操作中にペンが触れた場合は、パームリジェクションでペンの操作に置き換わる
    return c.palmRejection && c.activeType === 'touch' && c.pointerType === 'pen';
  }
  return true;
}

// ---- 描画ツールとブラシの設定(docs/specs/editor.md の「ブラシの設定」) ----

/** 描画ツール(Shift + B とコンパクトレイアウトの「描画ツール」で選ぶツール)。この順に切り替える */
export const DRAWING_TOOLS = ['pen', 'pencil', 'gpen', 'watercolor'] as const;
export type DrawingTool = (typeof DRAWING_TOOLS)[number];

export function isDrawingTool(tool: string): tool is DrawingTool {
  return (DRAWING_TOOLS as readonly string[]).includes(tool);
}

/** Shift + B で切り替える先。描画ツール以外からはペンにする */
export function nextDrawingTool(tool: string): DrawingTool {
  const i = (DRAWING_TOOLS as readonly string[]).indexOf(tool);
  return i < 0 ? 'pen' : DRAWING_TOOLS[(i + 1) % DRAWING_TOOLS.length]!;
}

export type BrushToolName = 'pencil' | 'gpen' | 'watercolor';

export function isBrushTool(tool: string): tool is BrushToolName {
  return tool === 'pencil' || tool === 'gpen' || tool === 'watercolor';
}

/** スライダーの単位。percent は 0〜1 の値を 0〜100 の百分率で、pixels はピクセル数で表す */
export type SliderUnit = 'percent' | 'pixels';

export interface BrushField {
  key: string;
  label: MessageKey;
  min: number;
  max: number;
  unit: SliderUnit;
}

const percent = (key: string): BrushField => ({
  key,
  label: `brush.${key}` as MessageKey,
  min: 0,
  max: 100,
  unit: 'percent',
});
const pixels = (key: string): BrushField => ({
  key,
  label: `brush.${key}` as MessageKey,
  min: 0,
  max: 200,
  unit: 'pixels',
});
const COMMON_FIELDS = ['opacity', 'sizePressure', 'opacityPressure', 'smoothing'].map(percent);

/** ブラシの設定のスライダー。docs/specs/brushes.md の「ブラシの設定」の表の順 */
const BRUSH_FIELDS: Record<BrushToolName, BrushField[]> = {
  pencil: [...COMMON_FIELDS, percent('grain'), percent('tilt')],
  gpen: [...COMMON_FIELDS, pixels('taperStart'), pixels('taperEnd')],
  watercolor: [
    ...COMMON_FIELDS,
    ...['water', 'mixing', 'edge', 'granulation', 'tilt'].map(percent),
  ],
};

export function brushFields(tool: BrushToolName): readonly BrushField[] {
  return BRUSH_FIELDS[tool];
}

/** 設定の値を表示するスライダーの値。範囲内で最も近い整数の刻みにする */
export function sliderValue(value: number, unit: SliderUnit): number {
  const n = Math.round(unit === 'percent' ? value * 100 : value);
  return Math.min(unit === 'percent' ? 100 : 200, Math.max(0, n));
}

/** スライダーで選んだ値 n を、setBrushSettings() に渡す値にする */
export function settingValue(n: number, unit: SliderUnit): number {
  return unit === 'percent' ? n / 100 : n;
}

/**
 * 「標準に戻す」で設定する値。docs/specs/brushes.md の「ブラシの設定」の既定値。
 * editor/ は Paint79 の公開 API だけを使い、公開 API には既定値を取得する手段がないため、
 * 仕様の値をここに持つ(ライブラリの既定値と同じであることは、ユニットテストで確かめる)
 */
const BRUSH_DEFAULTS: Record<BrushToolName, Record<string, number>> = {
  pencil: {
    opacity: 0.9,
    sizePressure: 0.3,
    opacityPressure: 0.6,
    smoothing: 0.1,
    grain: 0.85,
    tilt: 0.8,
  },
  gpen: {
    opacity: 1,
    sizePressure: 1,
    opacityPressure: 0,
    smoothing: 0.3,
    taperStart: 20,
    taperEnd: 30,
  },
  watercolor: {
    opacity: 0.6,
    sizePressure: 0.7,
    opacityPressure: 0.3,
    smoothing: 0.2,
    water: 0.6,
    mixing: 0.5,
    edge: 0.5,
    granulation: 0.4,
    tilt: 0.7,
  },
};

export function brushDefaults(tool: BrushToolName): Record<string, number> {
  return { ...BRUSH_DEFAULTS[tool] };
}
