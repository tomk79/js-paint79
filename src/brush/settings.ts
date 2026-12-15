// ブラシの設定(DOM 非依存)
// 仕様: docs/specs/brushes.md の「ブラシの設定」
import { validateEnum } from '../model/options.js';

export const BRUSH_TOOLS = ['pencil', 'gpen', 'watercolor'] as const;
export type BrushTool = (typeof BRUSH_TOOLS)[number];

interface CommonSettings {
  opacity: number;
  sizePressure: number;
  opacityPressure: number;
  smoothing: number;
}

export interface PencilSettings extends CommonSettings {
  grain: number;
  tilt: number;
}

export interface GPenSettings extends CommonSettings {
  taperStart: number;
  taperEnd: number;
}

export interface WatercolorSettings extends CommonSettings {
  water: number;
  mixing: number;
  edge: number;
  granulation: number;
  tilt: number;
}

export interface BrushSettingsMap {
  pencil: PencilSettings;
  gpen: GPenSettings;
  watercolor: WatercolorSettings;
}

const DEFAULTS: BrushSettingsMap = {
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

export function defaultBrushSettings<T extends BrushTool>(tool: T): BrushSettingsMap[T] {
  return { ...DEFAULTS[tool] };
}

export const validateBrushTool = (value: unknown): BrushTool =>
  validateEnum(value, BRUSH_TOOLS, 'tool');

/** 0 以上の有限数を受け付ける項目(ピクセル数)。それ以外の項目は 0〜1 */
const PIXEL_KEYS: readonly string[] = ['taperStart', 'taperEnd'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** ブラシの設定を検証し、指定された項目だけを返す。不正な値があれば、何も返さずに例外を投げる */
export function validateBrushSettings<T extends BrushTool>(
  tool: T,
  input: unknown,
): Partial<BrushSettingsMap[T]> {
  if (!isRecord(input)) throw new TypeError(`${tool} の設定にはオブジェクトを指定してください`);
  const known = DEFAULTS[tool] as unknown as Record<string, number>;
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(known, key)) {
      throw new TypeError(`${tool} の設定に ${key} という項目はありません`);
    }
    if (typeof value !== 'number') {
      throw new TypeError(`${tool} の設定の ${key} には数値を指定してください`);
    }
    const ok = PIXEL_KEYS.includes(key)
      ? Number.isFinite(value) && value >= 0
      : value >= 0 && value <= 1;
    if (!ok) {
      const range = PIXEL_KEYS.includes(key) ? '0 以上の有限数' : '0 以上 1 以下の数値';
      throw new RangeError(`${tool} の設定の ${key} には${range}を指定してください: ${value}`);
    }
    out[key] = value;
  }
  return out as Partial<BrushSettingsMap[T]>;
}

/** コンストラクタの brushSettings オプションを検証し、既定値を補う */
export function normalizeBrushSettingsOption(input: unknown): BrushSettingsMap {
  if (input !== undefined && !isRecord(input)) {
    throw new TypeError('brushSettings にはオブジェクトを指定してください');
  }
  const given = input ?? {};
  for (const key of Object.keys(given)) {
    if (!(BRUSH_TOOLS as readonly string[]).includes(key)) {
      throw new TypeError(`brushSettings に ${key} というブラシはありません`);
    }
  }
  const resolve = <T extends BrushTool>(tool: T): BrushSettingsMap[T] => ({
    ...defaultBrushSettings(tool),
    ...(given[tool] === undefined ? {} : validateBrushSettings(tool, given[tool])),
  });
  return { pencil: resolve('pencil'), gpen: resolve('gpen'), watercolor: resolve('watercolor') };
}
