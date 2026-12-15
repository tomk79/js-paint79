/** シード付きの乱数。紙の模様を、インスタンスや環境によらず同じにするため Math.random を使わない */
export declare function mulberry32(seed: number): () => number;
/** キャンバス上で紙の模様が繰り返す周期(ピクセル) */
export declare const PAPER_PERIOD: number;
export type PaperKind = 'fine' | 'coarse';
/**
 * 紙の高さ(0: 凹み 〜 1: 山)の表。PAPER_PERIOD 四方で、キャンバスの (x, y) の高さは
 * map[(y mod PAPER_PERIOD) × PAPER_PERIOD + (x mod PAPER_PERIOD)]。初めて使うときに作る
 */
export declare function paperMap(kind: PaperKind): Float32Array;
/** キャンバスのピクセル (x, y) の紙の高さ */
export declare function paperHeight(kind: PaperKind, x: number, y: number): number;
