// ポインターの入力を、ブラシの点に変換する(DOM 非依存)
// 仕様: docs/specs/brushes.md の「入力」
import { PressureEstimator, tiltAmount, type Tilt } from './input.js';
import type { BrushPoint } from './sampler.js';
import { Smoother } from './smoothing.js';

export interface RawSample {
  /** キャンバスのピクセル座標 */
  x: number;
  y: number;
  /** クライアント座標(速さの計算に使う) */
  cx: number;
  cy: number;
  /** PointerEvent.timeStamp */
  t: number;
  /** ペンの筆圧。筆圧を使わない場合は null */
  pressure: number | null;
  /** ペンの傾き。傾きの情報がない場合は null */
  tilt: Tilt | null;
}

/** 動かしている向きを更新する最小の移動量(ピクセル)。わずかな揺れで向きが変わらないようにする */
const MIN_MOVE_FOR_ANGLE = 0.5;

/** 1 本のストロークの入力を、筆圧・傾き・手ブレ補正を適用したブラシの点に変換する */
export class StrokeInput {
  readonly #estimator = new PressureEstimator();
  readonly #smoother: Smoother;
  #last: BrushPoint | null = null;
  /** 直前の点のペンの向き。傾きの情報がない入力では null */
  #penAngle: number | null = null;
  /** 動かしている向き(傾きの情報がない場合の向き) */
  #moveAngle = 0;
  #anchorX = 0;
  #anchorY = 0;

  constructor(private readonly opts: { smoothing: number; tilt: number }) {
    this.#smoother = new Smoother(opts.smoothing);
  }

  push(s: RawSample): BrushPoint {
    const p =
      s.pressure !== null
        ? Math.min(1, Math.max(0, s.pressure))
        : this.#estimator.next({ x: s.cx, y: s.cy, t: s.t });
    const { x, y } = this.#smoother.push(s.x, s.y, s.t);
    this.#penAngle = s.tilt ? s.tilt.azimuth : null;
    const tilt = s.tilt ? tiltAmount(s.tilt.altitude, this.opts.tilt) : 0;
    return this.#emit(x, y, p, tilt, s.t);
  }

  /**
   * ポインターを離した位置の点。位置だけを使い、筆圧と傾きは直前の点の値を使う
   * (ペンを離した瞬間の筆圧は 0 になるため)
   */
  finish(s: RawSample): BrushPoint {
    const { x, y } = this.#smoother.finish(s.x, s.y);
    const last = this.#last;
    return this.#emit(x, y, last ? last.p : 1, last ? last.tilt : 0, s.t);
  }

  #emit(x: number, y: number, p: number, tilt: number, t: number): BrushPoint {
    if (!this.#last) {
      this.#anchorX = x;
      this.#anchorY = y;
    } else if (Math.hypot(x - this.#anchorX, y - this.#anchorY) >= MIN_MOVE_FOR_ANGLE) {
      this.#moveAngle = Math.atan2(y - this.#anchorY, x - this.#anchorX);
      this.#anchorX = x;
      this.#anchorY = y;
    }
    const point = { x, y, p, tilt, angle: this.#penAngle ?? this.#moveAngle, t };
    this.#last = point;
    return point;
  }
}
