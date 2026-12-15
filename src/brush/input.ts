// ブラシの入力の処理(DOM 非依存)
// 仕様: docs/specs/brushes.md の「入力」

export interface TiltInput {
  altitudeAngle?: number | undefined;
  azimuthAngle?: number | undefined;
  tiltX: number;
  tiltY: number;
}

export interface Tilt {
  /** 高度角(π/2 で垂直) */
  altitude: number;
  /** 方位角(ペンが向いている方向) */
  azimuth: number;
}

/**
 * ペンの傾き。altitudeAngle / azimuthAngle がなければ、tiltX / tiltY から Pointer Events の仕様の式で換算する
 * (Firefox 等は altitudeAngle を通知しないため)
 */
export function tiltOf(e: TiltInput): Tilt {
  if (typeof e.altitudeAngle === 'number' && typeof e.azimuthAngle === 'number') {
    return { altitude: e.altitudeAngle, azimuth: e.azimuthAngle };
  }
  const { tiltX, tiltY } = e;
  if (tiltX === 0 && tiltY === 0) return { altitude: Math.PI / 2, azimuth: 0 };
  const tanX = Math.tan((tiltX * Math.PI) / 180);
  const tanY = Math.tan((tiltY * Math.PI) / 180);
  let azimuth: number;
  if (tiltX === 0) azimuth = tiltY > 0 ? Math.PI / 2 : (3 * Math.PI) / 2;
  else if (tiltY === 0) azimuth = tiltX > 0 ? 0 : Math.PI;
  else {
    azimuth = Math.atan2(tanY, tanX);
    if (azimuth < 0) azimuth += 2 * Math.PI;
  }
  return { altitude: Math.atan(1 / Math.hypot(tanX, tanY)), azimuth };
}

export interface TimedPoint {
  /** クライアント座標(CSS ピクセル) */
  x: number;
  y: number;
  /** PointerEvent.timeStamp(ミリ秒) */
  t: number;
}

/** これ以上の速さ(CSS ピクセル/ミリ秒)で、推定する筆圧が下限になる */
const MAX_SPEED = 3;
const MIN_PRESSURE = 0.15;
/** 書き始めの速さ。止まった状態から始めると、書き始めが太くなりすぎるため */
const START_SPEED = 1.5;
const SPEED_TAU = 40;
/** 経過時間の下限(ミリ秒)。同じ時刻のイベントで、速さが無限大にならないようにする */
const MIN_DT = 4;

/** 筆圧のない入力で、動かす速さから筆圧を推定する */
export class PressureEstimator {
  #v = START_SPEED;
  #last: TimedPoint | null = null;

  next(p: TimedPoint): number {
    const last = this.#last;
    this.#last = p;
    if (last) {
      const dt = Math.max(p.t - last.t, MIN_DT);
      const raw = Math.hypot(p.x - last.x, p.y - last.y) / dt;
      this.#v += (raw - this.#v) * (1 - Math.exp(-dt / SPEED_TAU));
    }
    return Math.min(1, Math.max(MIN_PRESSURE, 1 - this.#v / MAX_SPEED));
  }
}

/** 筆圧 p の点の太さ。gamma は筆圧の曲線 c(P) = P^gamma の指数 */
export function brushSize(
  lineWidth: number,
  p: number,
  sizePressure: number,
  gamma: number,
): number {
  return lineWidth * (1 - sizePressure * (1 - Math.pow(p, gamma)));
}

/** 筆圧 p の点の濃さ */
export function brushOpacity(opacity: number, opacityPressure: number, p: number): number {
  return opacity * (1 - opacityPressure * (1 - p));
}

/** 傾きの度合い T'(0: 垂直 〜 1: 紙に寝かせた状態)に、ブラシの tilt を掛けた値 */
export function tiltAmount(altitude: number, tilt: number): number {
  const t = 1 - altitude / (Math.PI / 2);
  return Math.min(1, Math.max(0, t)) * tilt;
}
