// パレットの編集画面(DOM 依存)。仕様: docs/specs/editor.md の「パレットの編集画面」
import type Paint79 from '../index.js';
import type { Locale } from '../model/locale.js';
import { h, listen } from './dom.js';
import type { ColorScheme } from './logic.js';
import type { MessageKey } from './messages.js';
import { PALETTE_SET_MAX_PALETTES } from '../format/palette-set.js';
import { PALETTE_IMAGE_MAX } from './palette-logic.js';
import { PaletteLimitError, type PaletteItem, type PaletteStore } from './PaletteStore.js';

/** 編集エリアのエディタ(Paint79Editor の公開 API のうち、ここで使うもの) */
export interface NestedEditor {
  getPaint79(): Paint79;
  setLocale(locale: string): void;
  setColorScheme(scheme: ColorScheme): void;
  destroy(): void;
}

export interface PaletteEditDialogContext {
  /** 外側のエディタの Paint79(描画色・線の太さを引き継ぐ) */
  paint79: Paint79;
  /** エディタの destroy() で中断され、登録したイベントリスナーを解除する */
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
  store: PaletteStore;
  locale: () => Locale;
  colorScheme: () => ColorScheme;
  pixelRatio: () => number;
  /** 編集エリアのエディタを作る */
  createNested: (container: HTMLElement, size: { width: number; height: number }) => NestedEditor;
  /** 開いている間、外側のエディタの操作を受け付けなくする */
  setInert: (inert: boolean) => void;
  /** 閉じたとき。id は選ぶパレット(null の場合は選択を変えない) */
  closed: (id: string | null) => void;
}

/** root の中で、Tab で移れる最後の要素 */
function lastTabbable(root: ParentNode): HTMLElement | null {
  const candidates = root.querySelectorAll<HTMLElement>(
    'button, input, select, textarea, [tabindex]',
  );
  for (let i = candidates.length - 1; i >= 0; i--) {
    const el = candidates[i]!;
    if (el.tabIndex < 0 || (el as HTMLButtonElement).disabled) continue;
    // 選ばれていないラジオボタンには、Tab で移らない
    if (el instanceof HTMLInputElement && el.type === 'radio' && !el.checked) continue;
    if (el.getClientRects().length === 0 || el.closest('[inert]')) continue;
    return el;
  }
  return null;
}

interface Target {
  /** 編集中のパレットの id。新しいパレットでは null */
  id: string | null;
  standard: boolean;
  /** 開いたときの名前(空の名前で保存した場合に使う) */
  name: string;
}

export class PaletteEditDialog {
  readonly el: HTMLDivElement;
  readonly #heading: HTMLHeadingElement;
  readonly #name: HTMLInputElement;
  readonly #nameLabel: HTMLSpanElement;
  readonly #reset: HTMLButtonElement;
  readonly #delete: HTMLButtonElement;
  readonly #cancel: HTMLButtonElement;
  readonly #save: HTMLButtonElement;
  readonly #confirm: HTMLDivElement;
  readonly #confirmText: HTMLParagraphElement;
  readonly #confirmOk: HTMLButtonElement;
  readonly #confirmCancel: HTMLButtonElement;
  readonly #stage: HTMLDivElement;
  #target: Target | null = null;
  #nested: NestedEditor | null = null;
  /** 画像を変更した(編集エリアの change)。標準に戻した場合も含む */
  #imageChanged = false;
  /** 編集エリアに、乾燥中の水彩のストロークがある(strokeend の後、change の前) */
  #drying = false;
  /** 標準に戻した後、画像を変更していない */
  #pristineStandard = false;
  /** open() で読み込んでいる間は、change を変更として扱わない */
  #loadingImage = false;
  /** 保存・標準に戻す等の処理中 */
  #busy = false;
  /**
   * 保存の処理中。保存は押した時点の名前と画像で行うため、その後の変更が閉じたときに
   * 黙って失われないよう、名前の欄と編集エリアを操作できなくする
   */
  #saving = false;
  /** 開くたびに増やす(閉じた後に終わった非同期の処理を無視するため) */
  #session = 0;
  #unlistenNested: (() => void) | null = null;
  /** 処理中の保存を、閉じたときに中断する(読み込みの終わりを待っている保存を、閉じた後に反映しない) */
  #saveAbort: AbortController | null = null;
  readonly #error: HTMLParagraphElement;
  /** 保存すると超える上限(保存できなかった理由)。次に保存を押すまで表示する */
  #limitError: PaletteLimitError['kind'] | null = null;
  /**
   * パレットの画像を編集エリアに読み込めなかった(open() が失敗した)。空の編集エリアの画像で
   * 元の画像を置き換えないよう、「標準に戻す」で読み込み直すまで保存できなくする
   */
  #imageError = false;
  /** 表示中の確認の文言のキー */
  #confirmMessages: {
    text: { key: MessageKey; params?: Record<string, string> };
    ok: MessageKey;
    cancel: MessageKey;
  } | null = null;

  constructor(private readonly ctx: PaletteEditDialogContext) {
    const on = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ) => listen(ctx.signal, el, type, fn);
    const button = (cls: string) => h('button', { type: 'button', class: `btn ${cls}` });
    this.#heading = h('h2', { id: 'palette-dialog-heading' });
    this.#nameLabel = h('span', { class: 'field-label' });
    this.#name = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false' });
    this.#reset = button('');
    this.#delete = button('danger');
    this.#cancel = button('');
    this.#save = button('primary');
    this.#confirmText = h('p');
    this.#confirmOk = button('primary');
    this.#confirmCancel = button('');
    this.#confirm = h('div', { class: 'palette-confirm', role: 'alertdialog', hidden: true }, [
      this.#confirmText,
      h('div', { class: 'palette-confirm-buttons' }, [this.#confirmCancel, this.#confirmOk]),
    ]);
    this.#stage = h('div', { class: 'palette-stage' });
    this.#error = h('p', { class: 'dialog-error', role: 'alert', hidden: true });
    // フォーカスを編集画面の中で循環させるための番兵。編集エリアのエディタは別の Shadow DOM のため、
    // 中の要素を数えずに、ブラウザの Tab の順序に任せ、端に来たら反対の端へ移す
    const guard = (toStart: boolean) => {
      const el = h('span', { class: 'focus-guard', tabindex: 0 });
      on(el, 'focus', () => (toStart ? this.#first() : this.#last())?.focus());
      return el;
    };
    this.el = h(
      'div',
      {
        class: 'palette-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'palette-dialog-heading',
        hidden: true,
      },
      [
        guard(false),
        h('div', { class: 'palette-dialog-header' }, [
          this.#heading,
          h('label', { class: 'field palette-name' }, [this.#nameLabel, this.#name]),
          h('div', { class: 'palette-dialog-buttons' }, [
            this.#reset,
            this.#delete,
            this.#cancel,
            this.#save,
          ]),
          this.#error,
        ]),
        this.#confirm,
        this.#stage,
        guard(true),
      ],
    );
    on(this.#save, 'click', () => void this.#onSave());
    on(this.#cancel, 'click', () => this.cancel());
    on(this.#reset, 'click', () =>
      this.#ask({ key: 'confirmResetPalette' }, 'resetPalette', () => void this.#onReset()),
    );
    on(this.#delete, 'click', () =>
      this.#ask(
        { key: 'confirmDeletePalette', params: { name: this.#target?.name ?? '' } },
        'delete',
        () => this.#onDelete(),
      ),
    );
    on(this.#confirmCancel, 'click', () => this.#hideConfirm());
    // Esc キーはキャンセルにする。編集エリアのエディタが処理した Esc(ポップオーバー等を閉じた)は
    // 除く。パレット名の欄の Esc も扱う(エディタのショートカットの処理は、入力欄の Esc を扱わない)
    on(this.el, 'keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing || e.defaultPrevented) return;
      e.preventDefault();
      this.cancel();
    });
  }

  get isOpen(): boolean {
    return this.#target !== null;
  }

  /** item を編集する。mode が new の場合は、item を複製した新しいパレットを編集する */
  open(item: PaletteItem, mode: 'edit' | 'new'): void {
    if (this.isOpen) return;
    const { t, store } = this.ctx;
    const session = ++this.#session;
    const displayName = item.standard ? t('standardPalette') : (item.name ?? '');
    const isNew = mode === 'new';
    this.#target = {
      id: isNew ? null : item.id,
      standard: !isNew && item.standard,
      name: isNew ? t('paletteCopyName', { name: displayName }) : displayName,
    };
    this.#imageChanged = false;
    this.#drying = false;
    this.#pristineStandard = false;
    this.#busy = false;
    this.#saving = false;
    this.#loadingImage = false;
    this.#limitError = null;
    this.#imageError = false;
    this.#renderError();
    this.#name.value = this.#target.name;
    this.#name.disabled = this.#target.standard;
    this.#delete.hidden = isNew || this.#target.standard;
    this.#hideConfirm();
    this.el.hidden = false;
    this.ctx.setInert(true);
    this.#render();
    const size = item.image
      ? { width: item.image.width, height: item.image.height }
      : { width: 1, height: 1 };
    const nested = this.ctx.createNested(this.#stage, size);
    this.#nested = nested;
    const p = nested.getPaint79();
    const outer = this.ctx.paint79;
    p.setColor(outer.getColor());
    p.setLineWidth(outer.getLineWidth());
    p.setTool('pen');
    const onChange = () => {
      this.#drying = false;
      if (this.#loadingImage) return;
      this.#imageChanged = true;
      this.#pristineStandard = false;
    };
    // 水彩の change は乾いたときに発生する。ペンのストロークでは、strokeend の直後に発生する
    const onStrokeEnd = () => (this.#drying = true);
    p.on('change', onChange);
    p.on('strokeend', onStrokeEnd);
    this.#unlistenNested = () => {
      try {
        p.off('change', onChange);
        p.off('strokeend', onStrokeEnd);
      } catch {
        // 編集エリアのエディタが破棄済みの場合は、解除するものがない
      }
    };
    // 標準パレットでは名前を変えられないため、キャンセルのボタンにフォーカスを移す
    // (保存のボタンは、画像を読み込む間は無効になる)
    (this.#target.standard ? this.#cancel : this.#name).focus();
    void this.#loadImage(session, store.blobOf(item));
  }

  /** キャンセル(キャンセルのボタン、Esc キー)。変更がある場合は確認する */
  cancel(): void {
    if (!this.isOpen) return;
    if (!this.#confirm.hidden) {
      this.#hideConfirm();
      return;
    }
    this.#settleDrying();
    if (this.#dirty()) {
      this.#ask({ key: 'confirmDiscard' }, 'discard', () => this.#close(null), 'keepEditing');
    } else {
      this.#close(null);
    }
  }

  /** 一式・読み込み状態の変化に合わせる(docs/specs/editor.md の「一式の差し替え」) */
  sync(): void {
    const target = this.#target;
    if (!target) return;
    const { store } = this.ctx;
    // 読めない一式を渡された場合と、編集中のパレットが一式からなくなった場合は、破棄して閉じる。
    // id が同じでも、標準パレットかどうかが変わった場合は、なくなったものとする(名前の扱いが異なる)
    const item = target.id === null ? null : store.find(target.id);
    if (store.unreadable || (target.id !== null && item?.standard !== target.standard)) {
      this.#close(null);
      return;
    }
    this.#render();
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.#heading.textContent = t('editPaletteHeading');
    this.#nameLabel.textContent = t('paletteName');
    this.#reset.textContent = t('resetPalette');
    this.#delete.textContent = t('delete');
    this.#cancel.textContent = t('cancel');
    this.#save.textContent = t('save');
    if (this.#target?.standard) this.#name.value = t('standardPalette');
    this.#renderError();
    this.#renderConfirm();
    this.#nested?.setLocale(this.ctx.locale());
  }

  applyColorScheme(): void {
    this.#nested?.setColorScheme(this.ctx.colorScheme());
  }

  destroy(): void {
    this.#session++;
    this.#abortSave();
    this.#destroyNested();
    this.#target = null;
  }

  /** 開いている間に Tab で移る、最初と最後の項目 */
  #first(): HTMLElement | null {
    return this.#focusables()[0] ?? null;
  }

  #last(): HTMLElement | null {
    const items = this.#focusables();
    return items[items.length - 1] ?? null;
  }

  #focusables(): HTMLElement[] {
    const candidates: HTMLElement[] = this.#confirm.hidden
      ? [this.#name, this.#reset, this.#delete, this.#cancel, this.#save]
      : [this.#confirmCancel, this.#confirmOk];
    const items = candidates.filter(
      (el) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );
    // 編集エリアのエディタは、最後の項目として扱う(中の移動はブラウザに任せる)。ホスト要素は
    // フォーカスを受け取れないため、その中で Tab で移れる最後の要素に移す
    const host = this.#stage.firstElementChild;
    const last = host?.shadowRoot ? lastTabbable(host.shadowRoot) : null;
    if (this.#confirm.hidden && last) items.push(last);
    return items;
  }

  async #loadImage(session: number, blob: Promise<Blob | null>): Promise<void> {
    const nested = this.#nested;
    if (!nested) return;
    this.#busy = true;
    this.#render();
    try {
      const source = await blob;
      if (session !== this.#session || !source) return;
      this.#loadingImage = true;
      try {
        await nested.getPaint79().open(source);
      } finally {
        // 閉じて開き直した場合は、新しい編集画面の読み込み中の印を消さない
        if (session === this.#session) this.#loadingImage = false;
      }
    } catch {
      // 完成イメージは表示できても、レイヤーのピクセル数の合計が上限を超える Paint79 PNG 等は
      // 開けない。保存を無効にして、その旨を表示する
      if (session === this.#session) {
        this.#imageError = true;
        this.#renderError();
      }
    } finally {
      if (session === this.#session) {
        this.#busy = false;
        this.#render();
      }
    }
  }

  /**
   * 乾燥中の水彩のストロークを乾かす。変更の有無は change で判断するため、乾く前に保存・キャンセルすると、
   * そのストロークが変更として扱われない。書き出しは乾燥中のストロークを一気に乾かし、その時点で change を
   * 発生させる(docs/specs/brushes.md の「乾燥」)。結果は使わない
   */
  #settleDrying(): void {
    if (!this.#drying || !this.#nested) return;
    this.#drying = false;
    this.#nested
      .getPaint79()
      .exportPNG()
      .catch(() => {
        // 乾かすためだけに呼ぶため、書き出しの失敗は扱わない
      });
  }

  #dirty(): boolean {
    const target = this.#target;
    if (!target) return false;
    // 標準パレットの名前は変えられない(欄の値は UI の言語で表示しているだけで、言語を変えると変わる)
    return this.#imageChanged || (!target.standard && this.#nameValue() !== target.name);
  }

  /** 保存する名前。前後の空白を除き、空の場合は開いたときの名前 */
  #nameValue(): string {
    const name = this.#name.value.trim();
    return name === '' ? (this.#target?.name ?? '') : name;
  }

  async #onSave(): Promise<void> {
    const target = this.#target;
    const nested = this.#nested;
    if (!target || !nested || this.#busy || this.#imageError || !this.ctx.store.editable) return;
    const session = this.#session;
    const name = target.standard ? null : this.#nameValue();
    this.#limitError = null;
    this.#renderError();
    this.#settleDrying();
    if (target.id !== null && !this.#dirty()) {
      this.#close(target.id);
      return;
    }
    this.#busy = true;
    this.#saving = true;
    this.#render();
    try {
      // 画像を変えていない場合は、元のデータを保つ(undefined)。標準に戻しただけの標準パレットは
      // 未編集(null)に戻す
      const blob =
        target.id !== null && !this.#imageChanged
          ? undefined
          : target.standard && this.#pristineStandard
            ? null
            : await nested.getPaint79().exportPNG();
      if (session !== this.#session) return;
      let id: string | null;
      try {
        this.#saveAbort = new AbortController();
        id = await this.ctx.store.save(target.id, name, blob, this.#saveAbort.signal);
      } catch (e) {
        // 上限を超える場合は保存せず、編集を続けられるよう、閉じずに理由を表示する
        if (!(e instanceof PaletteLimitError)) throw e;
        if (session === this.#session) {
          this.#limitError = e.kind;
          this.#renderError();
        }
        return;
      }
      if (session !== this.#session) return;
      this.#close(id);
    } finally {
      if (session === this.#session) {
        this.#busy = false;
        this.#saving = false;
        this.#render();
      }
    }
  }

  async #onReset(): Promise<void> {
    const nested = this.#nested;
    if (!nested || this.#busy) return;
    const session = this.#session;
    this.#busy = true;
    this.#render();
    try {
      const blob = await this.ctx.store.standardBlob();
      if (session !== this.#session) return;
      this.#loadingImage = true;
      try {
        // 背景色が残っていると(Paint79 PNG のパレットで背景色を復元した場合等)、標準パレットの
        // チップの間が透明にならない。open() は普通の PNG では背景色を変えないため、先に透明にする
        const p = nested.getPaint79();
        p.setBackground(null);
        await p.open(blob);
      } finally {
        if (session === this.#session) this.#loadingImage = false;
      }
      if (session !== this.#session) return;
      this.#imageChanged = true;
      this.#pristineStandard = true;
      this.#imageError = false;
      this.#renderError();
    } catch (e) {
      // 読み込みの間に閉じた(編集エリアのエディタを破棄した)場合の失敗は、無視する。
      // 開いたままの失敗は想定していない(標準パレットの画像は 1 枚の小さな PNG)ため、報告する
      if (session === this.#session) reportError(e);
    } finally {
      if (session === this.#session) {
        this.#busy = false;
        this.#render();
        this.#reset.focus();
      }
    }
  }

  #onDelete(): void {
    const target = this.#target;
    if (!target?.id || target.standard || !this.ctx.store.editable) return;
    this.ctx.store.remove(target.id);
    // 選択は先頭(標準パレット)に移す
    this.#close(this.ctx.store.items[0]?.id ?? null);
  }

  /** 確認を表示する。ok は確定のボタンの文言、cancel は取り消しのボタンの文言 */
  #ask(
    text: { key: MessageKey; params?: Record<string, string> },
    ok: MessageKey,
    action: () => void,
    cancel: MessageKey = 'cancel',
  ): void {
    this.#confirmMessages = { text, ok, cancel };
    this.#renderConfirm();
    this.#confirm.hidden = false;
    this.#confirmOk.onclick = () => {
      this.#hideConfirm();
      action();
    };
    this.#confirmCancel.focus();
  }

  /** 表示中の確認の文言(言語を変えたときに訳し直すため、キーで持つ) */
  #renderConfirm(): void {
    const m = this.#confirmMessages;
    if (!m) return;
    const t = this.ctx.t;
    this.#confirmText.textContent = t(m.text.key, m.text.params);
    this.#confirmOk.textContent = t(m.ok);
    this.#confirmCancel.textContent = t(m.cancel);
  }

  #hideConfirm(): void {
    const wasOpen = !this.#confirm.hidden;
    this.#confirm.hidden = true;
    this.#confirmMessages = null;
    this.#confirmOk.onclick = null;
    if (wasOpen && this.isOpen) this.#cancel.focus();
  }

  #render(): void {
    this.#name.disabled = !!this.#target?.standard || this.#saving;
    // 画像の読み込み中(開いたとき、標準に戻すとき)と保存の処理中は、編集エリアを操作できなくする。
    // 読み込み中に描いた内容は読み込みで上書きされ、保存中の変更は保存されないため
    this.#stage.inert = this.#busy;
    const editable = this.ctx.store.editable && !this.#busy;
    this.#save.disabled = !editable || this.#imageError;
    this.#delete.disabled = !editable;
    this.#reset.disabled = this.#busy;
  }

  #renderError(): void {
    const kind = this.#limitError;
    this.#error.hidden = kind === null && !this.#imageError;
    this.#error.textContent =
      kind === null && this.#imageError
        ? this.ctx.t('paletteImageNotEditable')
        : kind === 'count'
          ? this.ctx.t('paletteLimit', { max: String(PALETTE_SET_MAX_PALETTES) })
          : kind === 'size'
            ? this.ctx.t('paletteSetTooLarge')
            : kind === 'image'
              ? this.ctx.t('paletteImageTooLarge', { max: String(PALETTE_IMAGE_MAX) })
              : '';
  }

  #abortSave(): void {
    this.#saveAbort?.abort();
    this.#saveAbort = null;
  }

  #destroyNested(): void {
    this.#unlistenNested?.();
    this.#unlistenNested = null;
    this.#nested?.destroy();
    this.#nested = null;
  }

  #close(id: string | null): void {
    if (!this.#target) return;
    this.#session++;
    this.#abortSave();
    this.#target = null;
    this.#hideConfirm();
    this.#destroyNested();
    this.el.hidden = true;
    this.ctx.setInert(false);
    this.ctx.closed(id);
  }
}
