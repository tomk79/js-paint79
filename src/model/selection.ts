// 選択範囲のモデル(DOM 非依存)
// 仕様: docs/specs/selection.md の「選択範囲」
import type { PixelRect } from '../input/policy.js';

/** 合成モード(docs/specs/selection.md の「合成モード」) */
export const SELECTION_MODES = ['replace', 'add', 'subtract', 'intersect'] as const;
export type SelectionMode = (typeof SELECTION_MODES)[number];

export interface Point {
  x: number;
  y: number;
}

export interface CanvasSize {
  width: number;
  height: number;
}

/**
 * 選択範囲。キャンバス座標の矩形 (x, y, width, height) の中の各画素が選択されているか(1)、いないか(0)を、
 * 行優先で data に持つ。移動するとキャンバスの外にはみ出すことがある。
 * 一度作ったマスクは変更しない(履歴が同じオブジェクトを参照するため)
 */
export interface Mask {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

/** 選択されている画素の、キャンバス座標の範囲(半開区間)を、キャンバスの中に切り詰める */
function clipToCanvas(x0: number, y0: number, x1: number, y1: number, canvas: CanvasSize) {
  return {
    x0: Math.max(0, x0),
    y0: Math.max(0, y0),
    x1: Math.min(canvas.width, x1),
    y1: Math.min(canvas.height, y1),
  };
}

/**
 * 全体を 1 枚の格子(キャンバスと同じ大きさ)に描いたものから、選択されている画素を囲む最小のマスクを作る。
 * 選択されている画素がなければ null(選択範囲なし)
 */
function trimGrid(grid: Uint8Array, canvas: CanvasSize): Mask | null {
  return trim({ x: 0, y: 0, width: canvas.width, height: canvas.height, data: grid });
}

/** 選択されている画素を囲む最小のマスクにする。選択されている画素がなければ null */
export function trim(m: Mask): Mask | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < m.height; y++) {
    const row = y * m.width;
    for (let x = 0; x < m.width; x++) {
      if (m.data[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  if (minX === 0 && minY === 0 && width === m.width && height === m.height) return m;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const src = (y + minY) * m.width + minX;
    data.set(m.data.subarray(src, src + width), y * width);
  }
  return { x: m.x + minX, y: m.y + minY, width, height, data };
}

/** マスクの画素 (x, y)(キャンバス座標)が選択されているか */
export function isSelected(m: Mask, x: number, y: number): boolean {
  const mx = x - m.x;
  const my = y - m.y;
  if (mx < 0 || my < 0 || mx >= m.width || my >= m.height) return false;
  return m.data[my * m.width + mx] === 1;
}

/**
 * 2 点を対角とする矩形の選択範囲。中心が矩形の内側(辺の上を含む)にある画素を選択する。
 * キャンバスの外の部分は含めない。選択される画素がなければ null
 */
export function rectMask(a: Point, b: Point, canvas: CanvasSize): Mask | null {
  // 動かさずに離した場合(クリック)は、図形の内側がない(docs/specs/selection.md の「選択ツール」)。
  // 中心が辺の上の画素を選ぶ規則を当てはめると、画素の中心を押したときに 1 画素が選ばれてしまう
  if (a.x === b.x && a.y === b.y) return null;
  // 画素 x の中心 x + 0.5 が [min, max] に入る x の範囲
  const { x0, y0, x1, y1 } = clipToCanvas(
    Math.ceil(Math.min(a.x, b.x) - 0.5),
    Math.ceil(Math.min(a.y, b.y) - 0.5),
    Math.floor(Math.max(a.x, b.x) - 0.5) + 1,
    Math.floor(Math.max(a.y, b.y) - 0.5) + 1,
    canvas,
  );
  if (x1 <= x0 || y1 <= y0) return null;
  const width = x1 - x0;
  const height = y1 - y0;
  return { x: x0, y: y0, width, height, data: new Uint8Array(width * height).fill(1) };
}

/** 矩形の選択範囲。キャンバスの範囲に切り詰めない(ペーストした画像の矩形。docs/specs/selection.md の「ペースト」) */
export function boxMask(rect: { x: number; y: number; width: number; height: number }): Mask {
  return { ...rect, data: new Uint8Array(rect.width * rect.height).fill(1) };
}

/** キャンバス全体の選択範囲 */
export function fullMask(canvas: CanvasSize): Mask {
  return rectMask({ x: 0, y: 0 }, { x: canvas.width, y: canvas.height }, canvas)!;
}

/** 辺の上の判定で許す誤差(ピクセル)。画素の大きさに比べて十分に小さい */
const EDGE_EPSILON = 1e-9;

/**
 * 点の列を閉じた多角形(投げ縄)の選択範囲。内外は非ゼロ回転数規則で決め、
 * 中心が内側または辺の上にある画素を選択する。点が 3 つ未満の場合は内側を持たないため null
 */
export function polygonMask(points: readonly Point[], canvas: CanvasSize): Mask | null {
  if (points.length < 3) return null;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  const y0 = Math.max(0, Math.ceil(minY - 0.5));
  const y1 = Math.min(canvas.height, Math.floor(maxY - 0.5) + 1);
  if (y1 <= y0) return null;
  const grid = new Uint8Array(canvas.width * canvas.height);
  // 画素の中心 cx が [a, b](両端を含む)にある画素を選択する。交点の計算の丸め誤差で、辺の上の
  // 中心がわずかに外側と判定されないよう、EDGE_EPSILON だけ広げて比べる
  const fill = (row: number, a: number, b: number) => {
    const from = Math.max(0, Math.ceil(a - 0.5 - EDGE_EPSILON));
    const to = Math.min(canvas.width - 1, Math.floor(b - 0.5 + EDGE_EPSILON));
    if (to >= from) grid.fill(1, row * canvas.width + from, row * canvas.width + to + 1);
  };
  const n = points.length;
  for (let y = y0; y < y1; y++) {
    const cy = y + 0.5;
    const crossings: { x: number; dir: number }[] = [];
    for (let i = 0; i < n; i++) {
      const p = points[i]!;
      const q = points[(i + 1) % n]!;
      if (p.y === q.y) {
        // 水平な辺の上にある中心は、辺の上として選択する
        if (p.y === cy) fill(y, Math.min(p.x, q.x), Math.max(p.x, q.x));
        continue;
      }
      // 半開区間で数え、頂点を 2 回数えないようにする
      const up = p.y < q.y;
      const lo = up ? p.y : q.y;
      const hi = up ? q.y : p.y;
      if (cy < lo || cy >= hi) {
        // 終点がちょうど中心の行にある辺は、その頂点だけが中心の行に乗る
        if (cy === hi) {
          const v = up ? q : p;
          fill(y, v.x, v.x);
        }
        continue;
      }
      // 割合を先に求めると誤差が増えるため、掛けてから割る(整数の頂点なら、辺の上の中心で正確になる)
      const x = p.x + ((cy - p.y) * (q.x - p.x)) / (q.y - p.y);
      crossings.push({ x, dir: up ? 1 : -1 });
    }
    crossings.sort((a, b) => a.x - b.x);
    let winding = 0;
    for (let i = 0; i < crossings.length; i++) {
      const c = crossings[i]!;
      // 辺の上の中心は、内側とみなす
      fill(y, c.x, c.x);
      winding += c.dir;
      const next = crossings[i + 1];
      if (winding !== 0 && next) fill(y, c.x, next.x);
    }
  }
  return trimGrid(grid, canvas);
}

/** マスクの選択範囲を、キャンバスと同じ大きさの格子に描く(キャンバスの外の部分は含めない) */
function toGrid(m: Mask | null, canvas: CanvasSize): Uint8Array {
  const grid = new Uint8Array(canvas.width * canvas.height);
  if (!m) return grid;
  const { x0, y0, x1, y1 } = clipToCanvas(m.x, m.y, m.x + m.width, m.y + m.height, canvas);
  for (let y = y0; y < y1; y++) {
    const src = (y - m.y) * m.width;
    for (let x = x0; x < x1; x++) {
      if (m.data[src + x - m.x]) grid[y * canvas.width + x] = 1;
    }
  }
  return grid;
}

/**
 * それまでの選択範囲 current と、新しい図形 shape を、合成モードで組み合わせる。
 * 結果にキャンバスの外の部分は含めない。選択される画素がなければ null
 */
export function combineMasks(
  current: Mask | null,
  shape: Mask | null,
  mode: SelectionMode,
  canvas: CanvasSize,
): Mask | null {
  if (mode === 'replace') return shape ? trimGrid(toGrid(shape, canvas), canvas) : null;
  const a = toGrid(current, canvas);
  const b = toGrid(shape, canvas);
  for (let i = 0; i < a.length; i++) {
    if (mode === 'add') a[i] = a[i]! | b[i]!;
    else if (mode === 'subtract') a[i] = a[i]! & (b[i]! ^ 1);
    else a[i] = a[i]! & b[i]!;
  }
  return trimGrid(a, canvas);
}

/** キャンバスのうち、選択されていない画素を選択する。選択される画素がなければ null */
export function invertMask(m: Mask, canvas: CanvasSize): Mask | null {
  const grid = toGrid(m, canvas);
  for (let i = 0; i < grid.length; i++) grid[i] = grid[i]! ^ 1;
  return trimGrid(grid, canvas);
}

/** マスクを dx, dy(整数)だけ動かす */
export function translateMask(m: Mask, dx: number, dy: number): Mask {
  return { ...m, x: m.x + dx, y: m.y + dy };
}

/**
 * 選択範囲のうち、キャンバスの中にある部分を囲む最小の矩形。キャンバスの中に選択された画素がなければ null
 * (docs/specs/api.md の getSelectionBounds())
 */
export function maskBoundsWithin(m: Mask, canvas: CanvasSize): PixelRect | null {
  const { x0, y0, x1, y1 } = clipToCanvas(m.x, m.y, m.x + m.width, m.y + m.height, canvas);
  if (x1 <= x0 || y1 <= y0) return null;
  const inner: Mask = {
    x: x0,
    y: y0,
    width: x1 - x0,
    height: y1 - y0,
    data: new Uint8Array((x1 - x0) * (y1 - y0)),
  };
  for (let y = y0; y < y1; y++) {
    const src = (y - m.y) * m.width - m.x;
    inner.data.set(m.data.subarray(src + x0, src + x1), (y - y0) * inner.width);
  }
  const t = trim(inner);
  return t ? { x: t.x, y: t.y, width: t.width, height: t.height } : null;
}

/**
 * 選択されている画素を、行ごとの連続した区間の矩形として表すパス(SVG のパスの書式)。
 * 区間は重ならないため、塗りの規則によらず、ちょうど選択されている画素を覆う。canvas の切り抜きに使う
 */
export function maskRunsPath(m: Mask): string {
  const parts: string[] = [];
  for (let y = 0; y < m.height; y++) {
    const row = y * m.width;
    let x = 0;
    while (x < m.width) {
      if (!m.data[row + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < m.width && m.data[row + x]) x++;
      parts.push(`M${m.x + start} ${m.y + y}h${x - start}v1h${start - x}z`);
    }
  }
  return parts.join('');
}

// 辺の向き(y は下向き)。右回りの順に並べ、右に曲がる向きを (i + 1) % 4 で求められるようにする
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/**
 * 選択範囲の境界(選択されている画素と、されていない画素の間の辺)だけを表すパス(SVG のパスの書式)。
 * 輪郭ごとに 1 本の閉じたパスにし、同じ直線上で続く辺はまとめる。選択範囲の枠の表示に使う。
 * 辺を短く分けると、破線の模様が辺ごとにやり直しになり、斜めの辺の階段で線が見えなくなることがあるため、
 * 輪郭をたどってつなげる
 */
export function maskEdgesPath(m: Mask): string {
  const { width: w, height: h } = m;
  const at = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && m.data[y * w + x] === 1;
  // 頂点 (x, y) から出る、まだたどっていない辺の向き(DIRS の番号のビット)。
  // 選択されている画素が、進む向きの右側になるように向きを付ける(外側の輪郭は右回り、穴は左回り)
  const stride = w + 1;
  const out = new Uint8Array(stride * (h + 1));
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x < w; x++) {
      const above = at(x, y - 1);
      const below = at(x, y);
      if (below && !above) out[y * stride + x]! |= 1 << 0;
      else if (above && !below) out[y * stride + x + 1]! |= 1 << 2;
    }
  }
  for (let x = 0; x <= w; x++) {
    for (let y = 0; y < h; y++) {
      const left = at(x - 1, y);
      const right = at(x, y);
      if (left && !right) out[y * stride + x]! |= 1 << 1;
      else if (right && !left) out[(y + 1) * stride + x]! |= 1 << 3;
    }
  }
  const parts: string[] = [];
  // 横の辺から始める(最初の区間を H で書き、閉じる区間を Z で表す)
  for (let v = 0; v < out.length; v++) {
    let bits = out[v]! & ((1 << 0) | (1 << 2));
    while (bits) {
      const first = bits & (1 << 0) ? 0 : 2;
      const x0 = v % stride;
      const y0 = Math.floor(v / stride);
      let x = x0;
      let y = y0;
      let dir = first;
      const corners: [number, number][] = [];
      for (;;) {
        out[y * stride + x]! &= ~(1 << dir);
        x += DIRS[dir]![0];
        y += DIRS[dir]![1];
        if (x === x0 && y === y0) break;
        // 角だけで接する画素を別の輪郭にするため、右、まっすぐ、左の順に選ぶ
        const here = out[y * stride + x]!;
        const next = [1, 0, 3].map((t) => (dir + t) % 4).find((d) => here & (1 << d));
        if (next === undefined) break;
        if (next !== dir) corners.push([x, y]);
        dir = next;
      }
      let d = `M${m.x + x0} ${m.y + y0}`;
      let horizontal = true;
      for (const [cx, cy] of corners) {
        d += horizontal ? `H${m.x + cx}` : `V${m.y + cy}`;
        horizontal = !horizontal;
      }
      parts.push(`${d}Z`);
      bits = out[v]! & ((1 << 0) | (1 << 2));
    }
  }
  return parts.join('');
}
