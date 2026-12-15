// 線に沿って、一定の間隔でブラシ先を打つ点を求める(DOM 非依存)

/** 動力学を適用したストロークの点 */
export interface BrushPoint {
  /** キャンバスのピクセル座標 */
  x: number;
  y: number;
  /** 筆圧(0〜1) */
  p: number;
  /** 傾きの度合い T'(0〜1) */
  tilt: number;
  /** ブラシ先の向き(ラジアン) */
  angle: number;
  /** PointerEvent.timeStamp */
  t: number;
}

/** 間隔の下限。間隔が 0 に近いと、点が際限なく増えるため */
const MIN_SPACING = 0.25;

function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}

export function lerpPoint(a: BrushPoint, b: BrushPoint, t: number): BrushPoint {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    p: a.p + (b.p - a.p) * t,
    tilt: a.tilt + (b.tilt - a.tilt) * t,
    angle: lerpAngle(a.angle, b.angle, t),
    t: a.t + (b.t - a.t) * t,
  };
}

/**
 * 入力の点をつないだ線に沿って、一定の間隔で点を打つ。
 * 間隔は最後に打った点から決め、端数の距離は次の入力に持ち越す。
 * 点の数や動かす速さによって、ブラシ先の密度が変わらないようにするため
 */
export class Sampler {
  #last: BrushPoint | null = null;
  #lastEmit: BrushPoint | null = null;
  /** 最後に打った点からの距離 */
  #since = 0;

  constructor(private readonly spacing: (p: BrushPoint) => number) {}

  push(p: BrushPoint, emit: (p: BrushPoint) => void): void {
    const last = this.#last;
    this.#last = p;
    if (!last) {
      this.#lastEmit = p;
      emit(p);
      return;
    }
    const len = Math.hypot(p.x - last.x, p.y - last.y);
    if (len === 0) return;
    let pos = 0;
    for (;;) {
      const need = Math.max(MIN_SPACING, this.spacing(this.#lastEmit!)) - this.#since;
      if (pos + need > len + 1e-9) {
        this.#since += len - pos;
        return;
      }
      pos += need;
      const q = lerpPoint(last, p, Math.min(1, pos / len));
      this.#lastEmit = q;
      this.#since = 0;
      emit(q);
    }
  }
}
