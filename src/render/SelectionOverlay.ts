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

/** 白の実線と、その上に重ねた黒の破線の組 */
class Outline {
  readonly el: SVGGElement;
  readonly #paths: SVGPathElement[];

  constructor(doc: Document, animate: boolean) {
    const path = (stroke: string, dashed: boolean) => {
      const p = doc.createElementNS(SVG_NS, 'path');
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', '1');
      // canvas 要素が拡大・縮小されて表示されても、線の太さを 1 CSS ピクセルに保つ
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      p.setAttribute('shape-rendering', 'crispEdges');
      if (dashed) {
        p.setAttribute('stroke-dasharray', `${DASH} ${DASH}`);
        if (animate) {
          const a = doc.createElementNS(SVG_NS, 'animate');
          a.setAttribute('attributeName', 'stroke-dashoffset');
          a.setAttribute('from', '0');
          a.setAttribute('to', String(-DASH * 2));
          a.setAttribute('dur', '0.6s');
          a.setAttribute('repeatCount', 'indefinite');
          p.appendChild(a);
        }
      }
      return p;
    };
    this.#paths = [path('#ffffff', false), path('#000000', true)];
    this.el = doc.createElementNS(SVG_NS, 'g');
    for (const p of this.#paths) this.el.appendChild(p);
  }

  set(d: string, x = 0, y = 0): void {
    for (const p of this.#paths) p.setAttribute('d', d);
    if (x === 0 && y === 0) this.el.removeAttribute('transform');
    else this.el.setAttribute('transform', `translate(${x} ${y})`);
  }
}

export class SelectionOverlay {
  readonly el: SVGSVGElement;
  readonly #mask: Outline;
  readonly #preview: Outline;
  #hasMask = false;
  #hasPreview = false;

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
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#mask = new Outline(doc, !reduce);
    this.#preview = new Outline(doc, !reduce);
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

  #updateVisibility(): void {
    this.el.style.visibility = this.#hasMask || this.#hasPreview ? 'visible' : 'hidden';
  }
}
