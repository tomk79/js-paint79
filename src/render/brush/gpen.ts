// Gペンの描画(DOM 依存)
// 仕様: docs/specs/brushes.md の「Gペン」
import { gpenRadii, taperFactor, tangentQuad } from '../../brush/gpen.js';
import { brushOpacity, brushSize } from '../../brush/input.js';
import type { GPenSettings } from '../../brush/settings.js';
import { StrokeInput, type RawSample } from '../../brush/stroke-input.js';
import type { PixelRect } from '../../input/policy.js';
import { context, createSurface, type Surface } from '../surface.js';
import { Bounds } from '../../brush/bounds.js';
import { composeRect, type BrushEngine } from './engine.js';

/** Gペンの筆圧の曲線 c(P) = P^1.4 の指数 */
const GAMMA = 1.4;
/** これより近い点は加えない。ほぼ同じ位置の点で、輪郭の計算が不安定にならないようにするため */
const MIN_STEP = 0.25;

interface Node {
  x: number;
  y: number;
  /** 入り・抜きを適用する前の太さ */
  w: number;
  /** 書き始めからの距離 */
  d: number;
}

/**
 * 輪郭のくっきりした線を、各点の円と、隣り合う円の共通外接線でできる四角形を合わせた図形として描く。
 * 図形は作業用の canvas に不透明で塗り、レイヤーへは濃さの最大値で一様に重ねる。
 * 1 本のストロークの中で線が重なっても、濃くならないようにするため
 */
export class GPenEngine implements BrushEngine {
  readonly #layer: Surface;
  readonly #backup: Surface;
  readonly #buffer: Surface;
  readonly #color: string;
  readonly #settings: GPenSettings;
  readonly #lineWidth: number;
  readonly #input: StrokeInput;
  readonly #nodes: Node[] = [];
  readonly #bounds = new Bounds();
  #alpha = 0;

  constructor(opts: {
    layer: Surface;
    backup: Surface;
    color: string;
    lineWidth: number;
    settings: GPenSettings;
  }) {
    this.#layer = opts.layer;
    this.#backup = opts.backup;
    this.#color = opts.color;
    this.#lineWidth = opts.lineWidth;
    this.#settings = opts.settings;
    this.#buffer = createSurface(opts.layer.width, opts.layer.height);
    // Gペンは傾きを使わない
    this.#input = new StrokeInput({ smoothing: opts.settings.smoothing, tilt: 0 });
  }

  add(samples: readonly RawSample[]): void {
    const dirty = new Bounds();
    let alphaChanged = false;
    for (const s of samples) {
      const pt = this.#input.push(s);
      const alpha = brushOpacity(this.#settings.opacity, this.#settings.opacityPressure, pt.p);
      if (alpha > this.#alpha) {
        this.#alpha = alpha;
        alphaChanged = true;
      }
      const w = brushSize(this.#lineWidth, pt.p, this.#settings.sizePressure, GAMMA);
      if (this.#addNode(pt.x, pt.y, w)) this.#drawLast(dirty);
    }
    // 濃さの最大値が変わった場合は、これまでに描いた全体を重ね直す
    this.#compose(alphaChanged ? this.#bounds : dirty);
  }

  end(up: RawSample | null): void {
    if (up) {
      const pt = this.#input.finish(up);
      const last = this.#nodes[this.#nodes.length - 1];
      this.#addNode(pt.x, pt.y, last ? last.w : this.#lineWidth);
    }
    // 抜きを適用して(動かさずに離した場合は円として)描き直す
    const ctx = context(this.#buffer);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.#buffer.width, this.#buffer.height);
    ctx.restore();
    const radii = gpenRadii(this.#nodes, this.#settings.taperStart, this.#settings.taperEnd, true);
    this.#fill((ctx) => {
      for (let i = 0; i < this.#nodes.length; i++) this.#appendShape(ctx, radii, i);
    });
    this.#compose(this.#bounds);
  }

  dirtyRect(): PixelRect | null {
    return this.#bounds.rect(this.#layer.width, this.#layer.height);
  }

  #addNode(x: number, y: number, w: number): boolean {
    const last = this.#nodes[this.#nodes.length - 1];
    if (last) {
      const step = Math.hypot(x - last.x, y - last.y);
      if (step < MIN_STEP) return false;
      this.#nodes.push({ x, y, w, d: last.d + step });
    } else {
      this.#nodes.push({ x, y, w, d: 0 });
    }
    this.#bounds.include(x, y, w / 2);
    return true;
  }

  /** 最後に加えた点の円と、直前の点とをつなぐ図形を描く(入りだけを適用する) */
  #drawLast(dirty: Bounds): void {
    const i = this.#nodes.length - 1;
    const radii = this.#nodes.slice(Math.max(0, i - 1)).map((n) => {
      return (n.w / 2) * taperFactor(n.d, this.#settings.taperStart);
    });
    this.#fill((ctx) => this.#appendShape(ctx, radii, radii.length - 1, i - (radii.length - 1)));
    const n = this.#nodes[i]!;
    dirty.include(n.x, n.y, n.w / 2);
    const prev = this.#nodes[i - 1];
    if (prev) dirty.include(prev.x, prev.y, prev.w / 2);
  }

  /**
   * radii[k] の点(this.#nodes[k + offset])の円と、直前の点とをつなぐ四角形をパスに加える。
   * 円と四角形は同じ向きに描くので、nonzero で塗ると重なった部分も合わさる
   */
  #appendShape(
    ctx: CanvasRenderingContext2D,
    radii: readonly number[],
    k: number,
    offset = 0,
  ): void {
    const n = this.#nodes[k + offset]!;
    const r = radii[k]!;
    if (r > 0) {
      ctx.moveTo(n.x + r, n.y);
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    }
    if (k === 0) return;
    const p = this.#nodes[k - 1 + offset]!;
    const quad = tangentQuad(p.x, p.y, radii[k - 1]!, n.x, n.y, r);
    if (!quad) return;
    ctx.moveTo(quad[0]![0], quad[0]![1]);
    for (let j = 1; j < 4; j++) ctx.lineTo(quad[j]![0], quad[j]![1]);
    ctx.closePath();
  }

  #fill(build: (ctx: CanvasRenderingContext2D) => void): void {
    const ctx = context(this.#buffer);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = this.#color;
    ctx.beginPath();
    build(ctx);
    ctx.fill('nonzero');
    ctx.restore();
  }

  #compose(bounds: Bounds): void {
    const rect = bounds.rect(this.#layer.width, this.#layer.height);
    if (rect) composeRect(this.#layer, this.#backup, this.#buffer, rect, this.#alpha);
  }
}
