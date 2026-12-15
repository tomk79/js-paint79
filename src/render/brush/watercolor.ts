// 水彩の描画(DOM 依存)
// 仕様: docs/specs/brushes.md の「水彩」「乾燥」
import type { WatercolorSettings } from '../../brush/settings.js';
import type { RawSample } from '../../brush/stroke-input.js';
import { WatercolorStroke } from '../../brush/watercolor.js';
import type { PixelRect } from '../../input/policy.js';
import { context, createSurface, type Surface } from '../surface.js';
import type { BrushEngine } from './engine.js';

/** 乾燥中に、1 フレームでにじみの計算に使う時間の目安(ミリ秒) */
const FRAME_BUDGET_MS = 8;

/** CSS の色を、canvas に塗らせて RGBA(0〜255)にする */
function rgbaOf(color: string): [number, number, number, number] {
  const ctx = context(createSurface(1, 1));
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0]!, d[1]!, d[2]!, d[3]!];
}

/** 水彩。計算は WatercolorStroke で行い、表示が変わった範囲をレイヤーに書き出す */
export class WatercolorEngine implements BrushEngine {
  readonly #layer: Surface;
  readonly #stroke: WatercolorStroke;

  constructor(opts: {
    layer: Surface;
    backup: Surface;
    color: string;
    lineWidth: number;
    settings: WatercolorSettings;
    pen: boolean;
  }) {
    this.#layer = opts.layer;
    const backup = context(opts.backup);
    this.#stroke = new WatercolorStroke({
      width: opts.layer.width,
      height: opts.layer.height,
      // 混色に使うのは、ストローク前のアクティブレイヤーの色だけ
      read: (x, y, w, h) => backup.getImageData(x, y, w, h).data,
      color: rgbaOf(opts.color),
      lineWidth: opts.lineWidth,
      pen: opts.pen,
      settings: opts.settings,
    });
  }

  add(samples: readonly RawSample[]): void {
    this.#stroke.add(samples);
    this.#flush();
  }

  end(up: RawSample | null): void {
    this.#stroke.end(up, up ? up.t : performance.now());
    this.#flush();
  }

  dirtyRect(): PixelRect | null {
    return this.#stroke.bounds.rect(this.#layer.width, this.#layer.height);
  }

  isDrying(): boolean {
    return this.#stroke.drying;
  }

  advance(now: number): void {
    // 1 フレームで計算する時間を区切り、計算が重いときも画面が固まらないようにする。
    // 計算は飛ばさないので、遅れた分は次のフレームで行う
    const start = performance.now();
    let steps = 1;
    while (steps > 0 && performance.now() - start < FRAME_BUDGET_MS) {
      steps = this.#stroke.advance(now, 1);
    }
    this.#flush();
  }

  dryAll(): void {
    this.#stroke.dryAll();
    this.#flush();
  }

  #flush(): void {
    const rect = this.#stroke.takeChanged();
    if (!rect) return;
    const img = new ImageData(this.#stroke.render(rect), rect.width, rect.height);
    context(this.#layer).putImageData(img, rect.x, rect.y);
  }
}
