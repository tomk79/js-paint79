// 選択範囲の枠の表示(DOM 依存)
// 仕様: docs/specs/selection.md の「選択範囲の表示」
import { maskEdgesPath, type Mask } from '../model/selection.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** 破線の長さ(CSS ピクセル) */
const DASH = 4;

// 枠のパスは、マスクの画素(data)ごとに 1 度だけ作る。移動ではマスクの位置だけが変わり、
// data は同じものを使うため、位置は transform で表して作り直さない
const edgePaths = new WeakMap<Uint8Array, string>();

function edgesOf(m: Mask): string {
  let d = edgePaths.get(m.data);
  if (d === undefined) {
    d = maskEdgesPath({ ...m, x: 0, y: 0 });
    edgePaths.set(m.data, d);
  }
  return d;
}

/** 破線が 1 周期(DASH × 2)流れるのにかかる時間(ミリ秒) */
const DASH_PERIOD_MS = 600;

/** 白の実線と、その上に重ねた黒の破線の組 */
class Outline {
  readonly el: SVGGElement;
  readonly #solid: SVGPathElement;
  readonly #dashed: SVGPathElement;

  constructor(doc: Document) {
    const path = (stroke: string) => {
      const p = doc.createElementNS(SVG_NS, 'path');
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', '1');
      // canvas 要素の大きさ(CSS)と画像のピクセル数が異なっても(viewBox による拡大・縮小)、
      // 線の太さと破線の長さを CSS ピクセルで指定するため
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      p.setAttribute('shape-rendering', 'crispEdges');
      return p;
    };
    this.#solid = path('#ffffff');
    this.#dashed = path('#000000');
    this.#dashed.setAttribute('stroke-dasharray', `${DASH} ${DASH}`);
    this.el = doc.createElementNS(SVG_NS, 'g');
    this.el.appendChild(this.#solid);
    this.el.appendChild(this.#dashed);
  }

  set(d: string, x = 0, y = 0): void {
    this.#solid.setAttribute('d', d);
    this.#dashed.setAttribute('d', d);
    if (x === 0 && y === 0) this.el.removeAttribute('transform');
    else this.el.setAttribute('transform', `translate(${x} ${y})`);
  }

  /**
   * 線の太さ・破線の長さを、祖先の要素の CSS の拡大・縮小(scale 倍)で割って指定する。
   * offset は破線の位置(画面上の CSS ピクセル)
   */
  setStroke(scale: number, offset: number): void {
    const width = String(1 / scale);
    const dash = DASH / scale;
    this.#solid.setAttribute('stroke-width', width);
    this.#dashed.setAttribute('stroke-width', width);
    this.#dashed.setAttribute('stroke-dasharray', `${dash} ${dash}`);
    this.#dashed.setAttribute('stroke-dashoffset', String(offset / scale));
  }
}

export class SelectionOverlay {
  readonly el: SVGSVGElement;
  readonly #mask: Outline;
  readonly #preview: Outline;
  readonly #win: Window | null;
  readonly #animate: boolean;
  #hasMask = false;
  #hasPreview = false;
  /** 表示している間に回す requestAnimationFrame の ID(回していなければ 0) */
  #frame = 0;
  #scale = 0;
  #offset = NaN;

  constructor(doc: Document) {
    const svg = doc.createElementNS(SVG_NS, 'svg');
    // canvas 要素の直後に置き、canvas 要素の高さだけ上にずらして重ねる。top / left を指定しない
    // 絶対配置にすると、親要素のスタイル(position 等)によらず、canvas 要素の直後の位置が基準になる
    svg.style.position = 'absolute';
    svg.style.display = 'block';
    svg.style.pointerEvents = 'none';
    svg.style.overflow = 'visible';
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('preserveAspectRatio', 'none');
    this.#win = doc.defaultView;
    const reduce = this.#win?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false;
    this.#animate = !reduce;
    this.#mask = new Outline(doc);
    this.#preview = new Outline(doc);
    svg.appendChild(this.#mask.el);
    svg.appendChild(this.#preview.el);
    this.el = svg;
    this.#updateVisibility();
  }

  /** キャンバスサイズ(画像のピクセル)と、canvas 要素の表示上の大きさ(CSS ピクセル)を反映する */
  setSize(width: number, height: number, cssWidth: number, cssHeight: number): void {
    this.el.setAttribute('viewBox', `0 0 ${width} ${height}`);
    this.el.style.width = `${cssWidth}px`;
    this.el.style.height = `${cssHeight}px`;
    this.el.style.marginTop = `${-cssHeight}px`;
  }

  /** 選択範囲の枠を表示する。null なら消す */
  setMask(m: Mask | null): void {
    this.#hasMask = m !== null;
    if (m) this.#mask.set(edgesOf(m), m.x, m.y);
    else this.#mask.set('');
    this.#updateVisibility();
  }

  /** 選択ツールで作っている図形の線(SVG のパス。キャンバス座標)を表示する。null なら消す */
  setPreview(d: string | null): void {
    this.#hasPreview = d !== null;
    this.#preview.set(d ?? '');
    this.#updateVisibility();
  }

  /** 表示の更新を止める(destroy() で呼ぶ) */
  dispose(): void {
    if (this.#frame) this.#win?.cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  #updateVisibility(): void {
    const visible = this.#hasMask || this.#hasPreview;
    this.el.style.visibility = visible ? 'visible' : 'hidden';
    if (visible && !this.#frame && this.#win) {
      this.#frame = this.#win.requestAnimationFrame(this.#tick);
    }
  }

  /**
   * 表示している間、フレームごとに、表示上の拡大率を測って線の太さ・破線の長さを補正し、破線を流す。
   * vector-effect: non-scaling-stroke は SVG の中の拡大・縮小しか打ち消さず、祖先の HTML 要素の
   * transform(エディタの表示倍率等)では線も太くなる。祖先の transform は変更を知る手段がないため、
   * 毎フレーム測る(表示している間は、破線を流すために毎フレーム描き直しているため、負担は小さい)
   */
  #tick = (now: number): void => {
    this.#frame = 0;
    if (!(this.#hasMask || this.#hasPreview)) return;
    const cssWidth = parseFloat(this.el.style.width);
    const shown = this.el.getBoundingClientRect().width;
    const scale = cssWidth > 0 && shown > 0 ? shown / cssWidth : 1;
    const offset = this.#animate ? -((now / DASH_PERIOD_MS) % 1) * DASH * 2 : 0;
    if (scale !== this.#scale || offset !== this.#offset) {
      this.#scale = scale;
      this.#offset = offset;
      this.#mask.setStroke(scale, offset);
      this.#preview.setStroke(scale, offset);
    }
    this.#frame = this.#win!.requestAnimationFrame(this.#tick);
  };
}
