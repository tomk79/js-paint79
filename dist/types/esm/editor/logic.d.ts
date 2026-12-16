import type { MessageKey } from './messages.js';
/**
 * レイヤーパネルで選べる合成モード(docs/specs/api.md で定義された 6 種類)。
 * ファイル形式の内部の定数に依存せず、公開されている型で値を制約する
 */
export declare const BLEND_MODE_OPTIONS: readonly ["normal", "multiply", "screen", "overlay", "darken", "lighten"];
export type LayoutMode = 'standard' | 'compact';
/** 標準レイアウトにする最小の大きさ(CSS のコンテナクエリと同じ値にすること) */
export declare const STANDARD_MIN_WIDTH = 640;
export declare const STANDARD_MIN_HEIGHT = 480;
export declare function layoutMode(width: number, height: number): LayoutMode;
/** キャンバスを描画エリアに収める表示倍率。拡大はしない(docs/specs/editor.md の「描画エリア」) */
export declare function fitScale(areaW: number, areaH: number, w: number, h: number): number;
/** 表示倍率の段階(docs/specs/editor.md の「表示倍率」) */
export declare const ZOOM_STEPS: readonly [0.1, 0.25, number, 0.5, number, 1, 1.5, 2, 3, 4, 6, 8, 12, 16];
/** 表示倍率の範囲(ZOOM_STEPS の最初と最後) */
export declare const ZOOM_MIN = 0.1;
export declare const ZOOM_MAX = 16;
/** 表示倍率の隣の段階。direction は 1 で拡大、-1 で縮小。それ以上進めない場合は null */
export declare function zoomStep(scale: number, direction: 1 | -1): number | null;
export interface Size {
    width: number;
    height: number;
}
/** 描画エリアでのキャンバスの表示。x, y は描画エリアの左上から見た、キャンバスの左上の位置(CSS ピクセル) */
export interface View {
    scale: number;
    x: number;
    y: number;
}
/**
 * 1 方向について、キャンバスの表示上の大きさ(size × scale)が描画エリアより大きいか。
 * 画面に合わせた倍率(area / size)で表示した場合に、浮動小数点の誤差で area をわずかに超えることが
 * あるため、1/1000 CSS ピクセル未満の差ははみ出しとみなさない
 */
export declare function overflows(size: number, scale: number, area: number): boolean;
/** 表示位置を、docs/specs/editor.md の「表示位置」の制約に収める */
export declare function clampView(view: View, area: Size, canvas: Size): View;
/** 描画エリアの (cx, cy) にあるキャンバス上の点を動かさずに、表示倍率を scale にする */
export declare function zoomAround(view: View, scale: number, cx: number, cy: number): View;
/** 表示倍率を範囲に収める。fit は画面に合わせた表示の倍率(それより小さい場合は下限になる) */
export declare function clampZoom(scale: number, fit: number): number;
/** 画面に合わせた表示(docs/specs/editor.md の「画面に合わせる」) */
export declare function fitView(area: Size, canvas: Size): View;
/** 修飾キーを押しながらのホイールで、表示倍率に掛ける係数。回転量に応じて連続的に拡縮する */
export declare function wheelZoomFactor(deltaY: number, deltaMode: number, pageSize: number): number;
/** 修飾キーのないホイールで、表示位置(キャンバスの位置)を動かす量 */
export declare function wheelPan(deltaX: number, deltaY: number, deltaMode: number, shift: boolean, pageSize: number): {
    dx: number;
    dy: number;
};
/**
 * ピクセルを補間せずに表示するか。画像の 1 ピクセルが 2 × 2 デバイスピクセル以上に
 * 拡大される場合(docs/specs/editor.md の「ドット表示」)
 */
export declare function isPixelated(scale: number, devicePixelRatio: number, pixelRatio: number): boolean;
/** 表示倍率を、UI の言語の書式で百分率の整数にする */
export declare function formatZoom(scale: number, locale: string): string;
export interface KeyInput {
    key: string;
    code: string;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    isComposing: boolean;
    /** フォーカスがテキストの入力欄にあるか */
    inTextField: boolean;
}
export type ShortcutAction = 'undo' | 'redo' | 'pen' | 'eraser' | 'eyedropper' | 'drawingTool' | 'escape' | 'zoomIn' | 'zoomOut' | 'zoomFit' | 'zoom100' | 'marquee' | 'lasso' | 'move' | 'selectAll' | 'deselect' | 'invertSelection' | 'cut' | 'copy' | 'copyMerged' | 'paste' | 'pasteInPlace' | 'eraseSelection';
/** キー入力をショートカットの操作に対応付ける(docs/specs/editor.md の「ショートカット」) */
export declare function decideShortcut(input: KeyInput, isMac: boolean): ShortcutAction | null;
/**
 * 矢印キーで画素を動かす量(docs/specs/editor.md の「ショートカット」)。Shift を押すと 10 ピクセル。
 * 矢印キーでない場合、上表にない修飾キーが押されている場合は null
 */
export declare function nudgeOffset(input: KeyInput): {
    dx: number;
    dy: number;
} | null;
/** 選択ツール(コンパクトレイアウトの「選択ツール」で選ぶツール)。この順に並べる */
export declare const SELECTION_TOOLS: readonly ["marquee", "lasso", "move"];
export type SelectionToolName = (typeof SELECTION_TOOLS)[number];
export declare function isSelectionTool(tool: string): tool is SelectionToolName;
/** 選択範囲のメニューの項目(docs/specs/editor.md の「選択範囲のメニュー」)。この順に並べる */
export declare const SELECTION_MENU_ITEMS: readonly ["selectAll", "deselect", "invertSelection", "cut", "copy", "copyMerged", "paste", "pasteInPlace", "eraseSelection"];
export type SelectionMenuItem = (typeof SELECTION_MENU_ITEMS)[number];
export interface SelectionMenuInput {
    hasSelection: boolean;
    /** 選択範囲がすべてキャンバスの外にあるか(hasSelection() が true で、getSelectionBounds() が null) */
    outside: boolean;
    readOnly: boolean;
    /** アクティブレイヤーがロックされておらず、表示されているか */
    layerDrawable: boolean;
}
/** 選択範囲のメニューの各項目が有効か */
export declare function selectionMenuState(c: SelectionMenuInput): Record<SelectionMenuItem, boolean>;
/**
 * 貼り付ける画像を探す順(docs/specs/editor.md の「クリップボード」)。
 * - internalInPlace: エディタの中の画像を、保存した位置に貼る
 * - internal: エディタの中の画像を貼る
 * - system: システムのクリップボードの画像を探し、なければエディタの中の画像を貼る
 * internal は、エディタの中のクリップボード(synced はシステムに書き込めたか)。空なら null
 */
export declare function pastePlan(inPlace: boolean, internal: {
    synced: boolean;
} | null): 'internalInPlace' | 'internal' | 'system';
/**
 * 貼り付ける位置。画像の中心を、描画エリアの中央に表示しているキャンバス上の点に合わせ、整数に丸める。
 * view は CSS ピクセル、戻り値はキャンバスのピクセル
 */
export declare function pastePosition(view: View, area: Size, pixelRatio: number, image: Size): {
    x: number;
    y: number;
};
/** 押している間、ドラッグで表示位置を移動するキー(Space)か */
export declare function isHandKey(input: KeyInput): boolean;
/** レイヤーパネルの操作の有効・無効。edit は名前・表示・不透明度・合成モード・ロックの変更 */
export interface LayerActions {
    add: boolean;
    duplicate: boolean;
    remove: boolean;
    mergeDown: boolean;
    moveUp: boolean;
    moveDown: boolean;
    edit: boolean;
}
/** レイヤーは背面から前面の順(getLayers() と同じ)で渡す */
export declare function layerActions(layers: readonly {
    id: string;
}[], activeId: string, readOnly: boolean): LayerActions;
/** UI で選べる線の太さの範囲 */
export declare const LINE_WIDTH_MIN = 1;
export declare const LINE_WIDTH_MAX = 100;
/** 線の太さの表示値。範囲外・整数でない値は丸めて表示する(値そのものは変更しない) */
export declare function displayLineWidth(w: number): number;
export declare function opacityToPercent(opacity: number): number;
export declare function percentToOpacity(percent: number): number;
/**
 * canvas の fillStyle が返す正規化済みの色(#rrggbb または rgb()/rgba())を、透明度を除いた
 * #rrggbb にする。<input type="color"> が扱えるのは #rrggbb だけのため
 */
export declare function hexColor(normalized: string): string;
export declare const COLOR_SCHEMES: readonly ["auto", "light", "dark"];
export type ColorScheme = (typeof COLOR_SCHEMES)[number];
export declare function validateColorScheme(value: unknown, name?: string): ColorScheme;
/** ツールバー内で矢印キー等を押したときに、フォーカスを移す項目のインデックス */
export declare function nextToolbarIndex(current: number, count: number, key: string, rtl: boolean): number | null;
/**
 * 画像サイズのダイアログの幅・高さの入力。1 以上の整数でなければ null。
 * Number() は '1e3' や前後の空白以外の表記も受け付けるため、ASCII の数字だけを許す
 */
export declare function parseSizeInput(text: string): number | null;
/**
 * 縦横比を保つ場合の、もう一方の値。比率は入力中の値ではなく現在のキャンバスサイズから求める
 * (入力を繰り返しても、丸めの誤差が積み重ならないようにするため)
 */
export declare function aspectSize(changed: 'width' | 'height', value: number, current: {
    width: number;
    height: number;
}): number;
export interface OperationStartInput {
    tool: string;
    /** キャンバスを押したか(描画エリアの余白ではなく) */
    onCanvas: boolean;
    pointerType: string;
    button: number;
    pointerTypes: readonly string[];
    palmRejection: boolean;
    /** ペン入力を検出したことがあるか(今回の入力を含む) */
    penDetected: boolean;
    /** 記録中の操作(ストローク・スポイト・選択・移動)のポインターの種類。操作中でなければ null */
    activeType: string | null;
    readOnly: boolean;
    /** アクティブレイヤーがロックされておらず、表示されているか */
    layerDrawable: boolean;
}
/**
 * pointerdown でスポイト・選択・移動の操作が始まるか。これらは strokestart を発生させないため、
 * Paint79 と同じ開始の条件(docs/specs/api.md の「スポイト」、docs/specs/selection.md の「操作中の扱い」)を、
 * エディタが知っているオプションと状態から判断する。読み取り専用モードとアクティブレイヤーの状態は、
 * スポイトと選択の開始には影響せず、移動はストロークと同じく、それらの場合に始まらない
 */
export declare function startsOperation(c: OperationStartInput): boolean;
/** 描画ツール(Shift + B とコンパクトレイアウトの「描画ツール」で選ぶツール)。この順に切り替える */
export declare const DRAWING_TOOLS: readonly ["pen", "pencil", "gpen", "watercolor"];
export type DrawingTool = (typeof DRAWING_TOOLS)[number];
export declare function isDrawingTool(tool: string): tool is DrawingTool;
/** Shift + B で切り替える先。描画ツール以外からはペンにする */
export declare function nextDrawingTool(tool: string): DrawingTool;
export type BrushToolName = 'pencil' | 'gpen' | 'watercolor';
export declare function isBrushTool(tool: string): tool is BrushToolName;
/** スライダーの単位。percent は 0〜1 の値を 0〜100 の百分率で、pixels はピクセル数で表す */
export type SliderUnit = 'percent' | 'pixels';
export interface BrushField {
    key: string;
    label: MessageKey;
    min: number;
    max: number;
    unit: SliderUnit;
}
export declare function brushFields(tool: BrushToolName): readonly BrushField[];
/** 設定の値を表示するスライダーの値。範囲内で最も近い整数の刻みにする */
export declare function sliderValue(value: number, unit: SliderUnit): number;
/** スライダーで選んだ値 n を、setBrushSettings() に渡す値にする */
export declare function settingValue(n: number, unit: SliderUnit): number;
export declare function brushDefaults(tool: BrushToolName): Record<string, number>;
