// Gペンの判断ロジック(DOM 非依存)
// 仕様: docs/specs/brushes.md の「Gペン」

/** 入り・抜きの係数。端からの距離 d が長さ len 未満なら sin(π/2 × d / len) */
export function taperFactor(d: number, len: number): number {
  if (len <= 0 || d >= len) return 1;
  return Math.sin((Math.PI / 2) * (Math.max(0, d) / len));
}

export interface GPenNode {
  /** 入り・抜きを適用する前の太さ */
  w: number;
  /** 書き始めからの距離 */
  d: number;
}

/** 各点の半径。抜きは、ポインターを離した後(ended)だけ適用する */
export function gpenRadii(
  nodes: readonly GPenNode[],
  taperStart: number,
  taperEnd: number,
  ended: boolean,
): number[] {
  // 動かさずに離した場合は、その位置の太さの円にする
  if (nodes.length === 1) return [nodes[0]!.w / 2];
  const total = nodes.length > 0 ? nodes[nodes.length - 1]!.d : 0;
  return nodes.map((n) => {
    let r = (n.w / 2) * taperFactor(n.d, taperStart);
    if (ended) r *= taperFactor(total - n.d, taperEnd);
    return r;
  });
}

/**
 * 2 つの円 (x1, y1, r1)、(x2, y2, r2) の共通外接線でできる四角形の頂点。
 * 円を描く向き(角度が増える向き)と同じ向きに並べる。円と一緒に 1 つのパスとして nonzero で塗ると、
 * 重なった部分が打ち消し合わずに合わさるようにするため。一方の円が他方に含まれる場合は null
 */
export function tangentQuad(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number,
): [number, number][] | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d <= Math.abs(r1 - r2)) return null;
  const phi = Math.atan2(dy, dx);
  const beta = Math.acos((r1 - r2) / d);
  const pts: [number, number][] = [
    [x1 + r1 * Math.cos(phi + beta), y1 + r1 * Math.sin(phi + beta)],
    [x2 + r2 * Math.cos(phi + beta), y2 + r2 * Math.sin(phi + beta)],
    [x2 + r2 * Math.cos(phi - beta), y2 + r2 * Math.sin(phi - beta)],
    [x1 + r1 * Math.cos(phi - beta), y1 + r1 * Math.sin(phi - beta)],
  ];
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[(i + 1) % 4]!;
    area += ax * by - bx * ay;
  }
  return area >= 0 ? pts : pts.reverse();
}
