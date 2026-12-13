export interface PopupOptions {
    /** 開いたときにフォーカスを移す要素 */
    focus?: HTMLElement | null;
    /** トリガーの近くに配置する(false の場合は CSS の配置に任せる) */
    anchored?: boolean;
    /** 閉じたときに呼ぶ */
    onClose?: () => void;
}
export declare class PopupController {
    #private;
    private readonly root;
    private readonly shadow;
    constructor(root: HTMLElement, shadow: ShadowRoot);
    get current(): HTMLElement | null;
    isOpen(el: HTMLElement): boolean;
    toggle(el: HTMLElement, trigger: HTMLElement, options?: PopupOptions): void;
    open(el: HTMLElement, trigger: HTMLElement, options?: PopupOptions): void;
    /** 開いているものを閉じる。既定では、開く前にフォーカスがあった要素へ戻す */
    close({ restoreFocus }?: {
        restoreFocus?: boolean;
    }): void;
    /**
     * 外を押したときに閉じ、開く前にフォーカスがあった要素へ戻す(押した先がフォーカスを受け取る要素で
     * あれば、ブラウザの既定の動作でそちらに移る)。押したのが描画エリアであれば、ストロークを開始させない
     * ため true を返す(呼び出し側でイベントの伝播を止める)
     */
    handlePointerDown(target: Node, area: HTMLElement): boolean;
    /** エディタの大きさ(ポップオーバーの中身を、エディタに収まる大きさにするため) */
    bounds(): {
        width: number;
        height: number;
    };
    /** 開いているものを、トリガーの位置に合わせて配置し直す(文字の方向や大きさが変わった場合) */
    reposition(): void;
}
