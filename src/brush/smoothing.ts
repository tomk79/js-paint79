// 手ブレ補正(DOM 非依存)
// 仕様: docs/specs/brushes.md の「手ブレ補正」

export interface XY {
  x: number;
  y: number;
}

/** smoothing が 1 のときの時定数(ミリ秒) */
const MAX_TAU = 80;

/** ストロークの位置を、指数移動平均でポインターの位置に追従させる */
export class Smoother {
  #x = 0;
  #y = 0;
  #t = 0;
  #started = false;

  constructor(private readonly smoothing: number) {}

  push(x: number, y: number, t: number): XY {
    const tau = this.smoothing * MAX_TAU;
    if (!this.#started || tau <= 0) {
      this.#x = x;
      this.#y = y;
    } else {
      // イベントの間隔によらず、同じ時間で同じだけ追従するよう、経過時間から係数を決める
      const a = 1 - Math.exp(-Math.max(0, t - this.#t) / tau);
      this.#x += (x - this.#x) * a;
      this.#y += (y - this.#y) * a;
    }
    this.#started = true;
    this.#t = t;
    return { x: this.#x, y: this.#y };
  }

  /** ポインターを離した位置まで追いつかせる */
  finish(x: number, y: number): XY {
    this.#x = x;
    this.#y = y;
    return { x, y };
  }
}
