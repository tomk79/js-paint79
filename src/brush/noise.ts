// 紙の模様(DOM 非依存)
// 仕様: docs/specs/brushes.md の「描画」(紙の模様)

/** シード付きの乱数。紙の模様を、インスタンスや環境によらず同じにするため Math.random を使わない */
export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 乱数から作る模様の 1 辺(ピクセル)。この大きさで繰り返して敷き詰める */
const TILE = 256;
/** 模様の拡大率。紙の目が細かすぎて、ピクセルの格子と区別できなくならないようにする */
const SCALE = 1.5;
/** キャンバス上で紙の模様が繰り返す周期(ピクセル) */
export const PAPER_PERIOD = TILE * SCALE;

export type PaperKind = 'fine' | 'coarse';

interface Octave {
  /** 格子の間隔(ピクセル) */
  period: number;
  amp: number;
}

/**
 * 紙の模様ごとの、重ね合わせる値ノイズ。細かい紙(鉛筆)は紙の目を、
 * 粗い紙(水彩)は、絵の具が溜まる大きめの凹凸を表す
 */
const OCTAVES: Record<PaperKind, { seed: number; octaves: Octave[] }> = {
  fine: {
    seed: 7901,
    octaves: [
      { period: 16, amp: 0.06 },
      { period: 8, amp: 0.12 },
      { period: 4, amp: 0.3 },
      { period: 2, amp: 0.4 },
    ],
  },
  coarse: {
    seed: 7902,
    octaves: [
      { period: 64, amp: 0.08 },
      { period: 32, amp: 0.12 },
      { period: 16, amp: 0.18 },
      { period: 8, amp: 0.22 },
      { period: 4, amp: 0.22 },
      { period: 2, amp: 0.18 },
    ],
  },
};

/** 周期 TILE で繰り返す値ノイズを重ね合わせる */
function makeTile(seed: number, octaves: readonly Octave[]): Float32Array {
  const raw = new Float32Array(TILE * TILE);
  const rnd = mulberry32(seed);
  for (const { period, amp } of octaves) {
    const cells = TILE / period;
    const lattice = new Float32Array(cells * cells);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rnd();
    for (let y = 0; y < TILE; y++) {
      const gy = y / period;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      const r0 = (y0 % cells) * cells;
      const r1 = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < TILE; x++) {
        const gx = x / period;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const c0 = x0 % cells;
        const c1 = (x0 + 1) % cells;
        const a = lattice[r0 + c0]! + (lattice[r0 + c1]! - lattice[r0 + c0]!) * sx;
        const b = lattice[r1 + c0]! + (lattice[r1 + c1]! - lattice[r1 + c0]!) * sx;
        raw[y * TILE + x]! += (a + (b - a) * sy) * amp;
      }
    }
  }
  return raw;
}

/**
 * 高さを順位に置き換え、0〜1 に均等に分布させる。
 * 筆圧で「紙の何割に色が乗るか」を直接決められるようにするため
 */
function equalize(values: Float32Array): Float32Array {
  const order = Array.from(values.keys()).sort((a, b) => values[a]! - values[b]! || a - b);
  const out = new Float32Array(values.length);
  order.forEach((idx, rank) => (out[idx] = rank / (order.length - 1)));
  return out;
}

/** 模様を SCALE 倍に拡大して双線形補間した、PAPER_PERIOD 四方の高さ */
function makeMap(tile: Float32Array): Float32Array {
  const out = new Float32Array(PAPER_PERIOD * PAPER_PERIOD);
  for (let y = 0; y < PAPER_PERIOD; y++) {
    const gy = y / SCALE;
    const y0 = Math.floor(gy);
    const fy = gy - y0;
    const r0 = (y0 % TILE) * TILE;
    const r1 = ((y0 + 1) % TILE) * TILE;
    for (let x = 0; x < PAPER_PERIOD; x++) {
      const gx = x / SCALE;
      const x0 = Math.floor(gx);
      const fx = gx - x0;
      const c0 = x0 % TILE;
      const c1 = (x0 + 1) % TILE;
      const a = tile[r0 + c0]! + (tile[r0 + c1]! - tile[r0 + c0]!) * fx;
      const b = tile[r1 + c0]! + (tile[r1 + c1]! - tile[r1 + c0]!) * fx;
      out[y * PAPER_PERIOD + x] = a + (b - a) * fy;
    }
  }
  return out;
}

const maps: Partial<Record<PaperKind, Float32Array>> = {};

/**
 * 紙の高さ(0: 凹み 〜 1: 山)の表。PAPER_PERIOD 四方で、キャンバスの (x, y) の高さは
 * map[(y mod PAPER_PERIOD) × PAPER_PERIOD + (x mod PAPER_PERIOD)]。初めて使うときに作る
 */
export function paperMap(kind: PaperKind): Float32Array {
  let map = maps[kind];
  if (!map) {
    const { seed, octaves } = OCTAVES[kind];
    map = equalize(makeMap(makeTile(seed, octaves)));
    maps[kind] = map;
  }
  return map;
}

/** キャンバスのピクセル (x, y) の紙の高さ */
export function paperHeight(kind: PaperKind, x: number, y: number): number {
  const px = ((x % PAPER_PERIOD) + PAPER_PERIOD) % PAPER_PERIOD;
  const py = ((y % PAPER_PERIOD) + PAPER_PERIOD) % PAPER_PERIOD;
  return paperMap(kind)[py * PAPER_PERIOD + px]!;
}
