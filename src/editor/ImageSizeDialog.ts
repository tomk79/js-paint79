// 画像サイズのダイアログ(DOM 依存)。仕様: docs/specs/editor.md の「画像サイズ」
import type Paint79 from '../index.js';
import {
  RESIZE_ANCHORS,
  RESIZE_INTERPOLATIONS,
  type ResizeAnchor,
  type ResizeInterpolation,
  type ResizeMode,
} from '../model/resize.js';
import { find, h, listen } from './dom.js';
import { aspectSize, parseSizeInput, type Size } from './logic.js';
import type { MessageKey } from './messages.js';
import { exceedsPaletteImageLimit } from './palette-logic.js';
import type { PopupController } from './popup.js';

export interface ImageSizeDialogContext {
  paint79: Paint79;
  popups: PopupController;
  /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
  /** パレットの編集画面の編集エリアか(画像サイズをパレット画像の上限までにする) */
  nested: boolean;
}

/** 方法の並び順(仕様の表の順。開いたときは拡大・縮小) */
const MODES: readonly ResizeMode[] = ['scale', 'canvas'];

export class ImageSizeDialog {
  readonly el: HTMLDivElement;
  readonly #heading: HTMLHeadingElement;
  readonly #current: HTMLParagraphElement;
  readonly #width: HTMLInputElement;
  readonly #height: HTMLInputElement;
  readonly #keepAspect: HTMLInputElement;
  readonly #modes: Map<ResizeMode, HTMLInputElement>;
  readonly #interpolation: HTMLSelectElement;
  readonly #anchorGroup: HTMLDivElement;
  readonly #anchors: Map<ResizeAnchor, HTMLInputElement>;
  readonly #error: HTMLParagraphElement;
  readonly #form: HTMLFormElement;
  /** 縦横比の計算に使う、現在のキャンバスサイズ */
  #size: Size = { width: 1, height: 1 };

  constructor(private readonly ctx: ImageSizeDialogContext) {
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ) => listen(ctx.signal, el, type, fn);
    const sizeInput = () =>
      h('input', { type: 'number', min: 1, step: 1, inputmode: 'numeric', autocomplete: 'off' });
    // ラベルの文言は applyLocale() で設定する
    const labelled = (cls: string, control: HTMLElement) =>
      h('label', { class: `field ${cls}` }, [h('span', { class: 'field-label' }), control]);
    // 単位は言語によらず同じ表記にする。入力欄の名前(幅・高さ)に含めないよう、読み上げない
    const withUnit = (input: HTMLInputElement) =>
      h('span', { class: 'size-input' }, [
        input,
        h('span', { class: 'unit', 'aria-hidden': 'true' }, ['px']),
      ]);
    const check = (control: HTMLInputElement, cls: string) =>
      h('label', { class: `check ${cls}` }, [control, h('span')]);

    this.#heading = h('h2', { id: 'image-size-heading' });
    this.#current = h('p', { class: 'current-size' });
    this.#width = sizeInput();
    this.#height = sizeInput();
    this.#keepAspect = h('input', { type: 'checkbox' });
    this.#modes = new Map(
      MODES.map((mode) => [mode, h('input', { type: 'radio', name: 'mode', value: mode })]),
    );
    this.#interpolation = h(
      'select',
      {},
      RESIZE_INTERPOLATIONS.map((value) => h('option', { value })),
    );
    this.#anchors = new Map(
      RESIZE_ANCHORS.map((anchor) => [
        anchor,
        h('input', { type: 'radio', name: 'anchor', value: anchor }),
      ]),
    );
    // ラジオボタンの円だけでなく、44 x 44 のマス全体を押せるように、マスを label にする
    this.#anchorGroup = h(
      'div',
      { class: 'anchor-grid', role: 'radiogroup' },
      [...this.#anchors.values()].map((input) => h('label', { class: 'anchor-cell' }, [input])),
    );
    this.#error = h('p', { class: 'dialog-error', role: 'alert', hidden: true });

    this.#form = h('form', { class: 'dialog-form', novalidate: true }, [
      this.#current,
      h('div', { class: 'size-fields' }, [
        labelled('width-field', withUnit(this.#width)),
        labelled('height-field', withUnit(this.#height)),
      ]),
      check(this.#keepAspect, 'keep-aspect'),
      h('fieldset', { class: 'modes' }, [
        h('legend', { class: 'field-label' }),
        ...[...this.#modes].map(([mode, input]) => check(input, `mode-${mode}`)),
      ]),
      // 補間は拡大・縮小、基準点は余白・切り取りの場合だけ使うため、横に並べて高さを抑える
      h('div', { class: 'method-options' }, [
        labelled('interpolation-field', this.#interpolation),
        h('div', { class: 'field anchor-field' }, [
          h('span', { class: 'field-label anchor-label', 'aria-hidden': 'true' }),
          this.#anchorGroup,
        ]),
      ]),
      this.#error,
      h('div', { class: 'rename-buttons' }, [
        h('button', { type: 'button', class: 'btn cancel' }),
        h('button', { type: 'submit', class: 'btn primary ok' }),
      ]),
    ]);

    this.el = h(
      'div',
      {
        class: 'popup dialog image-size',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'image-size-heading',
        tabindex: -1,
      },
      [this.#heading, this.#form],
    );

    on(this.#width, 'input', () => this.#syncAspect('width'));
    on(this.#height, 'input', () => this.#syncAspect('height'));
    on(this.#keepAspect, 'change', () => this.#syncAspect('width'));
    for (const input of this.#modes.values()) on(input, 'change', () => this.#renderMode());
    on(this.#form, 'submit', (e) => {
      e.preventDefault();
      this.#submit();
    });
    on(find(this.#form, '.cancel'), 'click', () => ctx.popups.close());
    // 入力欄にフォーカスがある場合も閉じる(エディタのショートカットの処理は、入力欄の Esc を扱わない)
    on(this.el, 'keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      ctx.popups.close();
    });
  }

  get isOpen(): boolean {
    return this.ctx.popups.isOpen(this.el);
  }

  /** ダイアログを開く。各項目を、開いたときの値に戻す */
  open(trigger: HTMLElement): void {
    this.#size = this.ctx.paint79.getSize();
    this.#renderCurrent();
    this.#width.value = String(this.#size.width);
    this.#height.value = String(this.#size.height);
    this.#keepAspect.checked = true;
    this.#modes.get('scale')!.checked = true;
    this.#interpolation.value = 'smooth';
    this.#anchors.get('center')!.checked = true;
    this.#showError(null);
    this.#renderMode();
    this.ctx.popups.open(this.el, trigger, { anchored: false, focus: this.#width });
    this.#width.select();
  }

  /** キャンバスサイズが変わった場合に、現在のサイズの表示と、縦横比の計算に使う大きさを更新する */
  refreshSize(): void {
    if (!this.isOpen) return;
    try {
      this.#size = this.ctx.paint79.getSize();
    } catch {
      // 内部の Paint79 が直接 destroy() されていた場合は、更新しない
      return;
    }
    this.#renderCurrent();
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.#heading.textContent = t('imageSize');
    find(this.#form, '.width-field .field-label').textContent = t('width');
    find(this.#form, '.height-field .field-label').textContent = t('height');
    find(this.#form, '.keep-aspect span').textContent = t('keepAspectRatio');
    find(this.#form, '.modes legend').textContent = t('resizeMethod');
    for (const mode of MODES) {
      find(this.#form, `.mode-${mode} span`).textContent = t(`resize.${mode}`);
    }
    find(this.#form, '.interpolation-field .field-label').textContent = t('interpolation');
    for (const option of this.#interpolation.options) {
      option.textContent = t(`interpolation.${option.value as ResizeInterpolation}`);
    }
    find(this.#form, '.anchor-label').textContent = t('anchor');
    this.#anchorGroup.setAttribute('aria-label', t('anchor'));
    for (const [anchor, input] of this.#anchors) {
      const label = t(`anchor.${anchor}`);
      input.setAttribute('aria-label', label);
      input.title = label;
    }
    find(this.#form, '.ok').textContent = t('ok');
    find(this.#form, '.cancel').textContent = t('cancel');
    this.#renderCurrent();
    if (this.#error.dataset.key) {
      this.#error.textContent = t(this.#error.dataset.key as MessageKey);
    }
  }

  /** フォーカスを移せる要素(表示されていて、有効なもの)。ラジオボタンは、選ばれているものだけ */
  focusables(): HTMLElement[] {
    return [
      ...this.el.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
        'input, select, button',
      ),
    ].filter(
      (el) =>
        !el.disabled &&
        el.getClientRects().length > 0 &&
        !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked),
    );
  }

  #renderCurrent(): void {
    this.#current.textContent = this.ctx.t('currentSize', {
      width: String(this.#size.width),
      height: String(this.#size.height),
    });
  }

  /** 方法に応じて、補間と基準点の有効・無効を切り替える */
  #renderMode(): void {
    const scale = this.#mode() === 'scale';
    this.#interpolation.disabled = !scale;
    for (const input of this.#anchors.values()) input.disabled = scale;
    this.#anchorGroup.setAttribute('aria-disabled', String(scale));
  }

  #mode(): ResizeMode {
    for (const [mode, input] of this.#modes) if (input.checked) return mode;
    return 'scale';
  }

  #anchor(): ResizeAnchor {
    for (const [anchor, input] of this.#anchors) if (input.checked) return anchor;
    return 'center';
  }

  /** 縦横比を保つ場合に、変えた側に合わせて、もう一方を変える */
  #syncAspect(changed: 'width' | 'height'): void {
    if (!this.#keepAspect.checked) return;
    const value = parseSizeInput((changed === 'width' ? this.#width : this.#height).value);
    if (value === null) return;
    const other = aspectSize(changed, value, this.#size);
    (changed === 'width' ? this.#height : this.#width).value = String(other);
  }

  #submit(): void {
    const width = parseSizeInput(this.#width.value);
    const height = parseSizeInput(this.#height.value);
    if (width === null || height === null) {
      this.#showError('invalidSize');
      return;
    }
    // 編集エリアでは、保存したパレットが読み込めないパレットにならないよう、パレット画像の上限までにする
    if (this.ctx.nested && exceedsPaletteImageLimit(width, height)) {
      this.#showError('sizeTooLarge');
      return;
    }
    const p = this.ctx.paint79;
    const before = p.getSize();
    try {
      p.resize(width, height, {
        mode: this.#mode(),
        anchor: this.#anchor(),
        interpolation: this.#interpolation.value as ResizeInterpolation,
      });
    } catch (e) {
      // 変更を適用した後の例外(利用者のイベントリスナーが投げたもの等)は、閉じてから投げ直す
      const after = p.getSize();
      if (after.width !== before.width || after.height !== before.height) {
        this.ctx.popups.close();
        throw e;
      }
      // 上限を超える(RangeError)、canvas を作成できない(Error)場合は、閉じずに知らせる
      // (resize() は、これらの場合に状態を変更しない)
      this.#showError('sizeTooLarge');
      return;
    }
    this.ctx.popups.close();
  }

  #showError(key: MessageKey | null): void {
    if (key) {
      this.#error.dataset.key = key;
      this.#error.textContent = this.ctx.t(key);
      this.#error.hidden = false;
    } else {
      delete this.#error.dataset.key;
      this.#error.textContent = '';
      this.#error.hidden = true;
    }
  }
}
