/** 入り・抜きの係数。端からの距離 d が長さ len 未満なら sin(π/2 × d / len) */
export declare function taperFactor(d: number, len: number): number;
export interface GPenNode {
    /** 入り・抜きを適用する前の太さ */
    w: number;
    /** 書き始めからの距離 */
    d: number;
}
/** 各点の半径。抜きは、ポインターを離した後(ended)だけ適用する */
export declare function gpenRadii(nodes: readonly GPenNode[], taperStart: number, taperEnd: number, ended: boolean): number[];
/**
 * 2 つの円 (x1, y1, r1)、(x2, y2, r2) の共通外接線でできる四角形の頂点。
 * 円を描く向き(角度が増える向き)と同じ向きに並べる。円と一緒に 1 つのパスとして nonzero で塗ると、
 * 重なった部分が打ち消し合わずに合わさるようにするため。一方の円が他方に含まれる場合は null
 */
export declare function tangentQuad(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): [number, number][] | null;
