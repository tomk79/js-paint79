type Attrs = Record<string, string | number | boolean | null | undefined>;
/** 要素を作る。属性の値が false / null / undefined の場合は属性を付けない */
export declare function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs, children?: (Node | string)[]): HTMLElementTagNameMap[K];
/** アイコン(装飾として扱い、支援技術には読み上げさせない)。d は 24 x 24 の座標系のパス */
export declare function icon(d: string): SVGSVGElement;
/** 要素を、指定した型の要素として取り出す。見つからない場合は例外(組み立ての誤り) */
export declare function find<T extends Element>(root: ParentNode, selector: string): T;
export declare const ICONS: {
    readonly pen: "M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3";
    readonly pencil: "M3 21l2-6L16 4l4 4L9 19l-6 2zM5 15l4 4M14 6l4 4M12 8l4 4";
    readonly gpen: "M12 21l-5-8 2-9h6l2 9-5 8zM12 21v-9M10.5 12h3";
    readonly watercolor: "M20 3l-8 8M12 11c-2-2-6-1-6 3 0 2-1 4-3 5 3 1 8 1 10-2 1.5-1.5 1-4.5-1-6z";
    readonly brushSettings: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4";
    readonly eraser: "M4 16l8-8 6 6-6 6H8l-4-4zM9 11l6 6M12 20h8";
    readonly eyedropper: "M16 3l5 5-3 3-5-5zM14 7l-9 9v3h3l9-9";
    readonly undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12";
    readonly redo: "M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12";
    readonly layers: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5";
    readonly more: "M12 5.5v.01M12 12v.01M12 18.5v.01";
    readonly add: "M12 5v14M5 12h14";
    readonly duplicate: "M8 8h11v11H8zM5 16V5h11";
    readonly remove: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13";
    readonly mergeDown: "M12 4v10M7 9l5 5 5-5M5 20h14";
    readonly moveUp: "M12 19V5M6 11l6-6 6 6";
    readonly moveDown: "M12 5v14M6 13l6 6 6-6";
    readonly rename: "M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4";
    readonly lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z";
    readonly close: "M6 6l12 12M18 6L6 18";
    readonly zoomIn: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20M10.5 7.5v6M7.5 10.5h6";
    readonly zoomOut: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20M7.5 10.5h6";
    readonly zoomFit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5";
    readonly zoom100: "M5 5h14v14H5zM9 9h6v6H9z";
    readonly imageSize: "M4 12h8v8H4zM14 4h6v6M20 4l-8 8";
    readonly marquee: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4";
    readonly lasso: "M12 15c4.4 0 8-2.5 8-5.5S16.4 4 12 4 4 6.5 4 9.5c0 1.8 1.3 3.4 3.3 4.4M7.3 13.9c-.9 1.5-.4 3.5 1.2 4.3 1.2.6 2.5.3 3.5-.7";
    readonly move: "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3";
    readonly selection: "M4 7V4h3M10 4h3M4 10v3M4 16v1h3M17 4h3v3M14 14l6 2.5-2.5 1 -1 2.5z";
    readonly selectAll: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M8 8h8v8H8z";
    readonly deselect: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M9 9l6 6M15 9l-6 6";
    readonly invertSelection: "M4 4h16v16H4zM9 9h6v6H9zM4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5";
    readonly cut: "M6 17a2.5 2.5 0 1 0 0 .01M18 17a2.5 2.5 0 1 0 0 .01M8 15.5L17 4M16 15.5L7 4";
    readonly copy: "M8 8h11v11H8zM5 16V5h11";
    readonly copyMerged: "M8 8h11v11H8zM5 16V5h11M8 12h11M8 15.5h11";
    readonly paste: "M8 5H5v15h14V5h-3M9 3h6v4H9z";
    readonly pasteInPlace: "M8 5H5v15h14V5h-3M9 3h6v4H9zM12 11v6M9 14h6";
    readonly eraseSelection: "M4 7V4h3M10 4h4M17 4h3v3M20 10v4M20 17v3h-3M14 20h-4M7 20H4v-3M4 14v-4M7 14l5-5 4 4-4 4H9.5z";
};
/** 部品のイベントリスナーを登録する。エディタの destroy() で signal を中断すると、まとめて解除される */
export declare function listen<K extends keyof HTMLElementEventMap>(signal: AbortSignal, el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, capture?: boolean): void;
export {};
