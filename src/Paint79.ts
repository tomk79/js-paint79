// Paint79 の公開クラス。各モジュールを組み合わせる薄い層に保つ。
// 仕様: docs/specs/api.md
import {
  normalizeBrushSettingsOption,
  validateBrushSettings,
  validateBrushTool,
  type BrushSettingsMap,
  type BrushTool,
} from './brush/settings.js';
import { Emitter } from './events/Emitter.js';
import {
  embedPaint79Data,
  extractPaint79Data,
  hasPaint79Data,
  type Paint79Data,
} from './format/paint79-chunk.js';
import {
  decodePsdComposite,
  decodePsdLayers,
  isPsd,
  readPsdStructure,
  type DecodedPsd,
} from './format/psd/decode.js';
import { assertPsdSize, encodePsd, type PsdLayer } from './format/psd/encode.js';
import { pickedColor, pickedPixel } from './input/eyedropper.js';
import {
  decidePointerDown,
  decidePointerMove,
  shouldSuppressTouchDefault,
  strokeBounds,
  strokeWidth,
  toCanvasPoint,
  type ClientRectLike,
  type StrokePoint,
} from './input/policy.js';
import { History } from './model/History.js';
import { exceedsOpenPixelLimit, MAX_OPEN_PIXELS } from './model/limits.js';
import {
  anchorOffset,
  normalizeResizeOptions,
  type ResizeOptions,
  type ResolvedResizeOptions,
} from './model/resize.js';
import { resampleNearest } from './render/resample.js';
import { LayerStack, toInfo, type Layer } from './model/LayerStack.js';
import {
  backgroundLayerName,
  copyLayerName,
  newLayerName,
  validateLocale,
  type Locale,
} from './model/locale.js';
import {
  normalizeOptions,
  validateBackground,
  validateBoolean,
  validateColor,
  validateIndex,
  validateLayerProps,
  validateLineWidth,
  validatePixelSize,
  validateTool,
  type LayerProps,
  type PointerType,
  type ResolvedOptions,
} from './model/options.js';
import { assertCssColor, isCssColor } from './render/color.js';
import { tiltOf } from './brush/input.js';
import type { RawSample } from './brush/stroke-input.js';
import { createBrushEngine, type BrushEngine } from './render/brush/index.js';
import { drawDot, drawSegment, type StrokeStyle } from './render/stroke.js';
import {
  canvasToBlob,
  clearSurface,
  cloneSurface,
  composite,
  context,
  copyRect,
  createSurface,
  drawLayer,
  restoreAll,
  restoreRect,
  type Surface,
} from './render/surface.js';
import type {
  AddLayerOptions,
  ExportPNGOptions,
  ImageSource,
  LayerInfo,
  LayerPropsInput,
  LoadImageOptions,
  LoadImageSource,
  OpenOptions,
  OpenResult,
  Paint79EventMap,
  Paint79EventName,
  Paint79Options,
  Tool,
} from './types.js';

const EVENT_NAMES: readonly Paint79EventName[] = [
  'strokestart',
  'strokeend',
  'change',
  'historychange',
  'toolchange',
  'brushchange',
  'layerchange',
  'readonlychange',
];

const SOURCE_TYPE_ERROR =
  'source には Blob、ArrayBuffer、Uint8Array、URL 文字列のいずれかを指定してください';

/** 描画中のストローク */
interface Stroke {
  pointerId: number;
  pointerType: PointerType;
  layer: Layer<Surface>;
  /** ストローク開始前のレイヤーの内容(取り消し・履歴に使う) */
  backup: Surface;
  points: StrokePoint[];
  style: StrokeStyle;
  lineWidth: number;
  rect: ClientRectLike;
  /** ブラシで描く場合のエンジン。ペン・消しゴムでは null */
  engine: BrushEngine | null;
}

/** 操作中のスポイト(押してから離すまで) */
interface PickOperation {
  pointerId: number;
  pointerType: PointerType;
  /** 操作を始める前の描画色(取り消したときに戻す) */
  colorBefore: string;
}

/** レイヤーの構成(並び順・アクティブレイヤー・属性)のスナップショット */
interface Structure {
  order: Layer<Surface>[];
  activeId: string;
  props: [Layer<Surface>, LayerProps][];
}

function pickProps(l: LayerProps): LayerProps {
  return {
    name: l.name,
    visible: l.visible,
    opacity: l.opacity,
    locked: l.locked,
    blendMode: l.blendMode,
  };
}

async function toBytes(source: unknown): Promise<Uint8Array> {
  if (source instanceof Uint8Array) return source;
  if (source instanceof ArrayBuffer) return new Uint8Array(source);
  if (source instanceof Blob) return new Uint8Array(await source.arrayBuffer());
  if (typeof source === 'string') {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`画像を取得できません(HTTP ${res.status}): ${source}`);
    return new Uint8Array(await res.arrayBuffer());
  }
  throw new TypeError(SOURCE_TYPE_ERROR);
}

/**
 * 画像をデコードする。
 * raw が true の場合は色空間の変換を行わない(paNT のレイヤー画像を、保存時と同じ色の値で復元するため)。
 * 外部の画像は、埋め込まれた ICC プロファイル等をブラウザの既定の方法で解釈する。
 */
async function decodeImage(bytes: Uint8Array, raw = false): Promise<ImageBitmap> {
  try {
    const blob = new Blob([bytes as Uint8Array<ArrayBuffer>]);
    return await (raw
      ? createImageBitmap(blob, { colorSpaceConversion: 'none' })
      : createImageBitmap(blob));
  } catch (e) {
    throw new Error('画像をデコードできません', { cause: e });
  }
}

type Drawable = ImageBitmap | HTMLImageElement;

async function toDrawable(source: LoadImageSource): Promise<Drawable> {
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) return source;
  if (source instanceof HTMLImageElement) {
    if (!source.complete || source.naturalWidth === 0) {
      try {
        await source.decode();
      } catch (e) {
        throw new Error('画像をデコードできません', { cause: e });
      }
    }
    return source;
  }
  return decodeImage(await toBytes(source));
}

/**
 * 描画すると canvas が汚染される(ピクセルを読み出せなくなる)画像かどうか。
 * CORS の許可なしに読み込まれた別オリジンの画像などが該当する。
 */
function taintsCanvas(image: Drawable): boolean {
  const probe = createSurface(1, 1);
  const ctx = context(probe);
  ctx.drawImage(image, 0, 0);
  try {
    ctx.getImageData(0, 0, 1, 1);
    return false;
  } catch {
    return true;
  }
}

/**
 * 画像を描画した canvas を作る。stretch が true なら canvas 全体に拡大・縮小して描画する。
 * ブラウザがその大きさの canvas を作成・描画できない場合は Error を投げる。
 */
function surfaceFrom(image: Drawable, width: number, height: number, stretch: boolean): Surface {
  return drawableSurface(width, height, (ctx) => {
    if (stretch) ctx.drawImage(image, 0, 0, width, height);
    else ctx.drawImage(image, 0, 0);
  });
}

/**
 * 指定した大きさの canvas を作り、draw で描画する。
 * ブラウザがその大きさの canvas を作成・描画できない場合は Error を投げる。
 */
function drawableSurface(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Surface {
  const surface = createSurface(width, height);
  try {
    const ctx = context(surface);
    // 上限を超える canvas は、ブラウザによっては例外を出さずに描画だけが失われるため、
    // 右下の 1 ピクセルを塗って読み戻せるかを確かめる
    ctx.fillStyle = '#000000';
    ctx.fillRect(width - 1, height - 1, 1, 1);
    if (ctx.getImageData(width - 1, height - 1, 1, 1).data[3] !== 255)
      throw new Error('canvas に描画できません');
    ctx.clearRect(width - 1, height - 1, 1, 1);
    draw(ctx);
  } catch (e) {
    throw new Error(`この大きさの画像は読み込めません: ${width} x ${height}`, { cause: e });
  }
  if (surface.width !== width || surface.height !== height) {
    throw new Error(`この大きさの画像は読み込めません: ${width} x ${height}`);
  }
  return surface;
}

/** PSD から読み込んだ画素(ドキュメント座標の範囲と RGBA)を、その位置に描画した canvas を作る */
function rasterSurface(
  width: number,
  height: number,
  raster: { left: number; top: number; width: number; height: number; rgba: Uint8ClampedArray },
): Surface {
  return drawableSurface(width, height, (ctx) => {
    if (raster.width === 0 || raster.height === 0) return;
    // putImageData は合成せずに画素を置き換え、キャンバスの外にはみ出した部分は切り捨てる
    const image = new ImageData(
      raster.rgba as Uint8ClampedArray<ArrayBuffer>,
      raster.width,
      raster.height,
    );
    ctx.putImageData(image, raster.left, raster.top);
  });
}

/** キャンバスサイズを変更したレイヤーの canvas を作る(docs/specs/api.md の「キャンバスサイズの変更(resize())」) */
function resizedSurface(
  source: Surface,
  size: { width: number; height: number },
  options: ResolvedResizeOptions,
): Surface {
  const { width, height } = size;
  try {
    if (options.mode === 'canvas') {
      const offset = anchorOffset(source, size, options.anchor);
      return drawableSurface(width, height, (ctx) => ctx.drawImage(source, offset.x, offset.y));
    }
    if (options.interpolation === 'nearest') {
      // 画素の計算は、出力の大きさに比例してメモリと時間を使うため、canvas を作成・描画できることを
      // 確かめた後(drawableSurface が draw を呼ぶ時点)に行う
      return drawableSurface(width, height, (ctx) => {
        const pixels = context(source).getImageData(0, 0, source.width, source.height).data;
        // 巨大な大きさでは、画素の配列を確保できずに RangeError になる。上限を超えた場合の
        // RangeError と区別できるよう、canvas を作成できない場合と同じ Error にする
        const data = resampleNearest(pixels, source.width, source.height, width, height);
        ctx.putImageData(new ImageData(data, width, height), 0, 0);
      });
    }
    return drawableSurface(width, height, (ctx) => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, width, height);
    });
  } catch (e) {
    throw new Error(`この大きさの canvas を作成できません: ${width} x ${height}`, { cause: e });
  }
}

export default class Paint79 {
  /** Paint79 のレイヤー情報を含む PNG かどうか(docs/specs/api.md の「静的メソッド」) */
  static async hasData(source: ImageSource): Promise<boolean> {
    return hasPaint79Data(await toBytes(source));
  }

  readonly #canvas: HTMLCanvasElement;
  readonly #opts: ResolvedOptions;
  readonly #layers = new LayerStack<Surface>();
  readonly #history: History;
  readonly #emitter = new Emitter(EVENT_NAMES);
  readonly #unbind: (() => void)[] = [];
  #destroyed = false;
  #penDetected = false;
  #stroke: Stroke | null = null;
  #pick: PickOperation | null = null;
  /** 乾燥中のストローク(水彩)。frame は requestAnimationFrame の ID */
  #drying: { stroke: Stroke; frame: number } | null = null;
  #historyState = { canUndo: false, canRedo: false };
  /** ブラシごとの設定(docs/specs/brushes.md の「ブラシの設定」) */
  #brushes: BrushSettingsMap;

  constructor(container: HTMLElement, options?: Paint79Options) {
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('container には HTMLElement を指定してください');
    }
    this.#opts = normalizeOptions(options, {
      containerWidth: container.clientWidth,
      containerHeight: container.clientHeight,
      devicePixelRatio: window.devicePixelRatio,
    });
    this.#brushes = normalizeBrushSettingsOption(
      (options as { brushSettings?: unknown } | undefined)?.brushSettings,
    );
    assertCssColor(this.#opts.color, 'color');
    if (this.#opts.background !== null) assertCssColor(this.#opts.background, 'background');
    this.#history = new History(this.#opts.historyLimit);
    this.#history.onChange = () => this.#onHistoryChange();
    this.#layers.locale = this.#opts.locale;

    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    // タッチ操作でページがスクロール・拡大されないようにする
    canvas.style.touchAction = 'none';
    // ペンで描く手のひらが触れたまま止まると、iOS はそれを長押しとして扱って選択を始め、
    // その後のペンの入力が描画に届かなくなる。touch-action ではこれを止められないため、
    // 選択と長押しのメニューを抑止する。WebKit では user-select と -webkit-user-select が別に扱われ、
    // 古い Safari は接頭辞付きにしか対応していないため、両方を指定する
    canvas.style.userSelect = 'none';
    canvas.style.setProperty('-webkit-user-select', 'none');
    canvas.style.setProperty('-webkit-touch-callout', 'none');
    this.#canvas = canvas;
    this.#applySize();

    const first = this.#layers.create(this.#newSurface());
    this.#layers.insert(first, 0);
    this.#layers.setActive(first.id);

    container.appendChild(canvas);
    this.#render();
    this.#bindPointerEvents();
  }

  // ---- ツール・描画設定 ----

  setTool(tool: Tool): void {
    this.#alive();
    this.#setToolOption('tool', validateTool(tool));
  }

  getTool(): Tool {
    this.#alive();
    return this.#opts.tool;
  }

  setColor(color: string): void {
    this.#alive();
    this.#setToolOption('color', assertCssColor(validateColor(color), 'color'));
  }

  getColor(): string {
    this.#alive();
    return this.#opts.color;
  }

  setLineWidth(width: number): void {
    this.#alive();
    this.#setToolOption('lineWidth', validateLineWidth(width));
  }

  getLineWidth(): number {
    this.#alive();
    return this.#opts.lineWidth;
  }

  setReadOnly(flag: boolean): void {
    this.#alive();
    const next = validateBoolean(flag, 'flag');
    if (this.#opts.readOnly === next) return;
    this.#opts.readOnly = next;
    this.#emit('readonlychange', { readOnly: next });
  }

  isReadOnly(): boolean {
    this.#alive();
    return this.#opts.readOnly;
  }

  // ---- ブラシ ----

  setBrushSettings<T extends BrushTool>(tool: T, settings: Partial<BrushSettingsMap[T]>): void {
    this.#alive();
    const brush = validateBrushTool(tool);
    const next = { ...this.#brushes[brush], ...validateBrushSettings(brush, settings) };
    const prev = this.#brushes[brush] as unknown as Record<string, number>;
    const changed = Object.entries(next).some(([k, v]) => prev[k] !== v);
    if (!changed) return;
    (this.#brushes as Record<BrushTool, unknown>)[brush] = next;
    this.#emit('brushchange', {
      tool: brush,
      settings: { ...next },
    } as Paint79EventMap['brushchange']);
  }

  getBrushSettings<T extends BrushTool>(tool: T): BrushSettingsMap[T] {
    this.#alive();
    return { ...this.#brushes[validateBrushTool(tool) as T] };
  }

  // ---- 言語 ----

  setLocale(locale: string): void {
    this.#alive();
    this.#opts.locale = validateLocale(locale);
    this.#layers.locale = this.#opts.locale;
  }

  getLocale(): Locale {
    this.#alive();
    return this.#opts.locale;
  }

  // ---- レイヤー ----

  getLayers(): LayerInfo[] {
    this.#alive();
    return this.#layers.info();
  }

  getLayer(layerId: string): LayerInfo | null {
    this.#alive();
    if (typeof layerId !== 'string') throw new TypeError('layerId には文字列を指定してください');
    const layer = this.#layers.get(layerId);
    return layer ? toInfo(layer) : null;
  }

  addLayer(options?: AddLayerOptions): string {
    this.#alive();
    this.#settleDrying();
    const props = validateLayerProps(options);
    const count = this.#layers.layers.length;
    const index =
      options?.index === undefined
        ? this.#layers.indexOf(this.#layers.activeId) + 1
        : validateIndex(options.index, count);
    const before = this.#structure();
    const layer = this.#layers.create(this.#newSurface(), props);
    this.#layers.insert(layer, index);
    this.#commitStructure(before);
    return layer.id;
  }

  removeLayer(layerId: string): boolean {
    this.#alive();
    this.#settleDrying();
    this.#layers.require(layerId);
    if (this.#layers.layers.length <= 1) return false;
    this.#cancelStrokeOn(this.#layers.require(layerId));
    const before = this.#structure();
    const wasActive = this.#layers.activeId === layerId;
    const index = this.#layers.remove(layerId);
    if (wasActive) {
      this.#layers.setActive(this.#layers.layers[Math.max(0, index - 1)]!.id);
    }
    this.#commitStructure(before);
    return true;
  }

  duplicateLayer(layerId: string): string {
    this.#alive();
    this.#settleDrying();
    const src = this.#layers.require(layerId);
    this.#cancelStrokeOn(src);
    const before = this.#structure();
    const copy = this.#layers.create(cloneSurface(src.surface), {
      ...pickProps(src),
      name: copyLayerName(this.#opts.locale, src.name),
    });
    this.#layers.insert(copy, this.#layers.indexOf(layerId) + 1);
    this.#commitStructure(before);
    return copy.id;
  }

  moveLayer(layerId: string, index: number): void {
    this.#alive();
    this.#settleDrying();
    this.#layers.require(layerId);
    validateIndex(index, this.#layers.layers.length - 1);
    if (this.#layers.indexOf(layerId) === index) return;
    const before = this.#structure();
    this.#layers.move(layerId, index);
    this.#commitStructure(before);
  }

  mergeDown(layerId: string): boolean {
    this.#alive();
    this.#settleDrying();
    const upper = this.#layers.require(layerId);
    const index = this.#layers.indexOf(layerId);
    if (index === 0) return false;
    const lower = this.#layers.layers[index - 1]!;
    this.#cancelStrokeOn(upper, lower);
    const before = this.#structure();
    const lowerBefore = cloneSurface(lower.surface);
    // 上のレイヤーの visible は考慮せず、opacity と blendMode を適用して描画する
    drawLayer(context(lower.surface), upper);
    const lowerAfter = cloneSurface(lower.surface);
    this.#layers.remove(layerId);
    if (this.#layers.activeId === layerId) this.#layers.setActive(lower.id);
    const after = this.#structure();
    this.#commit(
      () => {
        this.#restoreStructure(before);
        restoreAll(lower.surface, lowerBefore);
      },
      () => {
        this.#restoreStructure(after);
        restoreAll(lower.surface, lowerAfter);
      },
      true,
    );
    return true;
  }

  setLayerProperties(layerId: string, props: LayerPropsInput): void {
    this.#alive();
    this.#settleDrying();
    const layer = this.#layers.require(layerId);
    const changes = validateLayerProps(props);
    const keys = (Object.keys(changes) as (keyof LayerProps)[]).filter(
      (k) => changes[k] !== layer[k],
    );
    if (keys.length === 0) return;
    const before = this.#structure();
    Object.assign(layer, changes);
    this.#commitStructure(before);
  }

  getActiveLayerId(): string {
    this.#alive();
    return this.#layers.activeId;
  }

  setActiveLayer(layerId: string): void {
    this.#alive();
    this.#layers.require(layerId);
    if (this.#layers.activeId === layerId) return;
    this.#layers.setActive(layerId);
    this.#emitLayerChange();
  }

  clearLayer(layerId?: string): void {
    this.#alive();
    this.#settleDrying();
    const layer = layerId === undefined ? this.#layers.active : this.#layers.require(layerId);
    this.#cancelStrokeOn(layer);
    const before = cloneSurface(layer.surface);
    clearSurface(layer.surface);
    this.#commit(
      () => restoreAll(layer.surface, before),
      () => clearSurface(layer.surface),
      false,
    );
  }

  // ---- 履歴 ----

  undo(): boolean {
    this.#alive();
    this.#settleDrying();
    this.#cancelStroke();
    return this.#history.undo();
  }

  redo(): boolean {
    this.#alive();
    this.#settleDrying();
    this.#cancelStroke();
    return this.#history.redo();
  }

  canUndo(): boolean {
    this.#alive();
    return this.#history.canUndo();
  }

  canRedo(): boolean {
    this.#alive();
    return this.#history.canRedo();
  }

  clearHistory(): void {
    this.#alive();
    this.#settleDrying();
    this.#history.clear();
  }

  // ---- キャンバス操作 ----

  clear(): void {
    this.#alive();
    this.#settleDrying();
    this.#cancelStroke();
    const layers = [...this.#layers.layers];
    const before = layers.map((l) => cloneSurface(l.surface));
    layers.forEach((l) => clearSurface(l.surface));
    this.#commit(
      () => layers.forEach((l, i) => restoreAll(l.surface, before[i]!)),
      () => layers.forEach((l) => clearSurface(l.surface)),
      false,
    );
  }

  resize(width: number, height: number, options?: ResizeOptions): void {
    this.#alive();
    this.#settleDrying();
    validatePixelSize(width, 'width');
    validatePixelSize(height, 'height');
    const resolved = normalizeResizeOptions(options);
    if (width === this.#opts.width && height === this.#opts.height) return;
    const layers = [...this.#layers.layers];
    if (exceedsOpenPixelLimit({ width, height, layers: layers.length })) {
      throw new RangeError(
        `レイヤーのピクセル数の合計が上限(${MAX_OPEN_PIXELS})を超えるため、この大きさにはできません: ${width} x ${height}`,
      );
    }
    const newSize = { width, height };
    // 状態を変更する前に、すべてのレイヤーの canvas を作り終えておく(失敗した場合に、描画中の
    // ストロークを含めて状態を変更しないため)。描画中のストロークは取り消すため、描き始める前の内容から作る
    const newSurfaces = this.#committedLayers().map((l) =>
      resizedSurface(l.surface, newSize, resolved),
    );
    this.#cancelStroke();
    const oldSize = { width: this.#opts.width, height: this.#opts.height };
    const oldSurfaces = layers.map((l) => l.surface);
    const apply = (size: { width: number; height: number }, surfaces: Surface[]) => {
      this.#opts.width = size.width;
      this.#opts.height = size.height;
      layers.forEach((l, i) => (l.surface = surfaces[i]!));
      this.#applySize();
    };
    apply(newSize, newSurfaces);
    this.#commit(
      () => apply(oldSize, oldSurfaces),
      () => apply(newSize, newSurfaces),
      false,
    );
  }

  /** 現在のキャンバスサイズ(ピクセル数) */
  getSize(): { width: number; height: number } {
    this.#alive();
    return { width: this.#opts.width, height: this.#opts.height };
  }

  setBackground(color: string | null): void {
    this.#alive();
    this.#settleDrying();
    const next = validateBackground(color);
    if (next !== null) assertCssColor(next, 'background');
    const prev = this.#opts.background;
    if (next === prev) return;
    this.#opts.background = next;
    this.#commit(
      () => (this.#opts.background = prev),
      () => (this.#opts.background = next),
      false,
    );
  }

  getBackground(): string | null {
    this.#alive();
    return this.#opts.background;
  }

  getCanvas(): HTMLCanvasElement {
    this.#alive();
    return this.#canvas;
  }

  /**
   * 描画中のストロークを、pointercancel と同じく取り消す。アプリケーションが 2 本指のピンチ等の
   * ジェスチャーを扱う際に、1 本目の指で描き始めたストロークを取り消すために使う
   */
  cancelStroke(): boolean {
    this.#alive();
    // スポイトの操作も、ピンチ等のジェスチャーで同じように取り消せるようにする(docs/specs/api.md の「スポイト」)
    return this.#cancelStroke() || this.#cancelPick();
  }

  // ---- 保存・読み込み ----

  async exportPNG(options?: ExportPNGOptions): Promise<Blob> {
    this.#alive();
    this.#settleDrying();
    const embedData =
      options?.embedData === undefined ? true : validateBoolean(options.embedData, 'embedData');
    // 書き出す内容は、呼び出した時点で確定させる。canvas.toBlob() は呼び出した時点の画像を複製するので、
    // 完成イメージと全レイヤーの書き出しを同時に開始し、ヘッダーの値も先に取り出しておく
    const layers = this.#committedLayers();
    // キャンバスサイズはピクセル数なので、pixelRatio は常に 1 とする(docs/specs/file-format.md)
    const header = {
      width: this.#opts.width,
      height: this.#opts.height,
      pixelRatio: 1,
      background: this.#opts.background,
      activeLayerId: this.#layers.activeId,
    };
    const layerProps = layers.map((l) => ({ id: l.id, ...pickProps(l) }));
    const compositeBlob = canvasToBlob(this.#committedComposite(layers), 'image/png');
    if (!embedData) return compositeBlob;
    const layerBlobs = layers.map((l) => canvasToBlob(l.surface, 'image/png'));

    const toBytes = async (b: Promise<Blob>) => new Uint8Array(await (await b).arrayBuffer());
    const [compositeBytes, ...images] = await Promise.all([
      toBytes(compositeBlob),
      ...layerBlobs.map(toBytes),
    ]);
    const png = embedPaint79Data(compositeBytes!, {
      ...header,
      layers: layerProps.map((props, i) => ({ ...props, image: images[i]! })),
    });
    return new Blob([png], { type: 'image/png' });
  }

  async exportPSD(): Promise<Blob> {
    this.#alive();
    this.#settleDrying();
    const { width, height } = this.#opts;
    // 画素を読み出す前に確かめ、書き出せない大きさのときに無駄なメモリを確保しない
    assertPsdSize(width, height);
    // 画素は getImageData で同期的に読み出すので、書き出す内容は呼び出した時点で確定する
    const pixels = (s: HTMLCanvasElement) => context(s).getImageData(0, 0, s.width, s.height).data;
    const layers = this.#committedLayers();
    const psdLayers: PsdLayer[] = layers.map((l) => ({ ...pickProps(l), rgba: pixels(l.surface) }));
    const background = this.#opts.background;
    if (background !== null) {
      // PSD にはレイヤーではない背景色がないため、最背面のレイヤーとして表す(docs/specs/psd.md)
      const surface = createSurface(width, height);
      const ctx = context(surface);
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      psdLayers.unshift({
        name: backgroundLayerName(this.#opts.locale),
        visible: true,
        opacity: 1,
        blendMode: 'normal',
        locked: false,
        rgba: pixels(surface),
      });
    }
    const active = layers.findIndex((l) => l.id === this.#layers.activeId);
    const bytes = encodePsd({
      width,
      height,
      // pixelRatio は表示の密度であり、ドキュメントの内容ではないため、解像度に反映しない(docs/specs/psd.md)
      dpi: 72,
      activeIndex: active + (background !== null ? 1 : 0),
      layers: psdLayers,
      composite: pixels(this.#committedComposite(layers)),
    });
    return new Blob([bytes], { type: 'image/vnd.adobe.photoshop' });
  }

  async open(source: ImageSource, options?: OpenOptions): Promise<OpenResult> {
    this.#alive();
    this.#settleDrying();
    const ignoreMismatch =
      options?.ignoreMismatch === undefined
        ? false
        : validateBoolean(options.ignoreMismatch, 'ignoreMismatch');
    const bytes = await toBytes(source);
    if (isPsd(bytes)) return this.#openPsd(bytes);
    const extracted = extractPaint79Data(bytes, { ignoreMismatch });

    // 状態を変更する前に、すべてのレイヤーの canvas を作り終えておく(失敗した場合に状態を変更しないため)
    let reason: OpenResult['reason'];
    if (extracted.status === 'restored') {
      const { data, size } = extracted;
      const surfaces = await this.#prepareLayers(data, size);
      if (surfaces) {
        this.#alive();
        this.#settleDrying();
        this.#cancelStroke();
        // 保存時のピクセルサイズのまま読み込む(ヘッダーの pixelRatio が 1 でない過去のファイルも拡大・縮小しない)
        this.#opts.width = size.width;
        this.#opts.height = size.height;
        // 背景色をこのブラウザが解釈できない場合は、レイヤーを失わないよう透明として読み込む
        this.#opts.background =
          data.background !== null && isCssColor(data.background) ? data.background : null;
        const layers = data.layers.map((l, i) =>
          this.#layers.create(surfaces[i]!, pickProps(l), l.id),
        );
        this.#layers.replaceAll(layers, data.activeLayerId);
        this.#afterOpen();
        return { restored: true };
      }
      reason = 'corrupted';
    } else {
      reason = extracted.status;
    }

    const bitmap = await decodeImage(bytes);
    this.#alive();
    const { width, height } = bitmap;
    const surface = surfaceFrom(bitmap, width, height, false);
    bitmap.close();
    this.#settleDrying();
    this.#cancelStroke();
    this.#opts.width = width;
    this.#opts.height = height;
    const layer = this.#layers.create(surface, { name: newLayerName(this.#opts.locale, 1) });
    this.#layers.replaceAll([layer], layer.id);
    this.#afterOpen();
    return { restored: false, reason };
  }

  toDataURL(type?: string, quality?: number): string {
    this.#alive();
    this.#settleDrying();
    return this.#committedComposite(this.#committedLayers()).toDataURL(type, quality);
  }

  async toBlob(type?: string, quality?: number): Promise<Blob> {
    this.#alive();
    this.#settleDrying();
    return canvasToBlob(this.#committedComposite(this.#committedLayers()), type, quality);
  }

  async loadImage(source: LoadImageSource, options?: LoadImageOptions): Promise<string> {
    this.#alive();
    this.#settleDrying();
    const target = options?.layerId === undefined ? null : this.#layers.require(options.layerId).id;
    const image = await toDrawable(source);
    this.#alive();
    // 読み込みを待つ間に描いた水彩のストロークを、先に乾かす
    this.#settleDrying();
    // canvas の汚染は元に戻せず、以後保存できなくなるため、汚染する画像は描画しない
    if (taintsCanvas(image)) {
      throw new Error(
        '別オリジンの画像を CORS の許可なしに読み込んだ場合など、ピクセルを読み出せない画像は描画できません',
      );
    }

    // 画像の 1 ピクセルがキャンバスの 1 ピクセルになるように、左上を基準として描画する
    const draw = (surface: Surface) => {
      const ctx = context(surface);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(image, 0, 0);
      ctx.restore();
    };

    if (target !== null) {
      // 画像の読み込みを待つ間に削除されていれば RangeError
      const layer = this.#layers.require(target);
      this.#cancelStrokeOn(layer);
      const before = cloneSurface(layer.surface);
      draw(layer.surface);
      const after = cloneSurface(layer.surface);
      this.#commit(
        () => restoreAll(layer.surface, before),
        () => restoreAll(layer.surface, after),
        false,
      );
      return layer.id;
    }

    const before = this.#structure();
    const layer = this.#layers.create(this.#newSurface());
    draw(layer.surface);
    this.#layers.insert(layer, this.#layers.indexOf(this.#layers.activeId) + 1);
    this.#commitStructure(before);
    return layer.id;
  }

  // ---- イベント ----

  on<K extends Paint79EventName>(eventName: K, listener: (event: Paint79EventMap[K]) => void) {
    this.#alive();
    this.#emitter.on(eventName, listener);
  }

  off<K extends Paint79EventName>(eventName: K, listener: (event: Paint79EventMap[K]) => void) {
    this.#alive();
    this.#emitter.off(eventName, listener);
  }

  // ---- 破棄 ----

  destroy(): void {
    this.#alive();
    // 乾燥中のストロークは、乾かさずに中止する(change は発生させない)
    if (this.#drying) cancelAnimationFrame(this.#drying.frame);
    this.#drying = null;
    this.#stroke = null;
    this.#pick = null;
    this.#unbind.forEach((fn) => fn());
    this.#unbind.length = 0;
    this.#emitter.clear();
    this.#history.onChange = null;
    this.#history.clear();
    this.#canvas.remove();
    // canvas のメモリを早めに解放する
    for (const l of this.#layers.layers) {
      l.surface.width = 0;
      l.surface.height = 0;
    }
    this.#destroyed = true;
  }

  // ---- 内部処理 ----

  #alive(): void {
    if (this.#destroyed) throw new Error('この Paint79 インスタンスは destroy() 済みです');
  }

  #newSurface(): Surface {
    return createSurface(this.#canvas.width, this.#canvas.height);
  }

  /** キャンバスサイズを表示用 canvas に反映する。表示上の大きさは pixelRatio で割った値(docs/specs/document-model.md) */
  #applySize(): void {
    const { width, height, pixelRatio } = this.#opts;
    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#canvas.style.width = `${width / pixelRatio}px`;
    this.#canvas.style.height = `${height / pixelRatio}px`;
  }

  /**
   * 書き出し用のレイヤー。描画中のストロークのレイヤーは、ストロークを描き始める前の内容にする。
   * 描き終えていないストロークは取り消される可能性があり、履歴にない内容を保存しないため(docs/specs/api.md)
   */
  #committedLayers(): Layer<Surface>[] {
    const stroke = this.#stroke;
    return this.#layers.layers.map((l) =>
      stroke && stroke.layer === l ? { ...l, surface: stroke.backup } : l,
    );
  }

  /** 書き出し用の完成イメージ。描画中でなければ表示用 canvas をそのまま使う */
  #committedComposite(layers: readonly Layer<Surface>[]): HTMLCanvasElement {
    if (!this.#stroke) return this.#canvas;
    const target = createSurface(this.#canvas.width, this.#canvas.height);
    composite(target, layers, this.#opts.background);
    return target;
  }

  #render(): void {
    composite(this.#canvas, this.#layers.layers, this.#opts.background);
  }

  #emit<K extends Paint79EventName>(name: K, event: Paint79EventMap[K]): void {
    this.#emitter.emit(name, event);
  }

  #emitLayerChange(): void {
    this.#emit('layerchange', {
      layers: this.#layers.info(),
      activeLayerId: this.#layers.activeId,
    });
  }

  #onHistoryChange(): void {
    const next = { canUndo: this.#history.canUndo(), canRedo: this.#history.canRedo() };
    const prev = this.#historyState;
    if (next.canUndo === prev.canUndo && next.canRedo === prev.canRedo) return;
    this.#historyState = next;
    this.#emit('historychange', { ...next });
  }

  #setToolOption<K extends 'tool' | 'color' | 'lineWidth'>(key: K, value: ResolvedOptions[K]) {
    if (this.#opts[key] === value) return;
    this.#opts[key] = value;
    this.#emit('toolchange', {
      tool: this.#opts.tool,
      color: this.#opts.color,
      lineWidth: this.#opts.lineWidth,
    });
  }

  /** 内容の変更を画面とイベントに反映する */
  #afterChange(layersChanged: boolean): void {
    this.#render();
    if (layersChanged) this.#emitLayerChange();
    this.#emit('change', {});
  }

  /**
   * 実行済みの操作を履歴に記録し、変更を反映する。
   * undo / redo は、その操作の前後の状態を復元する関数。
   */
  #commit(undo: () => void, redo: () => void, layersChanged: boolean): void {
    this.#history.push({
      undo: () => {
        undo();
        this.#afterChange(layersChanged);
      },
      redo: () => {
        redo();
        this.#afterChange(layersChanged);
      },
    });
    this.#afterChange(layersChanged);
  }

  #structure(): Structure {
    const order = [...this.#layers.layers];
    return {
      order,
      activeId: this.#layers.activeId,
      props: order.map((l) => [l, pickProps(l)]),
    };
  }

  #restoreStructure(s: Structure): void {
    for (const [layer, props] of s.props) Object.assign(layer, props);
    this.#layers.setOrder(s.order, s.activeId);
  }

  /** レイヤーの構成の変更(before から現在の状態への変更)を履歴に記録する */
  #commitStructure(before: Structure): void {
    const after = this.#structure();
    this.#commit(
      () => this.#restoreStructure(before),
      () => this.#restoreStructure(after),
      true,
    );
  }

  /**
   * 復元するレイヤーの canvas を作る。レイヤー画像をデコードできない場合は null(corrupted)。
   * ピクセル数の合計が上限を超える場合は、デコードする前に Error を投げる。
   * メモリの使用量を抑えるため、レイヤー画像は 1 枚ずつデコードする。
   */
  async #prepareLayers(
    data: Paint79Data,
    size: { width: number; height: number },
  ): Promise<Surface[] | null> {
    if (exceedsOpenPixelLimit({ ...size, layers: data.layers.length })) {
      throw new Error(
        `レイヤーのピクセル数の合計が上限(${MAX_OPEN_PIXELS})を超えるため、読み込めません`,
      );
    }
    const surfaces: Surface[] = [];
    for (const layer of data.layers) {
      let bitmap: ImageBitmap;
      try {
        bitmap = await decodeImage(layer.image, true);
      } catch {
        return null;
      }
      // レイヤー画像のサイズは、検証済みの完成イメージのサイズと同じ
      surfaces.push(surfaceFrom(bitmap, size.width, size.height, false));
      bitmap.close();
    }
    return surfaces;
  }

  /**
   * PSD を開く(docs/specs/psd.md の「読み込み」)。状態を変更する前に、すべてのレイヤーの canvas を作り終える。
   * ag-psd の解析は同期処理なので、途中で destroy() されることはない
   */
  #openPsd(bytes: Uint8Array): OpenResult {
    // バイト列を読み出している間に destroy() されていないか
    this.#alive();
    let structure: ReturnType<typeof readPsdStructure>;
    try {
      structure = readPsdStructure(bytes);
    } catch (e) {
      throw new Error('PSD を読み込めません', { cause: e });
    }
    const { width, height } = structure;
    // 画像を展開する前に、確保するピクセル数を確かめる(レイヤーがなければ統合画像の 1 枚)
    const layerCount = Math.max(1, structure.layerCount);
    if (exceedsOpenPixelLimit({ width, height, layers: layerCount })) {
      throw new Error(
        `レイヤーのピクセル数の合計が上限(${MAX_OPEN_PIXELS})を超えるため、読み込めません`,
      );
    }
    let reason: OpenResult['reason'] = 'no-data';
    if (structure.layerCount > 0) {
      let decoded: DecodedPsd | null = null;
      try {
        decoded = decodePsdLayers(bytes);
      } catch {
        reason = 'corrupted';
      }
      if (decoded) {
        const surfaces = decoded.layers.map((l) => rasterSurface(width, height, l));
        this.#settleDrying();
        this.#cancelStroke();
        this.#opts.width = width;
        this.#opts.height = height;
        // PSD には背景色がないため、PSD の透明部分をそのまま再現する
        this.#opts.background = null;
        const layers = decoded.layers.map((l, i) =>
          this.#layers.create(surfaces[i]!, pickProps(l)),
        );
        // アクティブレイヤーを特定できない場合は最前面
        const active = layers[decoded.activeIndex ?? layers.length - 1]!;
        this.#layers.replaceAll(layers, active.id);
        this.#afterOpen();
        return { restored: true };
      }
    }

    let composite: ReturnType<typeof decodePsdComposite>;
    try {
      composite = decodePsdComposite(bytes);
    } catch (e) {
      throw new Error('PSD を読み込めません', { cause: e });
    }
    if (!composite) throw new Error('PSD に統合画像がないため、読み込めません');
    const surface = rasterSurface(width, height, { left: 0, top: 0, ...composite });
    this.#cancelStroke();
    this.#opts.width = width;
    this.#opts.height = height;
    const layer = this.#layers.create(surface, { name: newLayerName(this.#opts.locale, 1) });
    this.#layers.replaceAll([layer], layer.id);
    this.#afterOpen();
    return { restored: false, reason };
  }

  #afterOpen(): void {
    this.#applySize();
    this.#history.clear();
    this.#render();
    this.#emitLayerChange();
    this.#emit('change', {});
  }

  // ---- ポインター操作 ----

  #bindPointerEvents(): void {
    const listen = (type: string, handler: (e: PointerEvent) => void) => {
      const fn = (e: Event) => handler(e as PointerEvent);
      this.#canvas.addEventListener(type, fn);
      this.#unbind.push(() => this.#canvas.removeEventListener(type, fn));
    };
    listen('pointerdown', (e) => this.#onPointerDown(e));
    listen('pointermove', (e) => this.#onPointerMove(e));
    listen('pointerup', (e) => this.#onPointerUp(e));
    listen('pointercancel', (e) => this.#onPointerCancel(e));
    // ポインターの捕捉が解除された場合は、pointerup を取りこぼしたものとして確定する
    listen('lostpointercapture', (e) => this.#onLostPointerCapture(e));

    // iPadOS では、ペンの入力をスクリブル(手書き入力)や拡大鏡が先に受け取り、素早く書いたストロークの
    // pointerdown が届かないことがある。タッチイベントの既定の動作を抑止すると、これらのジェスチャーに
    // 使われなくなる(Pointer Events は別に届く)。preventDefault() するため passive にしない
    const onTouch = (e: Event) => {
      // TouchEvent のない環境もあるため、changedTouches の有無で扱う
      const touches = (e as Partial<TouchEvent>).changedTouches;
      if (!touches) return;
      const suppress = shouldSuppressTouchDefault({
        // touchType は Safari が通知するプロパティで、TypeScript の DOM の型定義にはない
        touchTypes: Array.from(touches, (t) => (t as Touch & { touchType?: string }).touchType),
        readOnly: this.#opts.readOnly,
        pointerTypes: this.#opts.pointerTypes,
        nonEditing: this.#opts.tool === 'eyedropper',
      });
      if (suppress) e.preventDefault();
    };
    for (const type of ['touchstart', 'touchmove']) {
      this.#canvas.addEventListener(type, onTouch, { passive: false });
      this.#unbind.push(() => this.#canvas.removeEventListener(type, onTouch));
    }
  }

  #onPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'pen') this.#penDetected = true;
    // マウスは主ボタン(左ボタン)のみで描画する
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const layer = this.#layers.active;
    const eyedropper = this.#opts.tool === 'eyedropper';
    // 描画中のストロークと操作中のスポイトは、どちらも同時に 1 つだけ
    const active = this.#stroke ?? this.#pick;
    const decision = decidePointerDown({
      pointerType: e.pointerType,
      readOnly: this.#opts.readOnly,
      pointerTypes: this.#opts.pointerTypes,
      palmRejection: this.#opts.palmRejection,
      penDetected: this.#penDetected,
      layerDrawable: layer.visible && !layer.locked,
      pointerId: e.pointerId,
      activeStrokePointerType: active?.pointerType ?? null,
      activeStrokePointerId: active?.pointerId ?? null,
      nonEditing: eyedropper,
    });
    if (decision === 'ignore') return;
    if (decision === 'restart') {
      // pointerup を取りこぼしていたので、描画中のストローク・操作中のスポイトを確定してから判断し直す
      if (this.#stroke) this.#finishStroke(this.#stroke, null);
      this.#pick = null;
      this.#onPointerDown(e);
      return;
    }
    e.preventDefault();
    this.#settleDrying();
    if (decision === 'replace') {
      if (!this.#cancelStroke()) this.#cancelPick();
    }
    if (eyedropper) this.#startPick(e);
    else this.#startStroke(e, layer);
  }

  #capturePointer(pointerId: number): void {
    try {
      this.#canvas.setPointerCapture(pointerId);
    } catch {
      // 合成イベント等で、ポインターが存在しない場合は捕捉しない
    }
  }

  #startPick(e: PointerEvent): void {
    this.#capturePointer(e.pointerId);
    this.#pick = {
      pointerId: e.pointerId,
      pointerType: e.pointerType as PointerType,
      colorBefore: this.#opts.color,
    };
    this.#pickAt(e);
  }

  /** ポインターの位置の色を、完成イメージ(表示用 canvas)から読み取って描画色にする */
  #pickAt(e: PointerEvent): void {
    // 操作の途中で表示倍率等が変わっても正しい位置を読むよう、矩形はイベントごとに取得する
    const r = this.#canvas.getBoundingClientRect();
    const point = toCanvasPoint(e.clientX, e.clientY, r, this.#opts.width, this.#opts.height);
    const px = pickedPixel(point, this.#opts);
    if (!px) return;
    // スポイトの操作中はストロークを描画していないため、表示用 canvas は完成イメージと一致する
    const color = pickedColor(context(this.#canvas).getImageData(px.x, px.y, 1, 1).data);
    if (color !== null) this.#setToolOption('color', color);
  }

  /** 操作中のスポイトを取り消し、描画色を操作を始める前の色に戻す。取り消した場合 true */
  #cancelPick(): boolean {
    const pick = this.#pick;
    if (!pick) return false;
    this.#pick = null;
    this.#setToolOption('color', pick.colorBefore);
    return true;
  }

  #pointOf(e: PointerEvent, stroke: Pick<Stroke, 'rect' | 'lineWidth' | 'pointerType'>) {
    const { x, y } = toCanvasPoint(
      e.clientX,
      e.clientY,
      stroke.rect,
      this.#opts.width,
      this.#opts.height,
    );
    const width = strokeWidth({
      lineWidth: stroke.lineWidth,
      pressureEnabled: this.#opts.pressure,
      pointerType: stroke.pointerType,
      pressure: e.pressure,
    });
    return { x, y, width };
  }

  #startStroke(e: PointerEvent, layer: Layer<Surface>): void {
    this.#capturePointer(e.pointerId);
    const r = this.#canvas.getBoundingClientRect();
    const stroke: Stroke = {
      pointerId: e.pointerId,
      pointerType: e.pointerType as PointerType,
      layer,
      backup: cloneSurface(layer.surface),
      points: [],
      style: { tool: this.#opts.tool, color: this.#opts.color },
      lineWidth: this.#opts.lineWidth,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      engine: null,
    };
    stroke.engine = createBrushEngine(this.#opts.tool, {
      layer: layer.surface,
      backup: stroke.backup,
      color: this.#opts.color,
      lineWidth: this.#opts.lineWidth,
      settings: this.#brushes,
      pen: stroke.pointerType === 'pen',
    });
    const p = this.#pointOf(e, stroke);
    this.#stroke = stroke;
    if (stroke.engine) {
      stroke.engine.add([this.#sampleOf(e, stroke)]);
    } else {
      stroke.points.push(p);
      drawDot(layer.surface, p, stroke.style);
    }
    this.#render();
    this.#emit('strokestart', {
      pointerType: stroke.pointerType,
      layerId: layer.id,
      x: p.x,
      y: p.y,
      pressure: e.pressure,
    });
  }

  /** ブラシに渡す入力の記録(docs/specs/brushes.md の「入力」) */
  #sampleOf(e: PointerEvent, stroke: Pick<Stroke, 'rect' | 'pointerType'>): RawSample {
    const { x, y } = toCanvasPoint(
      e.clientX,
      e.clientY,
      stroke.rect,
      this.#opts.width,
      this.#opts.height,
    );
    const pen = stroke.pointerType === 'pen';
    return {
      x,
      y,
      cx: e.clientX,
      cy: e.clientY,
      t: e.timeStamp,
      // 筆圧を使わない入力では、ブラシが動かす速さから推定する
      pressure: pen && this.#opts.pressure ? e.pressure : null,
      tilt: pen ? tiltOf(e) : null,
    };
  }

  #extendStroke(stroke: Stroke, events: PointerEvent[]): void {
    if (stroke.engine) {
      stroke.engine.add(events.map((ev) => this.#sampleOf(ev, stroke)));
      this.#render();
      return;
    }
    for (const ev of events) {
      const p = this.#pointOf(ev, stroke);
      const last = stroke.points[stroke.points.length - 1]!;
      if (p.x === last.x && p.y === last.y) continue;
      drawSegment(stroke.layer.surface, last, p, stroke.style);
      stroke.points.push(p);
    }
    this.#render();
  }

  #onPointerMove(e: PointerEvent): void {
    const pick = this.#pick;
    if (pick && e.pointerId === pick.pointerId) {
      const action = decidePointerMove({
        isStrokePointer: true,
        pointerType: e.pointerType,
        buttons: e.buttons,
      });
      // ボタンを離した後のホバー位置の色は読み取らない
      if (action === 'finish') this.#pick = null;
      else this.#pickAt(e);
      return;
    }
    const stroke = this.#stroke;
    const decision = decidePointerMove({
      isStrokePointer: stroke !== null && e.pointerId === stroke.pointerId,
      pointerType: e.pointerType,
      buttons: e.buttons,
    });
    if (!stroke || decision === 'ignore') return;
    if (decision === 'finish') {
      // ボタンを離した後のホバー位置は、ストロークに含めない
      this.#finishStroke(stroke, null);
      return;
    }
    const coalesced = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    this.#extendStroke(stroke, coalesced.length > 0 ? coalesced : [e]);
  }

  #onPointerUp(e: PointerEvent): void {
    if (this.#pick?.pointerId === e.pointerId) this.#pick = null;
    const stroke = this.#stroke;
    if (stroke && e.pointerId === stroke.pointerId) this.#finishStroke(stroke, e);
  }

  #onLostPointerCapture(e: PointerEvent): void {
    if (this.#pick?.pointerId === e.pointerId) this.#pick = null;
    const stroke = this.#stroke;
    if (stroke && e.pointerId === stroke.pointerId) this.#finishStroke(stroke, null);
  }

  /**
   * ストロークを確定し、履歴に記録する。
   * up は pointerup のイベントで、その位置まで線を延ばす。取りこぼしによる確定では null。
   */
  #finishStroke(stroke: Stroke, up: PointerEvent | null): void {
    if (stroke.engine) {
      stroke.engine.end(up ? this.#sampleOf(up, stroke) : null);
    } else if (up) {
      // 離した位置の筆圧は 0 になるため、位置だけを使い、太さは直前の点に合わせる
      const { x, y } = toCanvasPoint(
        up.clientX,
        up.clientY,
        stroke.rect,
        this.#opts.width,
        this.#opts.height,
      );
      const last = stroke.points[stroke.points.length - 1]!;
      if (x !== last.x || y !== last.y) {
        const p = { x, y, width: last.width };
        drawSegment(stroke.layer.surface, last, p, stroke.style);
        stroke.points.push(p);
      }
    }
    this.#stroke = null;
    this.#render();
    if (stroke.engine?.isDrying?.()) {
      // 乾くまでは履歴に記録しない(docs/specs/brushes.md の「乾燥」)。strokeend のリスナーが
      // 書き出し等を行った場合に乾かせるよう、乾燥中の状態にしてからイベントを発生させる
      this.#drying = { stroke, frame: requestAnimationFrame((t) => this.#dryFrame(t)) };
      this.#emit('strokeend', { pointerType: stroke.pointerType, layerId: stroke.layer.id });
      return;
    }
    this.#recordStroke(stroke);
    this.#emit('strokeend', { pointerType: stroke.pointerType, layerId: stroke.layer.id });
    this.#emit('change', {});
  }

  /** 確定したストロークを履歴に記録する */
  #recordStroke(stroke: Stroke): void {
    const { layer, backup } = stroke;
    const rect = stroke.engine
      ? stroke.engine.dirtyRect()
      : strokeBounds(stroke.points, { width: this.#opts.width, height: this.#opts.height });
    if (rect && rect.width > 0 && rect.height > 0) {
      // 変更された範囲だけを保存して、履歴のメモリ使用量を抑える
      const before = copyRect(backup, rect);
      const after = copyRect(layer.surface, rect);
      this.#history.push({
        undo: () => {
          restoreRect(layer.surface, before, rect);
          this.#afterChange(false);
        },
        redo: () => {
          restoreRect(layer.surface, after, rect);
          this.#afterChange(false);
        },
      });
    }
  }

  #dryFrame(now: number): void {
    const drying = this.#drying;
    if (!drying) return;
    const engine = drying.stroke.engine!;
    engine.advance?.(now);
    this.#render();
    if (engine.isDrying?.()) {
      drying.frame = requestAnimationFrame((t) => this.#dryFrame(t));
      return;
    }
    this.#drying = null;
    this.#recordStroke(drying.stroke);
    this.#emit('change', {});
  }

  /**
   * 乾燥中のストロークがあれば、残りの計算を一気に行って乾かし、履歴に記録する。
   * 乾燥中に、ストロークの開始・履歴に記録される操作・書き出し等を行う前に呼ぶ(docs/specs/brushes.md の「乾燥」)
   */
  #settleDrying(): void {
    const drying = this.#drying;
    if (!drying) return;
    cancelAnimationFrame(drying.frame);
    this.#drying = null;
    drying.stroke.engine!.dryAll?.();
    this.#render();
    this.#recordStroke(drying.stroke);
    this.#emit('change', {});
  }

  #onPointerCancel(e: PointerEvent): void {
    if (this.#pick?.pointerId === e.pointerId) this.#cancelPick();
    if (this.#stroke && e.pointerId === this.#stroke.pointerId) this.#cancelStroke();
  }

  /**
   * 描画中のストロークが指定したレイヤーのいずれかに描かれていれば、取り消す。
   * ストロークのレイヤーに影響しない操作では取り消さない(docs/specs/api.md)。
   */
  #cancelStrokeOn(...layers: Layer<Surface>[]): void {
    if (this.#stroke && layers.includes(this.#stroke.layer)) this.#cancelStroke();
  }

  /** 描画中のストロークを取り消す(履歴にもイベントにも残さない)。取り消した場合 true */
  #cancelStroke(): boolean {
    const stroke = this.#stroke;
    if (!stroke) return false;
    this.#stroke = null;
    restoreAll(stroke.layer.surface, stroke.backup);
    this.#render();
    return true;
  }
}
