// ブラシの設定のポップオーバー(DOM 依存)。仕様: docs/specs/editor.md の「ブラシの設定」
import type Paint79 from '../index.js';
import { h, listen } from './dom.js';
import {
  brushDefaults,
  brushFields,
  settingValue,
  sliderValue,
  type BrushField,
  type BrushToolName,
} from './logic.js';
import type { MessageKey } from './messages.js';

export interface BrushSettingsContext {
  paint79: Paint79;
  signal: AbortSignal;
  t: (key: MessageKey, params?: Record<string, string>) => string;
  locale: () => string;
}

interface Row {
  field: BrushField;
  slider: HTMLInputElement;
  output: HTMLOutputElement;
  label: HTMLSpanElement;
}

export class BrushSettingsPopover {
  readonly el: HTMLDivElement;
  readonly #heading: HTMLDivElement;
  readonly #fields: HTMLDivElement;
  readonly #reset: HTMLButtonElement;
  /** 表示しているブラシ。ツールがブラシに変わるたびに作り直す */
  #tool: BrushToolName | null = null;
  #rows: Row[] = [];

  constructor(private readonly ctx: BrushSettingsContext) {
    this.#heading = h('div', { class: 'field-label brush-heading', 'aria-hidden': 'true' });
    this.#fields = h('div', { class: 'brush-fields' });
    this.#reset = h('button', { type: 'button', class: 'btn brush-reset' });
    this.el = h(
      'div',
      { class: 'popup brush-popover', role: 'dialog', tabindex: -1, hidden: true },
      [this.#heading, this.#fields, this.#reset],
    );
    listen(ctx.signal, this.#reset, 'click', () => {
      if (this.#tool) ctx.paint79.setBrushSettings(this.#tool, brushDefaults(this.#tool));
    });
  }

  /** 開いたときにフォーカスを移す要素 */
  get firstSlider(): HTMLInputElement | null {
    return this.#rows[0]?.slider ?? null;
  }

  /** ブラシ tool の設定を表示する */
  show(tool: BrushToolName): void {
    if (tool !== this.#tool) this.#build(tool);
    this.render();
  }

  #build(tool: BrushToolName): void {
    // 作り直すスライダーにフォーカスがあった場合は、新しいスライダーに移す(要素ごと取り除くと、
    // フォーカスがエディタの外に出て、Esc 等のショートカットが効かなくなるため)
    const root = this.el.getRootNode() as Document | ShadowRoot;
    const focused = this.#rows.find((row) => row.slider === root.activeElement)?.field.key;
    this.#tool = tool;
    this.#rows = brushFields(tool).map((field) => {
      const slider = h('input', { type: 'range', min: field.min, max: field.max, step: 1 });
      const output = h('output', { class: 'brush-value' });
      const label = h('span');
      listen(this.ctx.signal, slider, 'input', () => {
        const value = settingValue(Number(slider.value), field.unit);
        this.ctx.paint79.setBrushSettings(tool, { [field.key]: value });
      });
      return { field, slider, output, label };
    });
    this.#fields.replaceChildren(
      ...this.#rows.map(({ slider, output, label }) =>
        h('div', { class: 'field' }, [
          // 項目名と値は、スライダーの名前・値と重複して読み上げないよう、支援技術からは隠す
          h('span', { class: 'field-label', 'aria-hidden': 'true' }, [label, output]),
          slider,
        ]),
      ),
    );
    this.applyLocale();
    if (focused !== undefined) {
      const row = this.#rows.find((r) => r.field.key === focused) ?? this.#rows[0];
      row?.slider.focus();
    }
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.el.setAttribute('aria-label', t('brushSettings'));
    this.#reset.textContent = t('resetBrush');
    if (!this.#tool) return;
    this.#heading.textContent = t(this.#tool);
    for (const { field, slider, label } of this.#rows) {
      label.textContent = t(field.label);
      slider.setAttribute('aria-label', t(field.label));
    }
    this.render();
  }

  /** 値の表示を、Paint79 の設定に合わせる */
  render(): void {
    if (!this.#tool) return;
    const settings: Record<string, number> = { ...this.ctx.paint79.getBrushSettings(this.#tool) };
    const percent = new Intl.NumberFormat(this.ctx.locale(), { style: 'percent' });
    const number = new Intl.NumberFormat(this.ctx.locale());
    for (const { field, slider, output } of this.#rows) {
      const n = sliderValue(settings[field.key] ?? 0, field.unit);
      // 操作中のスライダーの値を書き換えないよう、値が異なる場合だけ設定する
      if (slider.value !== String(n)) slider.value = String(n);
      output.textContent =
        field.unit === 'percent' ? percent.format(n / 100) : `${number.format(n)}px`;
      // 値の読み上げにも、表示と同じ書式を使う
      slider.setAttribute('aria-valuetext', output.textContent);
    }
  }
}
