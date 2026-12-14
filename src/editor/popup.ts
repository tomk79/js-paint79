// ポップオーバー・メニュー・重ねて表示するレイヤーパネルの開閉を管理する(DOM 依存)
// 仕様: docs/specs/editor.md の「コンパクトレイアウト」
export interface PopupOptions {
  /** 開いたときにフォーカスを移す要素 */
  focus?: HTMLElement | null;
  /** トリガーの近くに配置する(false の場合は CSS の配置に任せる) */
  anchored?: boolean;
  /** 閉じたときに呼ぶ */
  onClose?: () => void;
}

interface OpenPopup extends PopupOptions {
  el: HTMLElement;
  trigger: HTMLElement;
  /** 開く前にフォーカスがあった要素 */
  previousFocus: Element | null;
}

export class PopupController {
  #current: OpenPopup | null = null;
  /** エディタの外の押下の監視を解除する(開いている間だけ監視する) */
  #unwatch: (() => void)[] = [];

  constructor(
    private readonly root: HTMLElement,
    private readonly shadow: ShadowRoot,
  ) {}

  get current(): HTMLElement | null {
    return this.#current?.el ?? null;
  }

  isOpen(el: HTMLElement): boolean {
    return this.#current?.el === el;
  }

  toggle(el: HTMLElement, trigger: HTMLElement, options: PopupOptions = {}): void {
    if (this.isOpen(el)) this.close();
    else this.open(el, trigger, options);
  }

  open(el: HTMLElement, trigger: HTMLElement, options: PopupOptions = {}): void {
    this.close({ restoreFocus: false });
    this.#current = { el, trigger, previousFocus: this.shadow.activeElement, ...options };
    el.hidden = false;
    el.dataset.open = '';
    trigger.setAttribute('aria-expanded', 'true');
    if (options.anchored !== false) this.#place(el, trigger);
    this.#watchOutside();
    // 移す先が無効等でフォーカスを受け取れない場合は、開いた要素自体に移す。
    // フォーカスがエディタの外に残ると、Esc で閉じられないため
    options.focus?.focus();
    if (!el.contains(this.shadow.activeElement)) el.focus();
  }

  /** 開いているものを閉じる。既定では、開く前にフォーカスがあった要素へ戻す */
  close({ restoreFocus = true }: { restoreFocus?: boolean } = {}): void {
    const c = this.#current;
    if (!c) return;
    this.#current = null;
    this.#unwatch.forEach((fn) => fn());
    this.#unwatch = [];
    if (c.anchored !== false) c.el.hidden = true;
    delete c.el.dataset.open;
    c.trigger.setAttribute('aria-expanded', 'false');
    c.onClose?.();
    if (restoreFocus) {
      const back = c.previousFocus instanceof HTMLElement ? c.previousFocus : c.trigger;
      // フォーカスが開いていた要素の中にあった場合だけ戻す(外の要素を押して閉じた場合は、そちらを優先する)
      const active = this.shadow.activeElement;
      if (!active || c.el.contains(active) || active === c.trigger) back.focus();
    }
  }

  /**
   * 外を押したときに閉じ、開く前にフォーカスがあった要素へ戻す(押した先がフォーカスを受け取る要素で
   * あれば、ブラウザの既定の動作でそちらに移る)。押したのが描画エリアであれば、ストロークを開始させない
   * ため true を返す(呼び出し側でイベントの伝播を止める)
   */
  handlePointerDown(target: Node, area: HTMLElement): boolean {
    const c = this.#current;
    if (!c) return false;
    if (c.el.contains(target) || c.trigger.contains(target)) return false;
    this.close();
    return area.contains(target);
  }

  /**
   * エディタの外を押した場合も閉じる(押した先へのフォーカスの移動は、ブラウザの既定の動作に任せる)。
   * エディタが利用者の閉じた Shadow DOM の中にある場合、document の側の composedPath() には
   * エディタが現れず、エディタの中の押下と区別できない。そのため、エディタを含むツリーの根
   * (Shadow Root、最後は document)ごとに、その根の中でエディタを含む要素を経由しない押下を外とみなす。
   * エディタを作った後に DOM へ接続される場合があるため、ツリーの根は開くたびにたどる
   */
  #watchOutside(): void {
    let inner: Node = this.shadow.host;
    for (;;) {
      const root = inner.getRootNode();
      const boundary = inner;
      const onPointerDown = (e: Event) => {
        if (!e.composedPath().includes(boundary)) this.close();
      };
      root.addEventListener('pointerdown', onPointerDown, true);
      this.#unwatch.push(() => root.removeEventListener('pointerdown', onPointerDown, true));
      if (!(root instanceof ShadowRoot)) break;
      inner = root.host;
    }
  }

  /** エディタの大きさ(ポップオーバーの中身を、エディタに収まる大きさにするため) */
  bounds(): { width: number; height: number } {
    return { width: this.root.clientWidth, height: this.root.clientHeight };
  }

  /** 開いているものを、トリガーの位置に合わせて配置し直す(文字の方向や大きさが変わった場合) */
  reposition(): void {
    const c = this.#current;
    if (c && c.anchored !== false) this.#place(c.el, c.trigger);
  }

  /** トリガーの下に、エディタの範囲からはみ出さないように配置する */
  #place(el: HTMLElement, trigger: HTMLElement): void {
    const root = this.root.getBoundingClientRect();
    const t = trigger.getBoundingClientRect();
    const rtl = getComputedStyle(this.root).direction === 'rtl';
    const top = t.bottom - root.top + 4;
    el.style.top = `${top}px`;
    // エディタの外は表示されない(.root は overflow: hidden)ため、高さをエディタの下端までにする
    el.style.maxHeight = `${Math.max(0, root.height - top - 4)}px`;
    el.style.left = '0px';
    const width = el.offsetWidth;
    const start = rtl ? t.right - root.left - width : t.left - root.left;
    el.style.left = `${Math.max(4, Math.min(start, root.width - width - 4))}px`;
  }
}
