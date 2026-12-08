import type { Locale } from '../model/locale.js';
export declare const MESSAGE_KEYS: readonly ["toolbar", "pen", "eraser", "color", "lineWidth", "undo", "redo", "layers", "more", "drawingArea", "addLayer", "duplicateLayer", "removeLayer", "mergeDown", "moveUp", "moveDown", "rename", "layerName", "showLayer", "lock", "opacity", "blendMode", "close", "ok", "cancel", "blend.normal", "blend.multiply", "blend.screen", "blend.overlay", "blend.darken", "blend.lighten", "zoom", "zoomLevel", "zoomIn", "zoomOut", "zoomFit"];
export type MessageKey = (typeof MESSAGE_KEYS)[number];
/** 文言を返す。params のキー({name} 等)を値に置き換える */
export declare function message(locale: Locale, key: MessageKey, params?: Record<string, string>): string;
