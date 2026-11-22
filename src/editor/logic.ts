// Paint79Editor の判断ロジック(DOM 非依存)
// 仕様: docs/specs/editor.md
import type { BlendMode } from '../index.js';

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

export type ShortcutAction = 'undo' | 'redo' | 'pen' | 'eraser' | 'escape';

/**
 * ショートカットとして扱う文字。ラテン文字の配列では key の文字を使い(AZERTY 等で位置が異なるため)、
 * それ以外の配列(キリル文字等)では物理キーの位置(code)から求める
 */
function letterOf(input: KeyInput): string | null {
  if (/^[a-z]$/i.test(input.key)) return input.key.toLowerCase();
  const m = /^Key([A-Z])$/.exec(input.code);
  return m ? m[1]!.toLowerCase() : null;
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
  const letter = letterOf(input);
  if (letter === null) return null;
  if (!isMac && input.ctrlKey && !input.metaKey && !input.shiftKey && letter === 'y') {
    return 'redo';
  }
  if (otherMod) return null;
  if (mod) {
    if (letter !== 'z') return null;
    return input.shiftKey ? 'redo' : 'undo';
  }
  if (input.shiftKey) return null;
  if (letter === 'b') return 'pen';
  if (letter === 'e') return 'eraser';
  return null;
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
