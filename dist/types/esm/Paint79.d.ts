import { type BrushSettingsMap, type BrushTool } from './brush/settings.js';
import { type ResizeOptions } from './model/resize.js';
import { type Locale } from './model/locale.js';
import { type Point } from './model/selection.js';
import type { AddLayerOptions, CopyOptions, ExportPNGOptions, ImageSource, LayerInfo, LayerPropsInput, LoadImageOptions, LoadImageSource, OpenOptions, OpenResult, Paint79EventMap, Paint79EventName, Paint79Options, PasteOptions, SelectionBounds, SelectOptions, Tool } from './types.js';
export default class Paint79 {
    #private;
    /** Paint79 のレイヤー情報を含む PNG かどうか(docs/specs/api.md の「静的メソッド」) */
    static hasData(source: ImageSource): Promise<boolean>;
    constructor(container: HTMLElement, options?: Paint79Options);
    setTool(tool: Tool): void;
    getTool(): Tool;
    setColor(color: string): void;
    getColor(): string;
    setLineWidth(width: number): void;
    getLineWidth(): number;
    setReadOnly(flag: boolean): void;
    isReadOnly(): boolean;
    setBrushSettings<T extends BrushTool>(tool: T, settings: Partial<BrushSettingsMap[T]>): void;
    getBrushSettings<T extends BrushTool>(tool: T): BrushSettingsMap[T];
    setLocale(locale: string): void;
    getLocale(): Locale;
    getLayers(): LayerInfo[];
    getLayer(layerId: string): LayerInfo | null;
    addLayer(options?: AddLayerOptions): string;
    removeLayer(layerId: string): boolean;
    duplicateLayer(layerId: string): string;
    moveLayer(layerId: string, index: number): void;
    mergeDown(layerId: string): boolean;
    setLayerProperties(layerId: string, props: LayerPropsInput): void;
    getActiveLayerId(): string;
    setActiveLayer(layerId: string): void;
    clearLayer(layerId?: string): void;
    undo(): boolean;
    redo(): boolean;
    canUndo(): boolean;
    canRedo(): boolean;
    clearHistory(): void;
    clear(): void;
    resize(width: number, height: number, options?: ResizeOptions): void;
    /** 現在のキャンバスサイズ(ピクセル数) */
    getSize(): {
        width: number;
        height: number;
    };
    setBackground(color: string | null): void;
    getBackground(): string | null;
    getCanvas(): HTMLCanvasElement;
    /**
     * 描画中のストロークを、pointercancel と同じく取り消す。アプリケーションが 2 本指のピンチ等の
     * ジェスチャーを扱う際に、1 本目の指で描き始めたストロークを取り消すために使う
     */
    cancelStroke(): boolean;
    selectAll(): void;
    deselect(): void;
    invertSelection(): void;
    selectRect(x: number, y: number, width: number, height: number, options?: SelectOptions): void;
    selectLasso(points: Point[], options?: SelectOptions): void;
    hasSelection(): boolean;
    getSelectionBounds(): SelectionBounds | null;
    moveSelectedPixels(dx: number, dy: number): void;
    copy(options?: CopyOptions): Promise<Blob>;
    cut(): Promise<Blob>;
    eraseSelection(): boolean;
    paste(source: LoadImageSource, options?: PasteOptions): Promise<string>;
    exportPNG(options?: ExportPNGOptions): Promise<Blob>;
    exportPSD(): Promise<Blob>;
    open(source: ImageSource, options?: OpenOptions): Promise<OpenResult>;
    toDataURL(type?: string, quality?: number): string;
    toBlob(type?: string, quality?: number): Promise<Blob>;
    loadImage(source: LoadImageSource, options?: LoadImageOptions): Promise<string>;
    on<K extends Paint79EventName>(eventName: K, listener: (event: Paint79EventMap[K]) => void): void;
    off<K extends Paint79EventName>(eventName: K, listener: (event: Paint79EventMap[K]) => void): void;
    destroy(): void;
}
