// オプションと引数の検証(DOM 非依存)
// 仕様: docs/specs/api.md の「オプション」「引数の検証」
import { BLEND_MODES, type BlendMode } from '../format/paint79-chunk.js';
import type { BrushSettingsMap } from '../brush/settings.js';
import { validateLocale, type Locale } from './locale.js';
import { SELECTION_MODES, type Point, type SelectionMode } from './selection.js';

export const TOOLS = [
  'pen',
  'eraser',
  'eyedropper',
  'pencil',
  'gpen',
  'watercolor',
  'marquee',
  'lasso',
  'move',
] as const;
export type Tool = (typeof TOOLS)[number];

export const POINTER_TYPES = ['mouse', 'touch', 'pen'] as const;
export type PointerType = (typeof POINTER_TYPES)[number];

export interface Paint79Options {
  width?: number;
  height?: number;
  background?: string | null;
  tool?: Tool;
  color?: string;
  lineWidth?: number;
  pressure?: boolean;
  pointerTypes?: PointerType[];
  palmRejection?: boolean;
  historyLimit?: number;
  pixelRatio?: number;
  readOnly?: boolean;
  locale?: string;
  brushSettings?: { [K in keyof BrushSettingsMap]?: Partial<BrushSettingsMap[K]> };
}

// ブラシの設定は src/brush/settings.ts で正規化し、Paint79 が別に保持する
export type ResolvedOptions = Required<Omit<Paint79Options, 'locale' | 'brushSettings'>> & {
  locale: Locale;
};

export interface OptionsEnvironment {
  containerWidth: number;
  containerHeight: number;
  devicePixelRatio: number;
}

export interface LayerProps {
  name: string;
  visible: boolean;
  opacity: number;
  locked: boolean;
  blendMode: BlendMode;
}

function typeError(name: string, expected: string): TypeError {
  return new TypeError(`${name} には${expected}を指定してください`);
}

export function validatePositiveNumber(value: unknown, name: string): number {
  if (typeof value !== 'number') throw typeError(name, '数値');
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} には正の有限数を指定してください: ${value}`);
  }
  return value;
}

/** キャンバスサイズ(ピクセル数)の検証。正の整数のみ受け付ける */
export function validatePixelSize(value: unknown, name: string): number {
  if (typeof value !== 'number') throw typeError(name, '数値');
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${name} には正の整数(ピクセル数)を指定してください: ${value}`);
  }
  return value;
}

export function validateBoolean(value: unknown, name: string): boolean {
  if (typeof value !== 'boolean') throw typeError(name, '真偽値');
  return value;
}

function validateString(value: unknown, name: string): string {
  if (typeof value !== 'string') throw typeError(name, '文字列');
  if (value === '') throw new RangeError(`${name} に空文字列は指定できません`);
  return value;
}

export function validateEnum<T extends string>(
  value: unknown,
  values: readonly T[],
  name: string,
): T {
  if (typeof value !== 'string') throw typeError(name, '文字列');
  if (!values.includes(value as T)) {
    throw new RangeError(
      `${name} には ${values.join(', ')} のいずれかを指定してください: ${value}`,
    );
  }
  return value as T;
}

export const validateTool = (value: unknown): Tool => validateEnum(value, TOOLS, 'tool');
export const validateColor = (value: unknown): string => validateString(value, 'color');
export const validateLineWidth = (value: unknown): number =>
  validatePositiveNumber(value, 'lineWidth');

export function validateBackground(value: unknown): string | null {
  return value === null ? null : validateString(value, 'background');
}

export function validateIndex(value: unknown, max: number, name = 'index'): number {
  if (typeof value !== 'number') throw typeError(name, '数値');
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} には 0 以上 ${max} 以下の整数を指定してください: ${value}`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 有限の数値。数値でなければ TypeError、有限数でなければ RangeError */
export function validateFiniteNumber(value: unknown, name: string): number {
  if (typeof value !== 'number') throw typeError(name, '数値');
  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} には有限の数値を指定してください: ${value}`);
  }
  return value;
}

/** 整数。数値でなければ TypeError、整数でなければ RangeError */
export function validateInteger(value: unknown, name: string): number {
  if (typeof value !== 'number') throw typeError(name, '数値');
  if (!Number.isInteger(value)) {
    throw new RangeError(`${name} には整数を指定してください: ${value}`);
  }
  return value;
}

/** 投げ縄の点の列(docs/specs/api.md の selectLasso())。呼び出し側の配列の変更に影響されないよう複製する */
export function validatePoints(value: unknown, name = 'points'): Point[] {
  if (!Array.isArray(value)) throw typeError(name, '配列');
  return value.map((p: unknown, i) => {
    if (!isRecord(p)) throw typeError(`${name}[${i}]`, '{ x, y } のオブジェクト');
    return {
      x: validateFiniteNumber(p.x, `${name}[${i}].x`),
      y: validateFiniteNumber(p.y, `${name}[${i}].y`),
    };
  });
}

/** selectRect() / selectLasso() の options。mode の既定値は 'replace' */
export function validateSelectOptions(value: unknown): { mode: SelectionMode } {
  if (value === undefined) return { mode: 'replace' };
  if (!isRecord(value)) throw typeError('options', 'オブジェクト');
  if (value.mode === undefined) return { mode: 'replace' };
  return { mode: validateEnum(value.mode, SELECTION_MODES, 'mode') };
}

/** copy() の options。merged の既定値は false */
export function validateCopyOptions(value: unknown): { merged: boolean } {
  if (value === undefined) return { merged: false };
  if (!isRecord(value)) throw typeError('options', 'オブジェクト');
  return { merged: value.merged === undefined ? false : validateBoolean(value.merged, 'merged') };
}

/** paste() の options。x, y を省略した場合は undefined(キャンバスの中央に貼り付ける) */
export function validatePasteOptions(value: unknown): { x?: number; y?: number } {
  if (value === undefined) return {};
  if (!isRecord(value)) throw typeError('options', 'オブジェクト');
  return {
    x: value.x === undefined ? undefined : validateInteger(value.x, 'x'),
    y: value.y === undefined ? undefined : validateInteger(value.y, 'y'),
  };
}

/** オプションを検証し、既定値を補う */
export function normalizeOptions(input: unknown, env: OptionsEnvironment): ResolvedOptions {
  if (input === undefined || input === null) input = {};
  if (!isRecord(input)) throw typeError('options', 'オブジェクト');
  const o = input;
  const given = (key: string) => o[key] !== undefined;

  let historyLimit = 50;
  if (given('historyLimit')) {
    const v = o.historyLimit;
    if (typeof v !== 'number') throw typeError('historyLimit', '数値');
    if (!Number.isInteger(v) || v < 1) {
      throw new RangeError(`historyLimit には 1 以上の整数を指定してください: ${v}`);
    }
    historyLimit = v;
  }

  let pointerTypes: PointerType[] = [...POINTER_TYPES];
  if (given('pointerTypes')) {
    if (!Array.isArray(o.pointerTypes)) throw typeError('pointerTypes', '配列');
    pointerTypes = o.pointerTypes.map((t) => validateEnum(t, POINTER_TYPES, 'pointerTypes'));
  }

  const pixelRatio = given('pixelRatio')
    ? validatePositiveNumber(o.pixelRatio, 'pixelRatio')
    : env.devicePixelRatio > 0
      ? env.devicePixelRatio
      : 1;
  // 省略時は、canvas が親要素いっぱいに表示されるよう、親要素の大きさ × pixelRatio のピクセル数にする。
  // 四捨五入すると、pixelRatio が端数の場合に表示上の大きさ(÷ pixelRatio)が親要素を超えるため、切り捨てる
  const defaultSize = (container: number, fallback: number) =>
    container > 0 ? Math.max(1, Math.floor(container * pixelRatio)) : fallback;

  return {
    width: given('width')
      ? validatePixelSize(o.width, 'width')
      : defaultSize(env.containerWidth, 300),
    height: given('height')
      ? validatePixelSize(o.height, 'height')
      : defaultSize(env.containerHeight, 150),
    background: given('background') ? validateBackground(o.background) : '#ffffff',
    tool: given('tool') ? validateTool(o.tool) : 'pen',
    color: given('color') ? validateColor(o.color) : '#000000',
    lineWidth: given('lineWidth') ? validateLineWidth(o.lineWidth) : 4,
    pressure: given('pressure') ? validateBoolean(o.pressure, 'pressure') : true,
    pointerTypes,
    palmRejection: given('palmRejection')
      ? validateBoolean(o.palmRejection, 'palmRejection')
      : false,
    historyLimit,
    pixelRatio,
    readOnly: given('readOnly') ? validateBoolean(o.readOnly, 'readOnly') : false,
    // 0.1.0 と同じ既定のレイヤー名にするため、既定値は ja とする(docs/specs/i18n.md の「互換性」)
    locale: given('locale') ? validateLocale(o.locale) : 'ja',
  };
}

/** レイヤーの属性を検証する。指定された既知の属性だけを返す */
export function validateLayerProps(input: unknown): Partial<LayerProps> {
  if (input === undefined || input === null) return {};
  if (!isRecord(input)) throw typeError('props', 'オブジェクト');
  const out: Partial<LayerProps> = {};
  if (input.name !== undefined) {
    if (typeof input.name !== 'string') throw typeError('name', '文字列');
    out.name = input.name;
  }
  if (input.visible !== undefined) out.visible = validateBoolean(input.visible, 'visible');
  if (input.locked !== undefined) out.locked = validateBoolean(input.locked, 'locked');
  if (input.opacity !== undefined) {
    const v = input.opacity;
    if (typeof v !== 'number') throw typeError('opacity', '数値');
    if (!(v >= 0 && v <= 1)) {
      throw new RangeError(`opacity には 0 以上 1 以下の数値を指定してください: ${v}`);
    }
    out.opacity = v;
  }
  if (input.blendMode !== undefined) {
    out.blendMode = validateEnum(input.blendMode, BLEND_MODES, 'blendMode');
  }
  return out;
}
