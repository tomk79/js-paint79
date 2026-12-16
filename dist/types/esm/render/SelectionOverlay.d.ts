import { type Mask } from '../model/selection.js';
export declare class SelectionOverlay {
    #private;
    readonly el: SVGSVGElement;
    constructor(doc: Document);
    /** キャンバスサイズ(画像のピクセル)と、canvas 要素の表示上の大きさ(CSS ピクセル)を反映する */
    setSize(width: number, height: number, cssWidth: number, cssHeight: number): void;
    /** 選択範囲の枠を表示する。null なら消す */
    setMask(m: Mask | null): void;
    /** 選択ツールで作っている図形の線(SVG のパス。キャンバス座標)を表示する。null なら消す */
    setPreview(d: string | null): void;
    /** 表示の更新を止める(destroy() で呼ぶ) */
    dispose(): void;
}
