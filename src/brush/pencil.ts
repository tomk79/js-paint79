// 鉛筆の判断ロジック(DOM 非依存)
// 仕様: docs/specs/brushes.md の「鉛筆」
import { Bounds } from './bounds.js';
import { PAPER_PERIOD, paperMap } from './noise.js';

/** 紙のうち色が乗る割合(grain が 1 の場合)。筆圧が弱い・寝かせているほど、紙の山だけに乗る */
export function pencilLevel(p: number, t: number): number {
  return Math.min(1, Math.max(0.05, 0.25 + 0.75 * Math.pow(p, 0.8) - 0.4 * t));
}

export interface PencilTip {
  /** 向きに沿った半径 */
  rx: number;
  /** 向きと直交する半径 */
  ry: number;
  /** 濃さに掛ける係数 */
  density: number;
}

/** 太さ size、傾き T' のブラシ先。寝かせると芯の腹が紙に当たり、向きに沿って長く、薄くなる */
export function pencilTip(size: number, t: number): PencilTip {
  const r = size / 2;
  return { rx: r * (1 + 3 * t * t), ry: r * (1 + 0.6 * t), density: 1 - 0.45 * t };
}

/** 端に向かって薄くなり始める位置(ブラシ先の半径に対する割合) */
const SOFT_EDGE = 0.5;
/** これ以下の半径のブラシ先は、ピクセルの面積のうち覆う割合で塗る(アンチエイリアス) */
const AA_RADIUS = 0.5;
/** 色が乗るかどうかが切り替わる、紙の高さの幅。境目をなめらかにするため */
const TOOTH_SOFTNESS = 0.08;
/** ブラシ先の直径を 1 回なぞったときに、上限に近づく割合 */
const STROKE_FILL = 0.92;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** ブラシ先を打つ点 */
export interface PencilDab {
  x: number;
  y: number;
  /** 筆圧 */
  p: number;
  /** 傾きの度合い T' */
  tilt: number;
  /** ブラシ先の向き(ラジアン) */
  angle: number;
}

/** ブラシ先を打つ間隔。ブラシ先の長さに比例させ、点の数によって濃さが変わらないようにする */
export function pencilSpacing(size: number, tilt: number): number {
  return Math.max(0.5, pencilTip(size, tilt).rx * 0.3);
}

/**
 * 1 本のストロークの濃さのマップ。ブラシ先を打つたびに、各ピクセルの濃さを、紙の凹凸で決まる上限に近づける。
 * 上限を超えないので、1 本のストロークの中で何度なぞっても、ブラシ先の濃さの最大値より濃くならない
 */
export class PencilCoverage {
  readonly #w: number;
  readonly #h: number;
  readonly #grain: number;
  readonly #alpha: Float32Array;
  readonly #paper = paperMap('fine');
  /** 前回 takeDirty() してから変更した範囲 */
  #dirty = new Bounds();
  /** ストローク全体で変更した範囲 */
  readonly bounds = new Bounds();

  constructor(width: number, height: number, grain: number) {
    this.#w = width;
    this.#h = height;
    this.#grain = grain;
    this.#alpha = new Float32Array(width * height);
  }

  /** ピクセル (x, y) の濃さ(0〜1) */
  at(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.#w || y >= this.#h) return 0;
    return this.#alpha[y * this.#w + x]!;
  }

  /** 濃さのマップ(行優先、幅 width) */
  get data(): Float32Array {
    return this.#alpha;
  }

  /** 前回呼び出してから変更した範囲を返し、空にする */
  takeDirty(): Bounds {
    const d = this.#dirty;
    this.#dirty = new Bounds();
    return d;
  }

  /** 太さ size、濃さ opacity のブラシ先を打つ */
  dab(pt: PencilDab, size: number, opacity: number): void {
    // 太さ 0 は描かない(下で半径に下限を設けるのは、0 より大きい細いブラシ先を消さないため)
    if (!(size > 0)) return;
    const { rx: rx0, ry: ry0, density } = pencilTip(size, pt.tilt);
    const rx = Math.max(0.5, rx0);
    const ry = Math.max(0.5, ry0);
    // 半径の下限で広げたブラシ先は、広げた分だけ薄く塗る(太さの式より太く描かないため)
    const cap = opacity * density * Math.min(1, rx0 / rx, ry0 / ry);
    const level = pencilLevel(pt.p, pt.tilt);
    const lo = 1 - level - TOOTH_SOFTNESS;
    const hi = 1 - level + TOOTH_SOFTNESS;
    const grain = this.#grain;
    // 1 回なぞったときの濃さが、打つ間隔によらず一定になるようにする
    const k = 1 - Math.pow(1 - STROKE_FILL, pencilSpacing(size, pt.tilt) / Math.max(1, ry * 2));
    const cos = Math.cos(pt.angle);
    const sin = Math.sin(pt.angle);
    const R = Math.max(rx, ry) + 1;
    // 細いブラシ先は、ピクセルの中心で楕円の内外を判定すると、ピクセルの境目に沿った線が消える
    // (半径 0.5 の円には、どのピクセルの中心も入らない)。ピクセルの面積のうち楕円が覆う割合を、
    // 濃さの上限と塗る速さに使う。太いブラシ先では使わない(縁は SOFT_EDGE でぼかしているため)
    const thin = Math.min(rx, ry) < AA_RADIUS + 0.5;
    const x0 = Math.max(0, Math.floor(pt.x - R));
    const y0 = Math.max(0, Math.floor(pt.y - R));
    const x1 = Math.min(this.#w - 1, Math.ceil(pt.x + R));
    const y1 = Math.min(this.#h - 1, Math.ceil(pt.y + R));
    const a = this.#alpha;
    const paper = this.#paper;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - pt.y;
      const prow = (y % PAPER_PERIOD) * PAPER_PERIOD;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - pt.x;
        const u = (dx * cos + dy * sin) / rx;
        const v = (-dx * sin + dy * cos) / ry;
        const dd = u * u + v * v;
        if (dd >= 1 && !thin) continue;
        const q = Math.sqrt(dd);
        const soft = q < 1 ? 1 - smoothstep(SOFT_EDGE, 1, q) : 0;
        let shape = soft;
        let coverage = 1;
        if (thin) {
          // 中心からこのピクセルへの向きの、楕円の半径。縁からの距離で、ピクセルを覆う割合を近似する
          const dist = Math.hypot(dx, dy);
          const rdir = q > 0 ? dist / q : Math.min(rx, ry);
          const aa = Math.min(1, Math.max(0, 0.5 - (dist - rdir)));
          // 半径が AA_RADIUS 以下では面積の割合だけを使い、AA_RADIUS + 1 にかけて元の計算へ移す
          const weight = Math.min(1, Math.max(0, AA_RADIUS + 1 - rdir));
          // 覆う割合は濃さの上限にだけ使う(塗る速さにも使うと、1 回なぞったときに上限まで届かない)
          shape = soft + ((aa > 0 ? 1 : 0) - soft) * weight;
          coverage = 1 + (aa - 1) * weight;
          if (shape <= 0) continue;
        }
        const tooth = smoothstep(lo, hi, paper[prow + (x % PAPER_PERIOD)]!);
        // 紙の凹みには、何度なぞっても (1 − grain) 倍までしか乗らない
        const pcap = cap * coverage * (1 - grain + grain * tooth);
        const i = y * this.#w + x;
        const cur = a[i]!;
        if (cur < pcap) a[i] = cur + (pcap - cur) * shape * k;
      }
    }
    this.#dirty.include(pt.x, pt.y, R);
    this.bounds.include(pt.x, pt.y, R);
  }
}
