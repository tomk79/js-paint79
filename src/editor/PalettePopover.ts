// パレットのポップオーバー(DOM 依存)。仕様: docs/specs/editor.md の「パレット」
import type Paint79 from '../index.js';
import { PALETTE_SET_MAX_PALETTES } from '../format/palette-set.js';
import { pickedColor } from '../input/eyedropper.js';
import { h, listen } from './dom.js';
import type { MessageKey } from './messages.js';
import { palettePixel, parseColorCode, reconcileSelection } from './palette-logic.js';
import type { PaletteItem, PaletteStore } from './PaletteStore.js';
import type { PopupController } from './popup.js';

export interface PalettePopoverContext {
  paint79: Paint79;
  popups: PopupController;
  /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
  store: PaletteStore;
  /** 色を #rrggbb にする(表示用) */
  hex: (color: string) => string;
  /** 編集画面の中のエディタでは、編集・追加・削除の項目を出さない */
  nested: boolean;
  /** 「編集」「新しいパレット」を押したとき(item は表示中のパレット) */
  edit: (item: PaletteItem, mode: 'edit' | 'new') => void;
}

/** ポップオーバーに表示する画像の大きさの上限(CSS ピクセル) */
const MAX_WIDTH = 320;
const MAX_HEIGHT = 240;

export class PalettePopover {
  readonly el: HTMLDivElement;
  readonly #select: HTMLSelectElement;
  readonly #selectField: HTMLLabelElement;
  readonly #status: HTMLParagraphElement;
  readonly #canvas: HTMLCanvasElement;
  readonly #ctx: CanvasRenderingContext2D | null;
  readonly #imageError: HTMLParagraphElement;
  readonly #swatch: HTMLSpanElement;
  readonly #input: HTMLInputElement;
  readonly #error: HTMLParagraphElement;
  readonly #actions: HTMLDivElement;
  readonly #edit: HTMLButtonElement;
  readonly #new: HTMLButtonElement;
  readonly #delete: HTMLButtonElement;
  readonly #confirm: HTMLDivElement;
  readonly #confirmText: HTMLParagraphElement;
  readonly #confirmOk: HTMLButtonElement;
  readonly #confirmCancel: HTMLButtonElement;
  /** 表示中のパレット */
  #selected: string | null = null;
  /** 削除の確認を表示しているパレット(言語を変えたときに、確認の文言を訳し直すため) */
  #confirming: string | null = null;
  /** 描いている画像(同じ画像を描き直さないため) */
  #drawn: PaletteItem['image'] = null;
  /** 色を取る操作中のポインターと、押す前の描画色 */
  #pick: { id: number; prev: string } | null = null;

  constructor(private readonly ctx: PalettePopoverContext) {
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ) => listen(ctx.signal, el, type, fn);

    this.#select = h('select');
    this.#selectField = h('label', { class: 'field palette-select' }, [
      h('span', { class: 'field-label' }),
      this.#select,
    ]);
    this.#status = h('p', { class: 'palette-status', role: 'status' });
    this.#canvas = h('canvas', { class: 'palette-image', role: 'img' });
    this.#ctx = this.#canvas.getContext('2d', { willReadFrequently: true });
    this.#imageError = h('p', { class: 'palette-image-error' });
    this.#swatch = h('span', { class: 'swatch', role: 'img' });
    this.#input = h('input', {
      type: 'text',
      class: 'color-code',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      inputmode: 'text',
      'aria-describedby': 'palette-color-error',
    });
    this.#error = h('p', { id: 'palette-color-error', class: 'dialog-error', hidden: true });
    const button = (cls: string) => h('button', { type: 'button', class: `btn ${cls}` });
    this.#edit = button('palette-edit');
    this.#new = button('palette-new');
    this.#delete = button('palette-delete danger');
    this.#actions = h('div', { class: 'palette-actions' }, [this.#edit, this.#new, this.#delete]);
    this.#confirmText = h('p');
    this.#confirmOk = button('danger');
    this.#confirmCancel = button('');
    this.#confirm = h('div', { class: 'palette-confirm', role: 'alertdialog', hidden: true }, [
      this.#confirmText,
      h('div', { class: 'palette-confirm-buttons' }, [this.#confirmCancel, this.#confirmOk]),
    ]);
    this.el = h('div', { class: 'popup palette', role: 'dialog', tabindex: -1, hidden: true }, [
      this.#selectField,
      this.#status,
      h('div', { class: 'palette-frame' }, [this.#canvas, this.#imageError]),
      h('div', { class: 'palette-code' }, [
        this.#swatch,
        h('label', { class: 'field' }, [
          h('span', { class: 'field-label code-label' }),
          this.#input,
        ]),
      ]),
      this.#error,
      this.#actions,
      this.#confirm,
    ]);
    if (ctx.nested) this.#actions.hidden = true;

    on(this.#select, 'change', () => {
      this.#selected = this.#select.value;
      this.render();
    });
    on(this.#canvas, 'pointerdown', (e) => this.#onPickDown(e));
    on(this.#canvas, 'pointermove', (e) => this.#onPickMove(e));
    on(this.#canvas, 'pointerup', (e) => this.#onPickUp(e));
    on(this.#canvas, 'lostpointercapture', (e) => this.#onPickUp(e));
    on(this.#canvas, 'pointercancel', (e) => this.#onPickCancel(e));
    on(this.#input, 'keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (this.#applyCode()) ctx.popups.close();
    });
    on(this.#input, 'change', () => this.#applyCode());
    on(this.#input, 'input', () => this.#showError(false));
    // フォーカスを外したときは、入力中に変わった描画色を表示する。ただし、正しくない値で確定した
    // (change でエラーを表示した)場合は、次に入力を変えるまで、値とエラーを残す
    on(this.#input, 'blur', () => {
      if (this.#error.hidden) this.renderColor();
    });
    on(this.#edit, 'click', () => this.#startEdit('edit'));
    on(this.#new, 'click', () => this.#startEdit('new'));
    on(this.#delete, 'click', () => this.#confirmDelete());
    on(this.#confirmCancel, 'click', () => this.#hideConfirm());
    // カラーコードの欄にフォーカスがある場合も閉じる(エディタのショートカットの処理は、入力欄の Esc を
    // 扱わない)。確認を表示している場合は、確認だけを閉じる
    on(this.el, 'keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      if (!this.#confirm.hidden) {
        this.#hideConfirm();
        this.#delete.focus();
      } else {
        ctx.popups.close();
      }
    });
  }

  /** 表示中のパレット */
  get selected(): string | null {
    return this.#selected;
  }

  /** 表示するパレットを選ぶ(保存・削除の後) */
  select(id: string | null): void {
    this.#selected = id;
    this.render();
  }

  isOpen(): boolean {
    return this.ctx.popups.isOpen(this.el);
  }

  toggle(trigger: HTMLElement): void {
    this.ctx.popups.toggle(this.el, trigger, {
      focus: this.#input,
      onClose: () => {
        this.#pick = null;
        this.#hideConfirm();
        this.#showError(false);
      },
    });
    if (this.isOpen()) {
      this.renderColor(true);
      this.render();
      // 画像の大きさが変わるため、配置し直す
      this.ctx.popups.reposition();
    }
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.el.setAttribute('aria-label', t('palette'));
    this.#selectField.querySelector('.field-label')!.textContent = t('palette');
    this.el.querySelector('.code-label')!.textContent = t('colorCode');
    this.#swatch.setAttribute('aria-label', t('currentColor'));
    this.#error.textContent = t('invalidColorCode');
    this.#edit.textContent = t('editPalette');
    this.#new.textContent = t('newPalette');
    this.#delete.textContent = t('delete');
    this.#confirmCancel.textContent = t('cancel');
    this.#confirmOk.textContent = t('delete');
    this.#renderConfirm();
    this.render();
  }

  /** パレットの名前(標準パレットは UI の言語) */
  name(item: PaletteItem): string {
    return item.standard ? this.ctx.t('standardPalette') : (item.name ?? '');
  }

  /** 一式・選択・読み込み状態を表示に反映する */
  render(): void {
    const { store, t, nested } = this.ctx;
    const items = store.items;
    this.#selected = reconcileSelection(
      this.#selected,
      items.map((p) => p.id),
    );
    const item = store.find(this.#selected)!;
    // 切り替えの選択肢を作り直す
    this.#select.replaceChildren(...items.map((p) => h('option', { value: p.id }, [this.name(p)])));
    this.#select.value = item.id;
    this.#selectField.hidden = items.length < 2;
    // 一式のパレットが上限の個数に達していると、新しいパレットを作れない
    const full = items.length >= PALETTE_SET_MAX_PALETTES;
    // 読み込み状態と、上限に達していること(編集エリアでは、新しいパレットを作らないため表示しない)
    const status = store.unreadable
      ? t('paletteSetError')
      : store.loading
        ? t('loading')
        : full && !nested
          ? t('paletteLimit', { max: String(PALETTE_SET_MAX_PALETTES) })
          : '';
    this.#status.textContent = status;
    this.#status.hidden = status === '';
    // 画像
    this.#canvas.setAttribute('aria-label', this.name(item));
    this.#canvas.hidden = !item.image;
    this.#imageError.hidden = !!item.image;
    // 非表示の間は文言を置かない(表示中のほかの文言と、文字列で区別しにくくなるため)
    this.#imageError.textContent = item.image ? '' : t('paletteImageError');
    if (item.image) this.#draw(item.image);
    // 項目
    const editable = !nested && store.editable;
    this.#edit.disabled = !editable || !item.image;
    this.#new.disabled = !editable || !item.image || full;
    this.#delete.hidden = nested || !!item.image || item.standard;
    this.#delete.disabled = !editable;
    if (!this.#delete.hidden && this.#delete.disabled) this.#hideConfirm();
  }

  /** カラーコードの欄と見本を、現在の描画色に合わせる。force でない場合、入力中の値は書き換えない */
  renderColor(force = false): void {
    const hex = this.ctx.hex(this.ctx.paint79.getColor());
    this.#swatch.style.background = hex;
    const root = this.el.getRootNode() as Document | ShadowRoot;
    if (force || root.activeElement !== this.#input) {
      this.#input.value = hex;
      this.#showError(false);
    }
  }

  #draw(image: NonNullable<PaletteItem['image']>): void {
    const canvas = this.#canvas;
    if (this.#drawn !== image) {
      this.#drawn = image;
      canvas.width = image.width;
      canvas.height = image.height;
      this.#ctx?.clearRect(0, 0, canvas.width, canvas.height);
      this.#ctx?.drawImage(image, 0, 0);
    }
    // 縦横比を保ち、ポップオーバーに収まる大きさにする(小さな画像は拡大する)
    const host = this.ctx.popups.bounds();
    const maxW = Math.max(1, Math.min(MAX_WIDTH, host.width - 40));
    const maxH = Math.max(1, Math.min(MAX_HEIGHT, host.height * 0.45));
    const scale = Math.min(maxW / image.width, maxH / image.height);
    canvas.style.width = `${image.width * scale}px`;
    canvas.style.height = `${image.height * scale}px`;
    canvas.style.imageRendering = scale > 1 ? 'pixelated' : '';
  }

  #pickAt(e: PointerEvent): void {
    const canvas = this.#canvas;
    const r = canvas.getBoundingClientRect();
    const px = palettePixel(
      { x: e.clientX, y: e.clientY },
      { left: r.left, top: r.top, width: r.width, height: r.height },
      { width: canvas.width, height: canvas.height },
    );
    if (!px || !this.#ctx) return;
    const color = pickedColor(this.#ctx.getImageData(px.x, px.y, 1, 1).data);
    if (color) this.ctx.paint79.setColor(color);
  }

  #onPickDown(e: PointerEvent): void {
    if (this.#pick) {
      // 同じポインターの pointerdown は、pointerup を取りこぼしたものとして、離したものとする
      if (this.#pick.id === e.pointerId) this.#finishPick();
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // カラーコードの欄の入力は、色を取る前に確定する(フォーカスを外す)。preventDefault() で
    // フォーカスが欄に残ると、閉じたときの change で、取った色を入力した値で上書きしてしまう
    const root = this.el.getRootNode() as Document | ShadowRoot;
    if (root.activeElement === this.#input) this.#input.blur();
    e.preventDefault();
    try {
      this.#canvas.setPointerCapture(e.pointerId);
    } catch {
      // 合成イベント等で、ポインターが存在しない場合は捕捉しない
    }
    this.#pick = { id: e.pointerId, prev: this.ctx.paint79.getColor() };
    this.#pickAt(e);
  }

  #onPickMove(e: PointerEvent): void {
    if (this.#pick?.id !== e.pointerId) return;
    // ボタンがすべて離されたマウスの移動は、pointerup を取りこぼしたものとして扱う
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.#finishPick();
      return;
    }
    this.#pickAt(e);
  }

  #onPickUp(e: PointerEvent): void {
    if (this.#pick?.id !== e.pointerId) return;
    this.#finishPick();
  }

  #onPickCancel(e: PointerEvent): void {
    const pick = this.#pick;
    if (pick?.id !== e.pointerId) return;
    this.#pick = null;
    this.ctx.paint79.setColor(pick.prev);
  }

  #finishPick(): void {
    this.#pick = null;
    this.ctx.popups.close();
  }

  /** カラーコードを確定する。正しい値で setColor() した場合は true */
  #applyCode(): boolean {
    const color = parseColorCode(this.#input.value);
    if (!color) {
      this.#showError(true);
      return false;
    }
    this.ctx.paint79.setColor(color);
    this.#input.value = color;
    this.#showError(false);
    return true;
  }

  #showError(on: boolean): void {
    this.#error.hidden = !on;
    if (on) this.#input.setAttribute('aria-invalid', 'true');
    else this.#input.removeAttribute('aria-invalid');
  }

  #startEdit(mode: 'edit' | 'new'): void {
    const item = this.ctx.store.find(this.#selected);
    if (!item?.image || !this.ctx.store.editable) return;
    this.ctx.popups.close({ restoreFocus: false });
    this.ctx.edit(item, mode);
  }

  /** 読み込めないパレットの削除を確認する */
  #confirmDelete(): void {
    const item = this.ctx.store.find(this.#selected);
    if (!item || item.standard) return;
    this.#confirming = item.id;
    this.#renderConfirm();
    this.#confirm.hidden = false;
    this.#confirmOk.onclick = () => {
      this.#hideConfirm();
      if (!this.ctx.store.editable) return;
      this.ctx.store.remove(item.id);
      this.#delete.focus();
      this.render();
      if (this.#delete.hidden) this.#input.focus();
    };
    this.#confirmCancel.focus();
  }

  #hideConfirm(): void {
    this.#confirm.hidden = true;
    this.#confirmOk.onclick = null;
    this.#confirming = null;
  }

  #renderConfirm(): void {
    const item = this.ctx.store.find(this.#confirming);
    if (!item) return;
    this.#confirmText.textContent = this.ctx.t('confirmDeletePalette', { name: this.name(item) });
  }
}
