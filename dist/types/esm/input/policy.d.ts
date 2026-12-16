import type { SelectionMode } from '../model/selection.js';
export interface StrokeWidthInput {
    lineWidth: number;
    pressureEnabled: boolean;
    pointerType: string;
    pressure: number;
}
/** ストロークの点における線の太さ */
export declare function strokeWidth(input: StrokeWidthInput): number;
export interface PointerDownContext {
    pointerType: string;
    readOnly: boolean;
    pointerTypes: readonly string[];
    palmRejection: boolean;
    /** このインスタンスでペン入力を検出したことがあるか(今回の入力を含む) */
    penDetected: boolean;
    /** アクティブレイヤーに描画できるか(ロックされておらず、表示されている) */
    layerDrawable: boolean;
    pointerId: number;
    /** 描画中のストロークのポインターの種類。描画中でなければ null */
    activeStrokePointerType: string | null;
    /** 描画中のストロークのポインター ID。描画中でなければ null */
    activeStrokePointerId: number | null;
    /**
     * ドキュメントの内容を変更しない操作(スポイト、選択ツール)か。読み取り専用モードや、
     * 描画できないアクティブレイヤーでも使える(docs/specs/api.md の「スポイト」、docs/specs/selection.md の「選択ツール」)
     */
    nonEditing: boolean;
}
/**
 * pointerdown を受けたときの動作を決める。
 * - 'start': ストロークを開始する
 * - 'ignore': 無視する
 * - 'replace': 描画中のストロークを取り消し、このポインターでストロークを開始する
 */
export declare function decidePointerDown(c: PointerDownContext): 'start' | 'ignore' | 'replace' | 'restart';
export interface ClientRectLike {
    left: number;
    top: number;
    width: number;
    height: number;
}
/**
 * クライアント座標を、キャンバスのピクセル座標に変換する。
 * rect は canvas の表示上の矩形(pixelRatio や表示倍率による拡大・縮小を含む)。
 */
export declare function toCanvasPoint(clientX: number, clientY: number, rect: ClientRectLike, canvasWidth: number, canvasHeight: number): {
    x: number;
    y: number;
};
export interface StrokePoint {
    x: number;
    y: number;
    width: number;
}
export interface PixelRect {
    x: number;
    y: number;
    width: number;
    height: number;
}
/**
 * ストロークが描画されうる範囲を、ピクセル単位で返す。
 * 始点は自身の太さの点として、各線分は両端の平均の太さで描かれる(render/stroke.ts)ので、それに合わせて計算する。
 * アンチエイリアスの分として 1 ピクセルの余白を含め、キャンバスの範囲に切り詰める。
 */
export declare function strokeBounds(points: readonly StrokePoint[], canvas: {
    width: number;
    height: number;
}): PixelRect | null;
export interface PointerMoveContext {
    /** 描画中のストロークのポインターか */
    isStrokePointer: boolean;
    pointerType: string;
    buttons: number;
}
/**
 * pointermove を受けたときの動作を決める。
 * マウスのボタンがすべて離されている場合は、pointerup を取りこぼしたものとしてストロークを確定する。
 */
export declare function decidePointerMove(c: PointerMoveContext): 'extend' | 'finish' | 'ignore';
export interface TouchDefaultContext {
    /** タッチイベントで変化した接触の Touch.touchType('stylus' / 'direct'。通知しないブラウザでは undefined) */
    touchTypes: readonly (string | undefined)[];
    readOnly: boolean;
    pointerTypes: readonly string[];
    /** ツールがスポイト・選択ツールか(これらは読み取り専用モードでも使える) */
    nonEditing: boolean;
}
/**
 * canvas 上のタッチイベント(touchstart / touchmove)の既定の動作を抑止するか。
 * iPadOS のスクリブル(手書き入力)や拡大鏡がペンの入力を先に受け取らないよう、ペンで描画できる間
 * (読み取り専用モードでも、スポイトを使える間を含む)の
 * ペンの接触でだけ抑止する。抑止すると click 等が発生しなくなるため、指の接触では抑止しない
 */
export declare function shouldSuppressTouchDefault(c: TouchDefaultContext): boolean;
/**
 * 選択ツールの合成モードを、ポインターを押した時点の修飾キーから決める
 * (docs/specs/selection.md の「選択ツール」)
 */
export declare function selectionModeFromModifiers(shift: boolean, alt: boolean): SelectionMode;
/**
 * 移動の操作で動かす量(docs/specs/selection.md の「移動」)。画素がにじまないよう整数に四捨五入し、
 * Shift を押している間は、絶対値が大きい方向(同じ場合は横)だけに動かす
 */
export declare function constrainMove(dx: number, dy: number, shift: boolean): {
    dx: number;
    dy: number;
};
