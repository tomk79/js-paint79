import type { BlendMode } from './format/paint79-chunk.js';
import type { PointerType, Tool } from './model/options.js';
import type { LayerInfo } from './model/LayerStack.js';
import type { SelectionMode } from './model/selection.js';
import type { BrushSettingsMap, BrushTool } from './brush/settings.js';
export type { BlendMode } from './format/paint79-chunk.js';
export type { Paint79Options, PointerType, Tool } from './model/options.js';
export type { LayerInfo } from './model/LayerStack.js';
export type { BrushSettingsMap, BrushTool, GPenSettings, PencilSettings, WatercolorSettings, } from './brush/settings.js';
export type { Point, SelectionMode } from './model/selection.js';
export type { ResizeAnchor, ResizeInterpolation, ResizeMode, ResizeOptions, } from './model/resize.js';
export interface AddLayerOptions {
    name?: string;
    visible?: boolean;
    opacity?: number;
    locked?: boolean;
    blendMode?: BlendMode;
    index?: number;
}
export type LayerPropsInput = Partial<Omit<LayerInfo, 'id'>>;
export type ImageSource = Blob | ArrayBuffer | Uint8Array | string;
export type LoadImageSource = ImageSource | HTMLImageElement | ImageBitmap;
export interface ExportPNGOptions {
    embedData?: boolean;
}
export interface OpenOptions {
    ignoreMismatch?: boolean;
}
export interface OpenResult {
    restored: boolean;
    reason?: 'no-data' | 'image-modified' | 'unsupported-version' | 'corrupted';
}
export interface LoadImageOptions {
    layerId?: string;
}
/** 選択範囲の境界の矩形(docs/specs/api.md の getSelectionBounds()) */
export interface SelectionBounds {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface SelectOptions {
    mode?: SelectionMode;
}
export interface CopyOptions {
    merged?: boolean;
}
export interface PasteOptions {
    x?: number;
    y?: number;
}
export interface Paint79EventMap {
    strokestart: {
        pointerType: PointerType;
        layerId: string;
        x: number;
        y: number;
        pressure: number;
    };
    strokeend: {
        pointerType: PointerType;
        layerId: string;
    };
    change: Record<string, never>;
    historychange: {
        canUndo: boolean;
        canRedo: boolean;
    };
    toolchange: {
        tool: Tool;
        color: string;
        lineWidth: number;
    };
    brushchange: {
        [K in BrushTool]: {
            tool: K;
            settings: BrushSettingsMap[K];
        };
    }[BrushTool];
    layerchange: {
        layers: LayerInfo[];
        activeLayerId: string;
    };
    readonlychange: {
        readOnly: boolean;
    };
    selectionchange: {
        hasSelection: boolean;
        bounds: SelectionBounds | null;
    };
}
export type Paint79EventName = keyof Paint79EventMap;
