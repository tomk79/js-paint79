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
export type ShortcutAction = 'undo' | 'redo' | 'pen' | 'eraser' | 'escape';
/** キー入力をショートカットの操作に対応付ける(docs/specs/editor.md の「ショートカット」) */
export declare function decideShortcut(input: KeyInput, isMac: boolean): ShortcutAction | null;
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
