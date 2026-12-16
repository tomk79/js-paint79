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
/**
 * 点の間隔の上限。入り・抜きは点ごとに太さを変えるため、点がまばらだと、中ほどの太さが端の細さに
 * 引きずられる(2 点だけの線は、両端の太さが 0 になり、何も描かれない)。間を補った点で太さを決める。
 * 入り・抜きが短い場合は、その長さの半分まで細かくする(MIN_STEP の 2 倍を下限とする)
 */
const MAX_STEP = 2;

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
 * 図形は作業用の canvas(型)に不透明で塗り、描画色は重ねるときに 1 回だけ塗る。レイヤーへは
 * 濃さの最大値で一様に重ねる。1 本のストロークの中で線が重なっても、濃くならないようにするため
 * (描画色が半透明の場合に、図形ごとに描画色で塗ると、重なった所の透明度が積み重なる)
 */
export class GPenEngine implements BrushEngine {
  readonly #layer: Surface;
  readonly #backup: Surface;
  /** 図形の型(不透明) */
  readonly #buffer: Surface;
  /** 型に描画色を塗ったもの */
  readonly #colored: Surface;
  readonly #color: string;
  readonly #settings: GPenSettings;
  readonly #lineWidth: number;
  readonly #input: StrokeInput;
  readonly #nodes: Node[] = [];
  readonly #bounds = new Bounds();
  readonly #maxStep: number;
  readonly #clip: Path2D | null;
  #alpha = 0;

  constructor(opts: {
    layer: Surface;
    backup: Surface;
    color: string;
    lineWidth: number;
    settings: GPenSettings;
    clip?: Path2D | null;
  }) {
    this.#clip = opts.clip ?? null;
    this.#layer = opts.layer;
    this.#backup = opts.backup;
    this.#color = opts.color;
    this.#lineWidth = opts.lineWidth;
    this.#settings = opts.settings;
    this.#buffer = createSurface(opts.layer.width, opts.layer.height);
    const tapers = [opts.settings.taperStart, opts.settings.taperEnd].filter((t) => t > 0);
    this.#maxStep = Math.max(MIN_STEP * 2, Math.min(MAX_STEP, ...tapers.map((t) => t / 2)));
    this.#colored = createSurface(opts.layer.width, opts.layer.height);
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
      const added = this.#addNode(pt.x, pt.y, w);
      if (added > 0) this.#drawRange(this.#nodes.length - added, dirty);
    }
    // 濃さの最大値が変わった場合は、これまでに描いた全体を重ね直す
    this.#compose(alphaChanged ? this.#bounds : dirty);
  }

  end(up: RawSample | null): void {
    if (up) {
      // 離した位置の筆圧は、直前の点の値(動かさずに筆圧だけ変えた、図形に加えなかった点を含む)
      const pt = this.#input.finish(up);
      this.#addNode(
        pt.x,
        pt.y,
        brushSize(this.#lineWidth, pt.p, this.#settings.sizePressure, GAMMA),
      );
    }
    // 2 点だけの線は、入り・抜きで両端の太さが 0 になり、何も描かれない。中点を加えて太さを決める
    // (点は MIN_STEP 以上離れているので、中点を取れる。3 点以上なら、内側の点が太さを持つ)
    if (this.#nodes.length === 2) {
      const [a, b] = this.#nodes as [Node, Node];
      this.#nodes.splice(1, 0, {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        w: (a.w + b.w) / 2,
        d: (a.d + b.d) / 2,
      });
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

  /** 点を加える。前の点から MAX_STEP を超えて離れている場合は、間を補う。加えた点の数を返す */
  #addNode(x: number, y: number, w: number): number {
    const last = this.#nodes[this.#nodes.length - 1];
    this.#bounds.include(x, y, w / 2);
    if (!last) {
      this.#nodes.push({ x, y, w, d: 0 });
      return 1;
    }
    const step = Math.hypot(x - last.x, y - last.y);
    if (step < MIN_STEP) return 0;
    const count = Math.ceil(step / this.#maxStep);
    for (let k = 1; k <= count; k++) {
      const t = k / count;
      this.#nodes.push({
        x: last.x + (x - last.x) * t,
        y: last.y + (y - last.y) * t,
        w: last.w + (w - last.w) * t,
        d: last.d + step * t,
      });
    }
    return count;
  }

  /** from 番目以降の点の円と、それぞれ直前の点とをつなぐ図形を、まとめて描く(入りだけを適用する) */
  #drawRange(from: number, dirty: Bounds): void {
    const offset = Math.max(0, from - 1);
    const nodes = this.#nodes.slice(offset);
    const radii = nodes.map((n) => (n.w / 2) * taperFactor(n.d, this.#settings.taperStart));
    this.#fill((ctx) => {
      for (let k = from - offset; k < radii.length; k++) this.#appendShape(ctx, radii, k, offset);
    });
    for (const n of nodes) dirty.include(n.x, n.y, n.w / 2);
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
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    build(ctx);
    ctx.fill('nonzero');
    ctx.restore();
  }

  #compose(bounds: Bounds): void {
    const rect = bounds.rect(this.#layer.width, this.#layer.height);
    if (!rect) return;
    const { x, y, width: w, height: h } = rect;
    const ctx = context(this.#colored);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    // copy と source-in は、描いた図形の外側も消すため、範囲を限る
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.#buffer, x, y, w, h, x, y, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = this.#color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    composeRect(this.#layer, this.#backup, this.#colored, rect, this.#alpha, this.#clip);
  }
}
