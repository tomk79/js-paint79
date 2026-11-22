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

export interface ToolbarContext {
  paint79: Paint79;
  popups: PopupController;
  /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
}

export class Toolbar {
  readonly el: HTMLDivElement;
  readonly widthPopover: HTMLDivElement;
  /** コンパクトレイアウトでレイヤーパネルを開閉するボタン */
  readonly layersButton: HTMLButtonElement;
  /** コンパクトレイアウトの「その他」メニュー */
  readonly moreMenu: HTMLDivElement;
  readonly #more: HTMLButtonElement;
  readonly #menuRedo: HTMLButtonElement;
  readonly #pen: HTMLButtonElement;
  readonly #eraser: HTMLButtonElement;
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
    this.moreMenu = h('div', { class: 'popup menu', role: 'menu', tabindex: -1, hidden: true }, [
      this.#menuRedo,
    ]);

    this.el = h('div', { class: 'toolbar', role: 'toolbar' }, [
      this.#pen,
      this.#eraser,
      // 44 x 44 の範囲全体を押せるよう、ラベルで包む
      h('label', { class: 'color' }, [this.#color]),
      this.#widthButton,
      h('span', { class: 'separator', 'aria-hidden': 'true' }),
      this.#undo,
      this.#redo,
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
    label(this.#color, 'color');
    label(this.#widthButton, 'lineWidth');
    label(this.#undo, 'undo');
    label(this.#redo, 'redo');
    label(this.layersButton, 'layers');
    label(this.#more, 'more');
    this.moreMenu.setAttribute('aria-label', t('more'));
    find(this.#menuRedo, 'span').textContent = t('redo');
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
    this.#color.value = this.#hex(p.getColor());
    const width = String(displayLineWidth(p.getLineWidth()));
    this.#widthValue.textContent = width;
    this.#widthOutput.textContent = width;
    // 操作中のスライダーの値を書き換えないよう、値が異なる場合だけ設定する
    if (this.#widthSlider.value !== width) this.#widthSlider.value = width;
  }

  renderHistory(readOnly: boolean): void {
    const p = this.ctx.paint79;
    this.#undo.disabled = readOnly || !p.canUndo();
    this.#redo.disabled = readOnly || !p.canRedo();
    this.#menuRedo.disabled = this.#redo.disabled;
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
