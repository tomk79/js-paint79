// ツールバー(DOM 依存)。仕様: docs/specs/editor.md の「ツールバー」
import type Paint79 from '../index.js';
import { find, h, icon, ICONS, listen } from './dom.js';
import {
  displayLineWidth,
  hexColor,
  LINE_WIDTH_MAX,
  LINE_WIDTH_MIN,
  nextToolbarIndex,
} from './logic.js';
import type { MessageKey } from './messages.js';
import type { PopupController } from './popup.js';

export type ZoomAction = 'zoomIn' | 'zoomOut' | 'zoomFit' | 'zoom100';

export interface ToolbarContext {
  paint79: Paint79;
  popups: PopupController;
  /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
  /** 表示倍率の操作(表示倍率はエディタが管理する) */
  zoom: (action: ZoomAction) => void;
  /** 画像サイズのダイアログを開く。trigger はダイアログを開いた項目(閉じたときのフォーカスは、開く前にフォーカスがあった要素に戻す) */
  openImageSize: (trigger: HTMLElement) => void;
}

/** 表示倍率の表示に使う値 */
export interface ZoomState {
  /** 現在の表示倍率(UI の言語の書式) */
  value: string;
  /** 100% を、UI の言語の書式にしたもの */
  actual: string;
  canZoomIn: boolean;
  canZoomOut: boolean;
}

/** 表示倍率の操作の項目(ポップオーバーとメニューで同じ順に並べる) */
const ZOOM_ITEMS: { action: ZoomAction; icon: string; label: MessageKey | null }[] = [
  { action: 'zoomOut', icon: ICONS.zoomOut, label: 'zoomOut' },
  { action: 'zoomIn', icon: ICONS.zoomIn, label: 'zoomIn' },
  { action: 'zoomFit', icon: ICONS.zoomFit, label: 'zoomFit' },
  // 100% は、文言ではなく表示倍率と同じ書式の数値で表示する
  { action: 'zoom100', icon: ICONS.zoom100, label: null },
];

export class Toolbar {
  readonly el: HTMLDivElement;
  readonly widthPopover: HTMLDivElement;
  /** コンパクトレイアウトでレイヤーパネルを開閉するボタン */
  readonly layersButton: HTMLButtonElement;
  /** コンパクトレイアウトの「その他」メニュー */
  readonly moreMenu: HTMLDivElement;
  /** 標準レイアウトの表示倍率のポップオーバー */
  readonly zoomPopover: HTMLDivElement;
  readonly #zoomButton: HTMLButtonElement;
  readonly #zoomPopoverItems: Map<ZoomAction, HTMLButtonElement>;
  readonly #zoomMenuItems: Map<ZoomAction, HTMLButtonElement>;
  #zoomState: ZoomState | null = null;
  readonly #more: HTMLButtonElement;
  readonly #menuRedo: HTMLButtonElement;
  readonly #imageSize: HTMLButtonElement;
  readonly #menuImageSize: HTMLButtonElement;
  readonly #pen: HTMLButtonElement;
  readonly #eraser: HTMLButtonElement;
  readonly #eyedropper: HTMLButtonElement;
  readonly #color: HTMLInputElement;
  readonly #widthButton: HTMLButtonElement;
  readonly #widthValue: HTMLSpanElement;
  readonly #widthSlider: HTMLInputElement;
  readonly #widthOutput: HTMLOutputElement;
  readonly #undo: HTMLButtonElement;
  readonly #redo: HTMLButtonElement;
  /** 色を #rrggbb にするために、ブラウザに CSS カラーを正規化させる */
  readonly #probe = Toolbar.#createProbe();

  static #createProbe(): CanvasRenderingContext2D | null {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.getContext('2d', { willReadFrequently: true });
  }

  constructor(private readonly ctx: ToolbarContext) {
    // Paint79 は、この部品を作った後に作られるため、操作のたびに参照する
    const p = () => ctx.paint79;
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ) => listen(ctx.signal, el, type, fn);
    const iconButton = (name: string, d: string) =>
      h('button', { type: 'button', class: `btn icon-only ${name}` }, [icon(d)]);

    this.#pen = iconButton('pen', ICONS.pen);
    this.#eraser = iconButton('eraser', ICONS.eraser);
    this.#eyedropper = iconButton('eyedropper', ICONS.eyedropper);
    this.#color = h('input', { type: 'color' });
    this.#widthValue = h('span', { class: 'width-value' });
    this.#widthButton = h(
      'button',
      { type: 'button', class: 'btn width', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
      [icon('M4 7h16M4 12h16M4 17h16'), this.#widthValue],
    );
    this.#undo = iconButton('undo', ICONS.undo);
    this.#redo = iconButton('redo standard-only', ICONS.redo);
    this.layersButton = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only layers compact-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
        'aria-controls': 'layer-panel',
      },
      [icon(ICONS.layers)],
    );
    this.#more = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only more compact-only',
        'aria-haspopup': 'menu',
        'aria-expanded': 'false',
      },
      [icon(ICONS.more)],
    );
    this.#menuRedo = h('button', { type: 'button', class: 'btn', role: 'menuitem' }, [
      icon(ICONS.redo),
      h('span'),
    ]);
    // 表示倍率の項目。ポップオーバーではボタン、メニューではメニュー項目として作る
    const zoomItems = (role: string | null) =>
      new Map(
        ZOOM_ITEMS.map(({ action, icon: d }) => [
          action,
          h('button', { type: 'button', class: 'btn', role }, [icon(d), h('span')]),
        ]),
      );
    this.#zoomPopoverItems = zoomItems(null);
    this.#zoomMenuItems = zoomItems('menuitem');
    this.#imageSize = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only image-size standard-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [icon(ICONS.imageSize)],
    );
    this.#menuImageSize = h(
      'button',
      { type: 'button', class: 'btn', role: 'menuitem', 'aria-haspopup': 'dialog' },
      [icon(ICONS.imageSize), h('span')],
    );
    this.moreMenu = h('div', { class: 'popup menu', role: 'menu', tabindex: -1, hidden: true }, [
      this.#menuRedo,
      ...this.#zoomMenuItems.values(),
      this.#menuImageSize,
    ]);
    this.#zoomButton = h(
      'button',
      {
        type: 'button',
        class: 'btn zoom standard-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [h('span', { class: 'zoom-value' })],
    );
    // 見出しは、ポップオーバーの名前(aria-label)と重複して読み上げないよう、支援技術からは隠す
    this.zoomPopover = h(
      'div',
      { class: 'popup menu', role: 'dialog', tabindex: -1, hidden: true },
      [
        h('div', { class: 'field-label zoom-heading', 'aria-hidden': 'true' }, [
          h('span', { class: 'zoom-label' }),
          h('span', { class: 'zoom-heading-value' }),
        ]),
        ...this.#zoomPopoverItems.values(),
      ],
    );

    this.el = h('div', { class: 'toolbar', role: 'toolbar' }, [
      this.#pen,
      this.#eraser,
      this.#eyedropper,
      // 44 x 44 の範囲全体を押せるよう、ラベルで包む
      h('label', { class: 'color' }, [this.#color]),
      this.#widthButton,
      h('span', { class: 'separator', 'aria-hidden': 'true' }),
      this.#undo,
      this.#redo,
      this.#zoomButton,
      this.#imageSize,
      this.layersButton,
      this.#more,
    ]);

    this.#widthSlider = h('input', {
      type: 'range',
      min: LINE_WIDTH_MIN,
      max: LINE_WIDTH_MAX,
      step: 1,
    });
    this.#widthOutput = h('output', { class: 'width-value' });
    this.widthPopover = h('div', { class: 'popup', role: 'dialog', tabindex: -1, hidden: true }, [
      h('div', { class: 'field' }, [
        h('span', { class: 'field-label', 'aria-hidden': 'true' }, [
          h('span', { class: 'width-label' }),
          this.#widthOutput,
        ]),
        this.#widthSlider,
      ]),
    ]);

    on(this.#pen, 'click', () => p().setTool('pen'));
    on(this.#eraser, 'click', () => p().setTool('eraser'));
    on(this.#eyedropper, 'click', () => p().setTool('eyedropper'));
    on(this.#color, 'input', () => p().setColor(this.#color.value));
    on(this.#widthButton, 'click', () =>
      ctx.popups.toggle(this.widthPopover, this.#widthButton, { focus: this.#widthSlider }),
    );
    on(this.#widthSlider, 'input', () => {
      p().setLineWidth(Number(this.#widthSlider.value));
    });
    // ツールバーの中で Tab で止まる項目を 1 つにし、項目間は矢印キーで移動する(roving tabindex)
    on(this.el, 'keydown', (e) => this.#onKeyDown(e));
    on(this.el, 'focusin', (e) => {
      if (e.target instanceof HTMLElement && this.#items().includes(e.target)) this.#rove(e.target);
    });
    on(this.#undo, 'click', () => p().undo());
    on(this.#redo, 'click', () => p().redo());
    on(this.#more, 'click', () =>
      ctx.popups.toggle(this.moreMenu, this.#more, { focus: this.#menuRedo }),
    );
    on(this.#menuRedo, 'click', () => {
      p().redo();
      ctx.popups.close();
    });
    on(this.#zoomButton, 'click', () =>
      ctx.popups.toggle(this.zoomPopover, this.#zoomButton, {
        focus: this.#zoomPopoverItems.get('zoomIn') ?? null,
      }),
    );
    // ポップオーバーは、続けて拡大・縮小できるよう、項目を押しても閉じない
    for (const [action, el] of this.#zoomPopoverItems) on(el, 'click', () => ctx.zoom(action));
    on(this.#imageSize, 'click', () => ctx.openImageSize(this.#imageSize));
    on(this.#menuImageSize, 'click', () => {
      // メニューを閉じて「その他」のボタンにフォーカスを戻してから開く。ダイアログを閉じたときに、
      // フォーカスを(非表示になった)メニューの項目ではなく、開く前にフォーカスがあった「その他」の
      // ボタンに戻すため。開いたのはメニューの項目なので、「その他」のボタンは、メニューを開いた
      // 状態にもせず、押した場合はダイアログの外を押したものとして扱う
      ctx.popups.close();
      ctx.openImageSize(this.#menuImageSize);
    });
    for (const [action, el] of this.#zoomMenuItems) {
      on(el, 'click', () => {
        ctx.zoom(action);
        ctx.popups.close();
      });
    }
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.el.setAttribute('aria-label', t('toolbar'));
    const label = (el: HTMLElement, key: MessageKey) => {
      el.setAttribute('aria-label', t(key));
      el.title = t(key);
    };
    label(this.#pen, 'pen');
    label(this.#eraser, 'eraser');
    label(this.#eyedropper, 'eyedropper');
    label(this.#color, 'color');
    label(this.#widthButton, 'lineWidth');
    label(this.#undo, 'undo');
    label(this.#redo, 'redo');
    label(this.layersButton, 'layers');
    label(this.#more, 'more');
    label(this.#imageSize, 'imageSize');
    find(this.#menuImageSize, 'span').textContent = t('imageSize');
    this.moreMenu.setAttribute('aria-label', t('more'));
    find(this.#menuRedo, 'span').textContent = t('redo');
    this.zoomPopover.setAttribute('aria-label', t('zoom'));
    find(this.zoomPopover, '.zoom-label').textContent = t('zoom');
    this.#zoomButton.title = t('zoom');
    for (const { action, label: key } of ZOOM_ITEMS) {
      if (!key) continue;
      for (const items of [this.#zoomPopoverItems, this.#zoomMenuItems]) {
        find(items.get(action)!, 'span').textContent = t(key);
      }
    }
    if (this.#zoomState) this.renderZoom(this.#zoomState);
    this.widthPopover.setAttribute('aria-label', t('lineWidth'));
    this.#widthSlider.setAttribute('aria-label', t('lineWidth'));
    find(this.widthPopover, '.width-label').textContent = t('lineWidth');
  }

  /** ツール・描画色・線の太さの表示を、Paint79 の状態に合わせる */
  renderTool(): void {
    const p = this.ctx.paint79;
    const tool = p.getTool();
    this.#pen.setAttribute('aria-pressed', String(tool === 'pen'));
    this.#eraser.setAttribute('aria-pressed', String(tool === 'eraser'));
    this.#eyedropper.setAttribute('aria-pressed', String(tool === 'eyedropper'));
    this.#color.value = this.#hex(p.getColor());
    const width = String(displayLineWidth(p.getLineWidth()));
    this.#widthValue.textContent = width;
    this.#widthOutput.textContent = width;
    // 操作中のスライダーの値を書き換えないよう、値が異なる場合だけ設定する
    if (this.#widthSlider.value !== width) this.#widthSlider.value = width;
  }

  /** 表示倍率の表示を更新する */
  renderZoom(state: ZoomState): void {
    this.#zoomState = state;
    find(this.#zoomButton, '.zoom-value').textContent = state.value;
    find(this.zoomPopover, '.zoom-heading-value').textContent = state.value;
    this.#zoomButton.setAttribute('aria-label', this.ctx.t('zoomLevel', { value: state.value }));
    for (const items of [this.#zoomPopoverItems, this.#zoomMenuItems]) {
      find(items.get('zoom100')!, 'span').textContent = state.actual;
      const zoomIn = items.get('zoomIn')!;
      const zoomOut = items.get('zoomOut')!;
      // フォーカスのある項目を無効にすると、フォーカスがエディタの外に出て、Esc 等が効かなくなる。
      // 有効になる項目を先に有効にし、そこへフォーカスを移してから、無効にする
      // (下限から一度に上限まで変わる場合は、移す先がまだ無効のことがあるため)
      if (state.canZoomIn) zoomIn.disabled = false;
      if (state.canZoomOut) zoomOut.disabled = false;
      const root = this.el.getRootNode() as Document | ShadowRoot;
      if (!state.canZoomIn && root.activeElement === zoomIn) zoomOut.focus();
      if (!state.canZoomOut && root.activeElement === zoomOut) zoomIn.focus();
      zoomIn.disabled = !state.canZoomIn;
      zoomOut.disabled = !state.canZoomOut;
    }
  }

  renderHistory(readOnly: boolean): void {
    const p = this.ctx.paint79;
    this.#undo.disabled = readOnly || !p.canUndo();
    this.#redo.disabled = readOnly || !p.canRedo();
    this.#menuRedo.disabled = this.#redo.disabled;
    this.#imageSize.disabled = readOnly;
    this.#menuImageSize.disabled = readOnly;
    // Tab で止まる項目が無効になった場合は、別の項目に移す
    this.updateRoving();
  }

  /** 矢印キーで移動する項目。表示されていて、有効なもの(無効な要素はフォーカスを受け取れないため) */
  #items(): HTMLElement[] {
    return [
      ...this.el.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input'),
    ].filter((el) => !el.disabled && el.getClientRects().length > 0);
  }

  /** Tab で止まる項目を el にする */
  #rove(el: HTMLElement): void {
    for (const item of this.el.querySelectorAll<HTMLElement>('button, input')) {
      item.tabIndex = item === el ? 0 : -1;
      if (item === el) item.dataset.roving = '';
      else delete item.dataset.roving;
    }
  }

  /** レイアウトが変わって表示される項目が変わった場合に、Tab で止まる項目を見直す */
  updateRoving(): void {
    const items = this.#items();
    // 要素の tabIndex の既定値は 0 のため、Tab で止まる項目が 1 つになるよう、常に設定し直す
    const current = this.el.querySelector<HTMLElement>('[data-roving]');
    const next = current && items.includes(current) ? current : items[0];
    if (next) this.#rove(next);
  }

  #onKeyDown(e: KeyboardEvent): void {
    const items = this.#items();
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    const index = items.indexOf(target);
    if (index < 0) return;
    const rtl = getComputedStyle(this.el).direction === 'rtl';
    const next = nextToolbarIndex(index, items.length, e.key, rtl);
    if (next === null) return;
    e.preventDefault();
    this.#rove(items[next]!);
    items[next]!.focus();
  }

  #hex(color: string): string {
    const probe = this.#probe;
    if (!probe) return '#000000';
    probe.fillStyle = '#000000';
    probe.fillStyle = color;
    const normalized = String(probe.fillStyle);
    if (/^(#|rgba?\()/i.test(normalized)) return hexColor(normalized);
    // ブラウザによっては、広色域や他の色空間の色(color(display-p3 …)、oklch() 等)を指定した形式のまま
    // 直列化する。その場合は、sRGB のキャンバスに塗って、変換された画素の値を読む。
    // 透明な色は塗っても色が残らないため、相対カラー構文で透明度を 1 にしてから塗る
    // (相対カラー構文に対応しないブラウザでは代入が無視されるため、元の色のまま塗る)
    probe.fillStyle = '#000000';
    probe.fillStyle = `color(from ${color} srgb r g b / 1)`;
    if (String(probe.fillStyle) === '#000000') probe.fillStyle = normalized;
    probe.clearRect(0, 0, 1, 1);
    probe.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
    return a === 0 ? '#000000' : hexColor(`rgb(${r}, ${g}, ${b})`);
  }
}
