// 水彩の計算(DOM 非依存)
// 仕様: docs/specs/brushes.md の「水彩」「乾燥」
import { Bounds } from './bounds.js';
import { brushOpacity, brushSize } from './input.js';
import { PAPER_PERIOD, paperMap } from './noise.js';
import { Sampler, type BrushPoint } from './sampler.js';
import type { WatercolorSettings } from './settings.js';
import { StrokeInput, type RawSample } from './stroke-input.js';
import type { PixelRect } from '../input/policy.js';

// ---- 混色(Kubelka–Munk の単一定数モデル) ----
// 絵の具の色を、RGB の各チャンネルの「吸収と散乱の比 K/S」で表す。
// K/S は絵の具の量に比例して足し合わせられるので、量で重み付けした平均が混ぜた色になる。
// 黄色(青を吸収)と青(赤と緑を吸収)を混ぜると、両方が吸収しない緑が残る。

/** 反射率の下限。0 だと K/S が無限大になるため。sRGB の 1 の反射率(約 0.0003)より小さくし、暗い色を区別できるようにする */
const MIN_REFLECTANCE = 0.0002;

const SRGB_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** sRGB(0〜255)の値ごとの K/S */
const KS_OF_SRGB = new Float32Array(256);
for (let i = 0; i < 256; i++) KS_OF_SRGB[i] = ksOf(SRGB_TO_LINEAR[i]!);

/** 反射率(線形)から K/S */
function ksOf(reflectance: number): number {
  const r = Math.max(MIN_REFLECTANCE, Math.min(1, reflectance));
  return ((1 - r) * (1 - r)) / (2 * r);
}

/** K/S から反射率(線形) */
function reflectanceOf(ks: number): number {
  return 1 + ks - Math.sqrt(ks * ks + 2 * ks);
}

const LINEAR_LUT_SIZE = 4096;
const LINEAR_TO_SRGB = new Uint8ClampedArray(LINEAR_LUT_SIZE + 1);
for (let i = 0; i <= LINEAR_LUT_SIZE; i++) {
  const c = i / LINEAR_LUT_SIZE;
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  LINEAR_TO_SRGB[i] = Math.round(s * 255);
}

/** K/S から sRGB(0〜255)。sRGB の各値の K/S の中で最も近いものを選ぶので、往復しても値が変わらない */
function srgbOfKs(ks: number): number {
  const lin = reflectanceOf(ks);
  let v =
    LINEAR_TO_SRGB[lin <= 0 ? 0 : lin >= 1 ? LINEAR_LUT_SIZE : (lin * LINEAR_LUT_SIZE + 0.5) | 0]!;
  // 表の丸めで 1 ずれることがあるため、K/S が近い隣の値と比べる(K/S は値が大きいほど小さい)
  if (v < 255 && Math.abs(KS_OF_SRGB[v + 1]! - ks) < Math.abs(KS_OF_SRGB[v]! - ks)) v++;
  else if (v > 0 && Math.abs(KS_OF_SRGB[v - 1]! - ks) < Math.abs(KS_OF_SRGB[v]! - ks)) v--;
  return v;
}

export type Rgb = readonly [number, number, number];

/** 絵の具を、量で重み付けして混ぜた色(sRGB、0〜255) */
export function mixPaint(
  paints: readonly { rgb: Rgb; amount: number }[],
): [number, number, number] {
  const ks = [0, 0, 0];
  let total = 0;
  for (const { rgb, amount } of paints) {
    for (let c = 0; c < 3; c++) ks[c]! += KS_OF_SRGB[rgb[c]!]! * amount;
    total += amount;
  }
  if (total <= 0) return [0, 0, 0];
  return [srgbOfKs(ks[0]! / total), srgbOfKs(ks[1]! / total), srgbOfKs(ks[2]! / total)];
}

// ---- 筆の形 ----

/** 太さ size、傾き T' の筆の形。rx は向きに沿った半径、ry は直交する半径 */
export function watercolorTip(
  size: number,
  tilt: number,
  pen: boolean,
): { rx: number; ry: number } {
  const r = Math.max(1, size / 2);
  // ペンを寝かせると、穂先の向きに沿って長くなる。マウスとタッチでは、動かす向きに少し長い形にする
  return { rx: r * (pen ? 1 + 1.8 * tilt : 1.15), ry: r * (1 + 0.3 * tilt) };
}

/** 水彩の筆圧の曲線 c(P) = P の指数 */
const GAMMA = 1;
/** にじみの計算 1 回あたりの時間(ミリ秒) */
export const STEP_MS = 16;
/** water が 1 のときに乾くまでの時間(ミリ秒) */
const DRY_MS = 1500;
/** 描いている間に、1 つの入力で進める計算の最大回数。遅れた分は飛ばし、描く操作が重くならないようにする */
const MAX_STEPS_PER_INPUT = 2;

/** 乾くまでに行うにじみの計算の回数 */
export function dryingSteps(water: number): number {
  return Math.ceil((water * DRY_MS) / STEP_MS);
}

// ---- にじみの計算の定数 ----
/** 計算を行うタイルの 1 辺(ピクセル) */
const TS = 16;
/** 計算する領域を、筆の届く範囲の外側に広げる幅。にじんで広がる分を含めるため */
const MARGIN = 160;
const EPS = 1e-4;
/** 隣との水の量の差がこれ未満なら、流れを計算しない */
const FLOW_EPS = 1e-5;
/** 水の流れやすさ(安定に計算できる上限 0.25 の近く) */
const FLOW = 0.24;
/** 1 回の計算の中で、水と色素の流れを計算する回数。にじみが、乾くまでの間に十分に広がるようにする */
const FLOW_ITERATIONS = 2;
/** 乾いた紙に染み込むのに必要な水の量の目安 */
const SOAK_THRESHOLD = 0.15;
/** 筆が置く水の量(water が 1 の場合) */
const WATER_LOAD = 1.6;
/** 1 回の計算で蒸発する水の量 */
const EVAPORATION = 0.006;
/** 縁(乾いた隣があるセル)の蒸発の速さの倍率(edge が 1 の場合) */
const EDGE_EVAPORATION = 3;
/** 1 回の計算で紙に定着する色素の割合 */
const DEPOSITION = 0.03;
/** 筆が、紙に定着した色素を水に溶かし出す割合(mixing が 1 の場合) */
const LIFT = 0.08;
/** 筆が、溶かし出した色を拾う割合(mixing が 1 の場合) */
const PICKUP = 0.12;
/** 1 組の隣り合うセルの間で、1 回に流れる色素の割合の上限。4 方向へ流れても元の量を超えないようにする */
const MAX_TRANSFER = 0.24;
/** 筆の 1 回の通過で、溶かし出し等が進む割合 */
const PASS_FILL = 0.9;

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 計算する領域。セルはキャンバスのピクセルに対応する。
 * 色素は「量 A」と「量 × K/S」を持つ。どちらも足し合わせられるので、色素が流れたり定着したりしても、
 * 量と色が保たれる。表示する色は K/S = S / A、不透明度は min(1, A)
 */
class Region {
  readonly n: number;
  readonly tw: number;
  readonly th: number;
  /** 水の量 */
  readonly w: Float32Array;
  /** 水に浮いている色素 */
  readonly pa: Float32Array;
  readonly pr: Float32Array;
  readonly pg: Float32Array;
  readonly pb: Float32Array;
  /** 紙に定着した色素(ストローク前のレイヤーの色を含む) */
  readonly da: Float32Array;
  readonly dr: Float32Array;
  readonly dg: Float32Array;
  readonly db: Float32Array;
  /** このストロークで筆が置いた色素の濃さ。同じ所に繰り返し置いて濃くならないようにする */
  readonly placed: Float32Array;
  /** ストローク前のレイヤーの色素の量 */
  readonly base: Float32Array;
  /** このストロークで変化したセル(1)。変化していないセルは、元のレイヤーの値をそのまま書き出す */
  readonly touched: Uint8Array;
  /** ストローク前のレイヤーの値(RGBA) */
  readonly orig: Uint8ClampedArray;
  /** 紙の高さ(計算のたびに紙の模様の表を引かないよう、領域を作るときに求めておく) */
  readonly h: Float32Array;
  // 計算用の一時領域
  readonly w2: Float32Array;
  readonly pa2: Float32Array;
  readonly pr2: Float32Array;
  readonly pg2: Float32Array;
  readonly pb2: Float32Array;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
    readonly height: number,
    orig: Uint8ClampedArray,
    paper: Float32Array,
  ) {
    const n = width * height;
    this.n = n;
    this.tw = Math.ceil(width / TS);
    this.th = Math.ceil(height / TS);
    const f = () => new Float32Array(n);
    this.w = f();
    this.pa = f();
    this.pr = f();
    this.pg = f();
    this.pb = f();
    this.da = f();
    this.dr = f();
    this.dg = f();
    this.db = f();
    this.placed = f();
    this.base = f();
    this.touched = new Uint8Array(n);
    this.orig = orig;
    this.h = f();
    for (let yy = 0; yy < height; yy++) {
      const prow = ((y + yy) % PAPER_PERIOD) * PAPER_PERIOD;
      for (let xx = 0; xx < width; xx++) {
        this.h[yy * width + xx] = paper[prow + ((x + xx) % PAPER_PERIOD)]!;
      }
    }
    this.w2 = f();
    this.pa2 = f();
    this.pr2 = f();
    this.pg2 = f();
    this.pb2 = f();
    for (let i = 0; i < n; i++) {
      const a = orig[i * 4 + 3]! / 255;
      if (a === 0) continue;
      this.da[i] = a;
      this.base[i] = a;
      this.dr[i] = KS_OF_SRGB[orig[i * 4]!]! * a;
      this.dg[i] = KS_OF_SRGB[orig[i * 4 + 1]!]! * a;
      this.db[i] = KS_OF_SRGB[orig[i * 4 + 2]!]! * a;
    }
  }

  /** 別の領域の内容を、位置を合わせて写す */
  copyFrom(old: Region): void {
    const ox = old.x - this.x;
    const oy = old.y - this.y;
    const keys = [
      'w',
      'pa',
      'pr',
      'pg',
      'pb',
      'da',
      'dr',
      'dg',
      'db',
      'placed',
      'base',
      'touched',
    ] as const;
    for (let y = 0; y < old.height; y++) {
      const so = y * old.width;
      const dst = (y + oy) * this.width + ox;
      for (const k of keys) this[k].set(old[k].subarray(so, so + old.width), dst);
    }
  }
}

export interface WatercolorStrokeOptions {
  /** キャンバスのピクセルサイズ */
  width: number;
  height: number;
  /** ストローク前のアクティブレイヤーの、矩形の範囲の RGBA(行優先)。混色に使うのはこのレイヤーだけ */
  read: (x: number, y: number, width: number, height: number) => Uint8ClampedArray;
  /** 描画色(sRGB と不透明度、0〜255) */
  color: readonly [number, number, number, number];
  lineWidth: number;
  /** ペンの入力か(筆の形を、ペンの傾きで決めるか、動かす向きで決めるか) */
  pen: boolean;
  /** ストロークの開始時点の設定 */
  settings: WatercolorSettings;
}

/**
 * 水彩の 1 本のストローク。水と色素をセルごとに計算し、にじみ・縁の色溜まり・色むら・混色を表す。
 * 計算は入力の時刻と決まった回数だけで進めるので、同じ入力からは同じ結果になる
 */
export class WatercolorStroke {
  readonly #o: WatercolorStrokeOptions;
  readonly #input: StrokeInput;
  readonly #sampler: Sampler;
  readonly #paper = paperMap('coarse');
  #reg: Region | null = null;
  /** 筆に含んだ絵の具の K/S */
  readonly #load: [number, number, number];
  /** 前回 takeChanged() してから変化したタイル */
  #changed = new Set<number>();
  /** 水か浮いた色素があるタイル */
  #wet = new Set<number>();
  /** 変化した範囲(ストローク全体) */
  readonly bounds = new Bounds();
  #startT: number | null = null;
  #steps = 0;
  #endT: number | null = null;
  #dryDone = 0;
  readonly #dryTotal: number;
  #finished = false;

  constructor(options: WatercolorStrokeOptions) {
    this.#o = options;
    const { settings, color } = options;
    this.#input = new StrokeInput({ smoothing: settings.smoothing, tilt: settings.tilt });
    this.#sampler = new Sampler((p) => Math.max(0.75, this.#tip(p).ry * 0.12));
    this.#load = [KS_OF_SRGB[color[0]]!, KS_OF_SRGB[color[1]]!, KS_OF_SRGB[color[2]]!];
    this.#dryTotal = dryingSteps(settings.water);
  }

  /** 乾燥中か(ポインターを離した後、乾くまでの間) */
  get drying(): boolean {
    return this.#endT !== null && !this.#finished;
  }

  add(samples: readonly RawSample[]): void {
    for (const s of samples) this.#walk(this.#input.push(s));
  }

  /** ポインターを離した。up は離した位置(取りこぼしによる確定では null)、now は離した時刻 */
  end(up: RawSample | null, now: number): void {
    if (this.#endT !== null) return;
    if (up) this.#walk(this.#input.finish(up));
    this.#endT = now;
    // water が 0 の場合は、乾燥を待たない
    if (this.#dryTotal === 0) this.#finalize();
  }

  /**
   * 時刻 now までの乾燥の計算を、最大 maxSteps 回進める。行った回数を返す。
   * 遅れても飛ばさず、乾くまでの計算の回数を一定に保つ(待っても一気に乾かしても、結果を同じにするため)
   */
  advance(now: number, maxSteps = 3): number {
    if (!this.drying) return 0;
    const due = Math.floor((now - this.#endT!) / STEP_MS) - this.#dryDone;
    let done = 0;
    for (; done < Math.min(due, maxSteps) && this.#dryDone < this.#dryTotal; done++) {
      this.#step();
      this.#dryDone++;
    }
    if (this.#dryDone >= this.#dryTotal) this.#finalize();
    return done;
  }

  /** 残りの乾燥の計算を一気に行い、乾かす */
  dryAll(): void {
    if (this.#finished) return;
    if (this.#endT === null) this.end(null, 0);
    while (this.#dryDone < this.#dryTotal) {
      this.#step();
      this.#dryDone++;
    }
    this.#finalize();
  }

  /** 前回呼び出してから表示が変わった範囲(キャンバスの座標)を返す */
  takeChanged(): PixelRect | null {
    const reg = this.#reg;
    if (!reg || this.#changed.size === 0) return null;
    const b = new Bounds();
    for (const t of this.#changed) {
      const x = reg.x + (t % reg.tw) * TS;
      const y = reg.y + Math.floor(t / reg.tw) * TS;
      b.include(x + TS / 2, y + TS / 2, TS / 2);
    }
    this.#changed.clear();
    return clipRect(b, reg);
  }

  /** キャンバスの矩形の範囲の、今の色(RGBA、行優先) */
  render(rect: PixelRect): Uint8ClampedArray<ArrayBuffer> {
    const out = new Uint8ClampedArray(rect.width * rect.height * 4);
    const reg = this.#reg;
    for (let y = 0; y < rect.height; y++) {
      const gy = rect.y + y;
      for (let x = 0; x < rect.width; x++) {
        const gx = rect.x + x;
        const o = (y * rect.width + x) * 4;
        if (
          !reg ||
          gx < reg.x ||
          gy < reg.y ||
          gx >= reg.x + reg.width ||
          gy >= reg.y + reg.height
        ) {
          // 計算する領域の外は、ストローク前のレイヤーのまま
          out.set(this.#o.read(gx, gy, 1, 1), o);
          continue;
        }
        const i = (gy - reg.y) * reg.width + (gx - reg.x);
        if (!reg.touched[i]) {
          out[o] = reg.orig[i * 4]!;
          out[o + 1] = reg.orig[i * 4 + 1]!;
          out[o + 2] = reg.orig[i * 4 + 2]!;
          out[o + 3] = reg.orig[i * 4 + 3]!;
          continue;
        }
        const a = reg.pa[i]! + reg.da[i]!;
        if (a * 255 < 0.5) continue;
        out[o] = srgbOfKs((reg.pr[i]! + reg.dr[i]!) / a);
        out[o + 1] = srgbOfKs((reg.pg[i]! + reg.dg[i]!) / a);
        out[o + 2] = srgbOfKs((reg.pb[i]! + reg.db[i]!) / a);
        out[o + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
    return out;
  }

  #tip(p: BrushPoint): { rx: number; ry: number } {
    const size = brushSize(this.#o.lineWidth, p.p, this.#o.settings.sizePressure, GAMMA);
    return watercolorTip(size, p.tilt, this.#o.pen);
  }

  #walk(p: BrushPoint): void {
    this.#sampler.push(p, (q) => {
      // 描いている間は、入力の時刻に従ってにじみの計算を進める
      if (this.#startT === null) this.#startT = q.t;
      const due = Math.floor((q.t - this.#startT) / STEP_MS) - this.#steps;
      for (let i = 0; i < Math.min(due, MAX_STEPS_PER_INPUT); i++) this.#step();
      if (due > 0) this.#steps += due;
      this.#dab(q);
    });
  }

  // ---- 領域 ----

  /** 指定した矩形を含むように、計算する領域を広げる */
  #ensure(x0: number, y0: number, x1: number, y1: number): Region {
    const { width: W, height: H } = this.#o;
    const old = this.#reg;
    // キャンバスの外は計算しないため、キャンバスの範囲で切り取ってから判定する(切り取らないと、
    // ブラシ先がキャンバスの端からはみ出すたびに、同じ大きさの領域を作り直してしまう)
    const cx0 = Math.max(0, x0);
    const cy0 = Math.max(0, y0);
    const cx1 = Math.min(W, x1);
    const cy1 = Math.min(H, y1);
    if (
      old &&
      cx0 >= old.x &&
      cy0 >= old.y &&
      cx1 <= old.x + old.width &&
      cy1 <= old.y + old.height
    ) {
      return old;
    }
    let nx0 = Math.max(0, Math.floor(x0 - MARGIN));
    let ny0 = Math.max(0, Math.floor(y0 - MARGIN));
    let nx1 = Math.min(W, Math.ceil(x1 + MARGIN));
    let ny1 = Math.min(H, Math.ceil(y1 + MARGIN));
    if (old) {
      nx0 = Math.min(nx0, old.x);
      ny0 = Math.min(ny0, old.y);
      nx1 = Math.max(nx1, old.x + old.width);
      ny1 = Math.max(ny1, old.y + old.height);
    }
    const w = nx1 - nx0;
    const h = ny1 - ny0;
    const reg = new Region(nx0, ny0, w, h, this.#o.read(nx0, ny0, w, h), this.#paper);
    if (old) {
      reg.copyFrom(old);
      // タイルの境界がずれるため、含まれうるタイルをすべて登録し直す
      const remap = (set: Set<number>) => {
        const out = new Set<number>();
        for (const t of set) {
          const tx = (t % old.tw) * TS + old.x - reg.x;
          const ty = Math.floor(t / old.tw) * TS + old.y - reg.y;
          for (let gy = Math.floor(ty / TS); gy <= Math.floor((ty + TS - 1) / TS); gy++) {
            for (let gx = Math.floor(tx / TS); gx <= Math.floor((tx + TS - 1) / TS); gx++) {
              if (gx < reg.tw && gy < reg.th) out.add(gy * reg.tw + gx);
            }
          }
        }
        return out;
      };
      this.#wet = remap(this.#wet);
      this.#changed = remap(this.#changed);
    }
    this.#reg = reg;
    return reg;
  }

  // ---- 筆の 1 押し ----

  #dab(p: BrushPoint): void {
    const s = this.#o.settings;
    // 太さ 0 は描かない(watercolorTip が半径に下限を設けるのは、0 より大きい細い筆を消さないため)
    const size = brushSize(this.#o.lineWidth, p.p, s.sizePressure, GAMMA);
    if (!(size > 0)) return;
    // 半径の下限(1)で広げた筆は、広げた分だけ薄く塗る(太さの式より太く描かないため)
    const thin = Math.min(1, size / 2);
    const { rx, ry } = this.#tip(p);
    const R = Math.max(rx, ry) + 1;
    // キャンバスにまったく触れない筆は描かない(計算する領域は、キャンバスの中にだけ作る。
    // 太さ 0 の点を飛ばすため、最初に描く点がキャンバスの外のことがある)
    const { width: W, height: H0 } = this.#o;
    if (p.x + R <= 0 || p.y + R <= 0 || p.x - R >= W || p.y - R >= H0) return;
    const reg = this.#ensure(p.x - R, p.y - R, p.x + R, p.y + R);
    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    // 1 回なぞったときの量が、点の間隔によらず一定になるようにする
    const spacing = Math.max(0.75, ry * 0.12);
    const k = 1 - Math.pow(1 - PASS_FILL, spacing / Math.max(1, ry * 2));
    const water = s.water * (0.4 + 0.6 * p.p);
    const opacity =
      brushOpacity(s.opacity, s.opacityPressure, p.p) * (this.#o.color[3] / 255) * thin;
    const lift = Math.min(0.9, s.mixing * LIFT * k);
    const gran = s.granulation;
    const x0 = Math.max(reg.x, Math.floor(p.x - R));
    const y0 = Math.max(reg.y, Math.floor(p.y - R));
    const x1 = Math.min(reg.x + reg.width - 1, Math.ceil(p.x + R));
    const y1 = Math.min(reg.y + reg.height - 1, Math.ceil(p.y + R));
    const L = this.#load;
    const H = reg.h;
    // 筆が触れた所から溶かし出した色(K/S × 量)
    let sa = 0;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let fw = 0;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - p.y;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - p.x;
        const u = (dx * cos + dy * sin) / rx;
        const v = (-dx * sin + dy * cos) / ry;
        const dd = u * u + v * v;
        if (dd >= 1) continue;
        const i = (y - reg.y) * reg.width + (x - reg.x);
        const h = H[i]!;
        // 縁のはっきりした筆の形。色むらは、紙の凹みほど多く置く
        const f = (1 - smoothstep(0.9, 1, Math.sqrt(dd))) * (1 + 0.6 * gran * (0.5 - h));
        if (f <= 0) continue;
        reg.touched[i] = 1;
        fw += f;
        // 紙に定着した色素を水に溶かし出す(見た目は変わらない)。浮いた色素は水と一緒に流れ、混ざる
        const dA = reg.da[i]!;
        if (lift > 0 && dA > 0) {
          const l = Math.min(0.9, lift * f);
          sa += dA * f;
          sr += reg.dr[i]! * f;
          sg += reg.dg[i]! * f;
          sb += reg.db[i]! * f;
          reg.pa[i]! += dA * l;
          reg.pr[i]! += reg.dr[i]! * l;
          reg.pg[i]! += reg.dg[i]! * l;
          reg.pb[i]! += reg.db[i]! * l;
          reg.da[i] = dA * (1 - l);
          reg.dr[i]! *= 1 - l;
          reg.dg[i]! *= 1 - l;
          reg.db[i]! *= 1 - l;
        }
        // 絵の具を置く。筆が置いた濃さが目標の濃さになるまでだけ置くので、1 本のストロークの中では均一に塗れる。
        // 先に染み出してきた、このストロークの色素も数に入れる(筆の先に色素が重なって、縞にならないようにする)
        const target = opacity * f;
        const cur = Math.max(reg.placed[i]!, reg.pa[i]! + reg.da[i]! - reg.base[i]!);
        if (cur < target) {
          const a = target - cur;
          reg.placed[i] = target;
          reg.pa[i]! += a;
          reg.pr[i]! += L[0] * a;
          reg.pg[i]! += L[1] * a;
          reg.pb[i]! += L[2] * a;
        }
        // 水は一様に置く。筆の中で水の量に差があると、筆を動かすたびに色素が押し流されて縞になるため
        const wt = water * WATER_LOAD;
        if (reg.w[i]! < wt) reg.w[i] = wt;
      }
    }
    // 筆の中の絵の具が、拾った色に寄っていく
    if (sa > 0 && fw > 0) {
      const m = Math.min(1, s.mixing * PICKUP * (sa / fw) * k);
      L[0] += (sr / sa - L[0]) * m;
      L[1] += (sg / sa - L[1]) * m;
      L[2] += (sb / sa - L[2]) * m;
    }
    for (let ty = Math.floor((y0 - reg.y) / TS); ty <= Math.floor((y1 - reg.y) / TS); ty++) {
      for (let tx = Math.floor((x0 - reg.x) / TS); tx <= Math.floor((x1 - reg.x) / TS); tx++) {
        const t = ty * reg.tw + tx;
        this.#wet.add(t);
        this.#changed.add(t);
      }
    }
    this.bounds.include(p.x, p.y, R);
  }

  // ---- にじみの計算 ----

  #step(): void {
    const reg = this.#reg;
    if (!reg || this.#wet.size === 0) return;
    const s = this.#o.settings;
    const K = FLOW;
    const thr = SOAK_THRESHOLD;
    // 縁に色素が溜まる仕組みは、ポインターを離した後(乾燥中)だけ働かせる。
    // 描いている間に働かせると、その時々の筆の縁ごとに色素が溜まり、縞になるため
    const drying = this.#endT !== null;
    const edgeBoost = drying ? EDGE_EVAPORATION * s.edge : 0;
    const gran = s.granulation;
    const adv = drying ? 1 + s.edge : 1;
    const { width: rw, height: rh, w, pa, pr, pg, pb, w2, pa2, pr2, pg2, pb2 } = reg;
    const { da, dr, dg, db, touched, h: H } = reg;

    // 水のあるタイルと、その隣を計算する
    const tiles = new Set<number>();
    for (const t of this.#wet) {
      const tx = t % reg.tw;
      const ty = Math.floor(t / reg.tw);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx >= 0 && ny >= 0 && nx < reg.tw && ny < reg.th) tiles.add(ny * reg.tw + nx);
        }
      }
    }
    // 決まった順序で計算する(結果が、タイルを登録した順序によらないようにする)
    const order = [...tiles].sort((a, b) => a - b);

    // 乾いた紙に染み込むのに必要な水の量の最小値。隣がすべてこれ未満なら、乾いたセルには何も流れ込まない
    const thrMin = thr * 0.4;

    for (let it = 0; it < FLOW_ITERATIONS; it++) {
      if (it > 0) {
        // 前回の流れの結果を、次の流れの元にする
        for (const t of order) {
          const tx0 = (t % reg.tw) * TS;
          const ty0 = Math.floor(t / reg.tw) * TS;
          const tx1 = Math.min(rw, tx0 + TS);
          const ty1 = Math.min(rh, ty0 + TS);
          for (let y = ty0; y < ty1; y++) {
            const r0 = y * rw + tx0;
            const r1 = y * rw + tx1;
            w.set(w2.subarray(r0, r1), r0);
            pa.set(pa2.subarray(r0, r1), r0);
            pr.set(pr2.subarray(r0, r1), r0);
            pg.set(pg2.subarray(r0, r1), r0);
            pb.set(pb2.subarray(r0, r1), r0);
          }
        }
      }
      for (const t of order) {
        const tx0 = (t % reg.tw) * TS;
        const ty0 = Math.floor(t / reg.tw) * TS;
        const tx1 = Math.min(rw, tx0 + TS);
        const ty1 = Math.min(rh, ty0 + TS);
        for (let y = ty0; y < ty1; y++) {
          for (let x = tx0; x < tx1; x++) {
            const i = y * rw + x;
            const wi = w[i]!;
            const wl = x > 0 ? w[i - 1]! : -1;
            const wr = x < rw - 1 ? w[i + 1]! : -1;
            const wu = y > 0 ? w[i - rw]! : -1;
            const wd = y < rh - 1 ? w[i + rw]! : -1;
            // 隣との水の量の差がなければ、水も色素も流れない(乾いた所と、水が一様な内側)
            const dmax = Math.max(
              Math.abs(wl - wi),
              Math.abs(wr - wi),
              Math.abs(wu - wi),
              Math.abs(wd - wi),
            );
            const settled =
              wi < EPS
                ? Math.max(wl, wr, wu, wd) < thrMin
                : dmax < FLOW_EPS && wl >= 0 && wr >= 0 && wu >= 0 && wd >= 0;
            if (settled) {
              w2[i] = wi;
              pa2[i] = pa[i]!;
              pr2[i] = pr[i]!;
              pg2[i] = pg[i]!;
              pb2[i] = pb[i]!;
              continue;
            }
            const hi = H[i]!;
            const soakIn = wi < EPS ? thr * (0.4 + 1.2 * hi) : 0;
            const pai = pa[i]!;
            const pri = pr[i]!;
            const pgi = pg[i]!;
            const pbi = pb[i]!;
            let nw = wi;
            let na = pai;
            let nr = pri;
            let ng = pgi;
            let nb = pbi;
            let outR = 0;
            // 4 方向の隣 j について、j から i へ(または i から j へ)流れる量を求める。
            // 乾いた紙には、水が十分にあるときだけ染み込む(縁がくっきりし、紙の凹凸に沿って膨らむ)
            for (let d = 0; d < 4; d++) {
              const wj = d === 0 ? wl : d === 1 ? wr : d === 2 ? wu : wd;
              if (wj < 0 || wj === wi) continue;
              const j = d === 0 ? i - 1 : d === 1 ? i + 1 : d === 2 ? i - rw : i + rw;
              if (wj > wi) {
                if (wj < soakIn) continue;
                const fin = K * (wj - wi) * (1 - 0.5 * hi);
                const r = Math.min(MAX_TRANSFER, (fin / wj) * adv);
                nw += fin;
                na += pa[j]! * r;
                nr += pr[j]! * r;
                ng += pg[j]! * r;
                nb += pb[j]! * r;
              } else {
                const hj = H[j]!;
                if (wj < EPS && wi < thr * (0.4 + 1.2 * hj)) continue;
                const fo = K * (wi - wj) * (1 - 0.5 * hj);
                nw -= fo;
                outR += Math.min(MAX_TRANSFER, (fo / wi) * adv);
              }
            }
            w2[i] = nw;
            pa2[i] = na - pai * outR;
            pr2[i] = nr - pri * outR;
            pg2[i] = ng - pgi * outR;
            pb2[i] = nb - pbi * outR;
          }
        }
      }
    }

    const nextWet = new Set<number>();
    for (const t of order) {
      const tx0 = (t % reg.tw) * TS;
      const ty0 = Math.floor(t / reg.tw) * TS;
      const tx1 = Math.min(rw, tx0 + TS);
      const ty1 = Math.min(rh, ty0 + TS);
      let any = false;
      for (let y = ty0; y < ty1; y++) {
        for (let x = tx0; x < tx1; x++) {
          const i = y * rw + x;
          let wv = w2[i]!;
          if (wv > EPS) {
            touched[i] = 1;
            // 縁(乾いた隣があるセル)ほど速く乾く。内側の水が縁へ流れ、色素が縁に溜まる
            let dry = 0;
            if (x > 0 && w2[i - 1]! < EPS) dry++;
            if (x < rw - 1 && w2[i + 1]! < EPS) dry++;
            if (y > 0 && w2[i - rw]! < EPS) dry++;
            if (y < rh - 1 && w2[i + rw]! < EPS) dry++;
            wv = Math.max(0, wv - EVAPORATION * (1 + (edgeBoost * dry) / 4));
          }
          w[i] = wv;
          let a = pa2[i]!;
          let r = pr2[i]!;
          let g = pg2[i]!;
          let b = pb2[i]!;
          if (a > EPS) {
            // 水が少ないほど、紙の凹みほど、多く定着する。水が多いうちは、ほとんど定着しない
            const wet = Math.min(1, wv / 0.5);
            let delta = DEPOSITION * (1 + 2 * gran * (1 - H[i]!)) * (1 - 0.85 * wet);
            if (wv < 0.01) delta = 1;
            delta = Math.min(1, delta);
            da[i]! += a * delta;
            dr[i]! += r * delta;
            dg[i]! += g * delta;
            db[i]! += b * delta;
            a *= 1 - delta;
            r *= 1 - delta;
            g *= 1 - delta;
            b *= 1 - delta;
          } else {
            a = r = g = b = 0;
          }
          pa[i] = a;
          pr[i] = r;
          pg[i] = g;
          pb[i] = b;
          if (wv > EPS || a > EPS) any = true;
        }
      }
      if (any) nextWet.add(t);
      this.#changed.add(t);
    }
    this.#wet = nextWet;
    this.#includeWet();
  }

  /** 水が広がった範囲を、変化した範囲に含める */
  #includeWet(): void {
    const reg = this.#reg!;
    for (const t of this.#wet) {
      const x = reg.x + (t % reg.tw) * TS;
      const y = reg.y + Math.floor(t / reg.tw) * TS;
      this.bounds.include(x + TS / 2, y + TS / 2, TS / 2);
    }
  }

  #finalize(): void {
    this.#finished = true;
    const reg = this.#reg;
    if (!reg) return;
    // 残った水を乾かし、浮いた色素をすべて定着させる
    const { w, pa, pr, pg, pb, da, dr, dg, db } = reg;
    for (let i = 0; i < reg.n; i++) {
      w[i] = 0;
      if (pa[i]! <= 0) continue;
      da[i]! += pa[i]!;
      dr[i]! += pr[i]!;
      dg[i]! += pg[i]!;
      db[i]! += pb[i]!;
      pa[i] = pr[i] = pg[i] = pb[i] = 0;
    }
    this.#wet.clear();
    // 最後は、変化した範囲全体を書き出す
    for (let t = 0; t < reg.tw * reg.th; t++) this.#changed.add(t);
  }
}

function clipRect(b: Bounds, reg: Region): PixelRect | null {
  const x0 = Math.max(reg.x, Math.floor(b.minX));
  const y0 = Math.max(reg.y, Math.floor(b.minY));
  const x1 = Math.min(reg.x + reg.width, Math.ceil(b.maxX));
  const y1 = Math.min(reg.y + reg.height, Math.ceil(b.maxY));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
