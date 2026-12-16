// 鉛筆の描画(DOM 依存)
// 仕様: docs/specs/brushes.md の「鉛筆」
import { brushOpacity, brushSize } from '../../brush/input.js';
import { PencilCoverage, pencilSpacing } from '../../brush/pencil.js';
import { Sampler, type BrushPoint } from '../../brush/sampler.js';
import type { PencilSettings } from '../../brush/settings.js';
import { StrokeInput, type RawSample } from '../../brush/stroke-input.js';
import type { PixelRect } from '../../input/policy.js';
import { context, createSurface, type Surface } from '../surface.js';
import { composeRect, type BrushEngine } from './engine.js';

/** 鉛筆の筆圧の曲線 c(P) = P の指数 */
const GAMMA = 1;

/**
 * 紙の凹凸に応じたかすれのある線を描く。濃さのマップ(PencilCoverage)に積み上げた濃さを、
 * 描画色の濃さとしてレイヤーに重ねる
 */
export class PencilEngine implements BrushEngine {
  readonly #layer: Surface;
  readonly #backup: Surface;
  readonly #color: string;
  readonly #settings: PencilSettings;
  readonly #lineWidth: number;
  readonly #input: StrokeInput;
  readonly #sampler: Sampler;
  readonly #coverage: PencilCoverage;
  /** 描画色を付ける前の、濃さだけの画像 */
  readonly #mask: Surface;
  readonly #buffer: Surface;
  readonly #clip: Path2D | null;

  constructor(opts: {
    layer: Surface;
    backup: Surface;
    color: string;
    lineWidth: number;
    settings: PencilSettings;
    clip?: Path2D | null;
  }) {
    this.#clip = opts.clip ?? null;
    const { width, height } = opts.layer;
    this.#layer = opts.layer;
    this.#backup = opts.backup;
    this.#color = opts.color;
    this.#lineWidth = opts.lineWidth;
    this.#settings = opts.settings;
    this.#input = new StrokeInput({ smoothing: opts.settings.smoothing, tilt: opts.settings.tilt });
    this.#sampler = new Sampler((p) => pencilSpacing(this.#size(p), p.tilt));
    this.#coverage = new PencilCoverage(width, height, opts.settings.grain);
    this.#mask = createSurface(width, height);
    this.#buffer = createSurface(width, height);
  }

  add(samples: readonly RawSample[]): void {
    for (const s of samples) this.#walk(this.#input.push(s));
    this.#flush();
  }

  end(up: RawSample | null): void {
    if (up) this.#walk(this.#input.finish(up));
    this.#flush();
  }

  dirtyRect(): PixelRect | null {
    return this.#coverage.bounds.rect(this.#layer.width, this.#layer.height);
  }

  #size(p: BrushPoint): number {
    return brushSize(this.#lineWidth, p.p, this.#settings.sizePressure, GAMMA);
  }

  #walk(p: BrushPoint): void {
    this.#sampler.push(p, (q) => {
      const opacity = brushOpacity(this.#settings.opacity, this.#settings.opacityPressure, q.p);
      this.#coverage.dab(q, this.#size(q), opacity);
    });
  }

  /** 濃さのマップのうち変更した範囲に描画色を付けて、レイヤーに重ね直す */
  #flush(): void {
    const rect = this.#coverage.takeDirty().rect(this.#layer.width, this.#layer.height);
    if (!rect) return;
    const { x, y, width: w, height: h } = rect;
    const img = new ImageData(w, h);
    const d = img.data;
    const src = this.#coverage.data;
    const W = this.#layer.width;
    for (let j = 0; j < h; j++) {
      let i = (y + j) * W + x;
      let o = j * w * 4 + 3;
      for (let k = 0; k < w; k++, i++, o += 4) d[o] = Math.round(src[i]! * 255);
    }
    context(this.#mask).putImageData(img, x, y);
    // 描画色は CSS の色の文字列なので、濃さの画像を型にして canvas に塗らせる
    const ctx = context(this.#buffer);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    // copy と source-in は、描いた図形の外側も消すため、範囲を限る
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.#mask, x, y, w, h, x, y, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = this.#color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    composeRect(this.#layer, this.#backup, this.#buffer, rect, 1, this.#clip);
  }
}
