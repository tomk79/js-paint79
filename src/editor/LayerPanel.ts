// レイヤーパネル(DOM 依存)。仕様: docs/specs/editor.md の「レイヤーパネル」
import { BLEND_MODES } from '../format/paint79-chunk.js';
import type Paint79 from '../index.js';
import { find, h, icon, ICONS } from './dom.js';
import { layerActions, opacityToPercent, percentToOpacity } from './logic.js';
import type { MessageKey } from './messages.js';

export interface LayerPanelContext {
  paint79: Paint79;
  t: (key: MessageKey, params?: Record<string, string>) => string;
}

type ActionName = 'add' | 'duplicate' | 'remove' | 'mergeDown' | 'moveUp' | 'moveDown';

const ACTIONS: [ActionName, MessageKey, string][] = [
  ['add', 'addLayer', ICONS.add],
  ['duplicate', 'duplicateLayer', ICONS.duplicate],
  ['remove', 'removeLayer', ICONS.remove],
  ['mergeDown', 'mergeDown', ICONS.mergeDown],
  ['moveUp', 'moveUp', ICONS.moveUp],
  ['moveDown', 'moveDown', ICONS.moveDown],
];

export class LayerPanel {
  readonly el: HTMLElement;
  readonly closeButton: HTMLButtonElement;
  readonly #heading: HTMLHeadingElement;
  readonly #list: HTMLUListElement;
  readonly #actions = new Map<ActionName, HTMLButtonElement>();
  readonly #rename: HTMLButtonElement;
  readonly #lock: HTMLButtonElement;
  readonly #opacity: HTMLInputElement;
  readonly #opacityOutput: HTMLOutputElement;
  readonly #blend: HTMLSelectElement;
  readonly #renameForm: HTMLFormElement;
  readonly #renameInput: HTMLInputElement;
  /** 名前を変更しているレイヤーの ID */
  #renaming: string | null = null;

  constructor(private readonly ctx: LayerPanelContext) {
    const p = () => ctx.paint79;
    const iconButton = (cls: string, d: string) =>
      h('button', { type: 'button', class: `btn icon-only ${cls}` }, [icon(d)]);

    this.#heading = h('h2', { id: 'layer-panel-heading' });
    this.closeButton = iconButton('close compact-only', ICONS.close);
    this.#list = h('ul', { class: 'layer-list' });

    const actionBar = h('div', { class: 'layer-actions' });
    for (const [name, , d] of ACTIONS) {
      const button = iconButton(name, d);
      button.addEventListener('click', () => this.#runAction(name));
      this.#actions.set(name, button);
      actionBar.append(button);
    }
    this.#rename = iconButton('rename', ICONS.rename);
    this.#rename.addEventListener('click', () => this.#openRename());
    this.#lock = iconButton('lock', ICONS.lock);
    this.#lock.addEventListener('click', () => {
      const id = p().getActiveLayerId();
      p().setLayerProperties(id, { locked: !p().getLayer(id)!.locked });
    });
    actionBar.append(this.#rename, this.#lock);

    this.#opacity = h('input', { type: 'range', min: 0, max: 100, step: 1 });
    this.#opacityOutput = h('output');
    // ドラッグ中は表示だけを更新し、確定したときに 1 回だけ反映する(1 回の操作で多数の履歴を残さないため)
    this.#opacity.addEventListener('input', () => {
      this.#opacityOutput.textContent = `${this.#opacity.value}%`;
    });
    this.#opacity.addEventListener('change', () => {
      p().setLayerProperties(p().getActiveLayerId(), {
        opacity: percentToOpacity(Number(this.#opacity.value)),
      });
    });
    this.#blend = h(
      'select',
      {},
      BLEND_MODES.map((mode) => h('option', { value: mode })),
    );
    this.#blend.addEventListener('change', () => {
      const blendMode = BLEND_MODES.find((m) => m === this.#blend.value);
      if (blendMode) p().setLayerProperties(p().getActiveLayerId(), { blendMode });
    });
    const props = h('div', { class: 'layer-props' }, [
      h('div', { class: 'field' }, [
        h('span', { class: 'field-label', 'aria-hidden': 'true' }, [
          h('span', { class: 'opacity-label' }),
          this.#opacityOutput,
        ]),
        this.#opacity,
      ]),
      h('div', { class: 'field' }, [
        h('span', { class: 'field-label blend-label', 'aria-hidden': 'true' }),
        this.#blend,
      ]),
    ]);

    this.#renameInput = h('input', { type: 'text', autocomplete: 'off' });
    this.#renameForm = h('form', { class: 'rename-form', hidden: true }, [
      this.#renameInput,
      h('div', { class: 'rename-buttons' }, [
        h('button', { type: 'button', class: 'btn cancel' }),
        h('button', { type: 'submit', class: 'btn primary ok' }),
      ]),
    ]);
    this.#renameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.#closeRename(true);
    });
    find(this.#renameForm, '.cancel').addEventListener('click', () => this.#closeRename(false));
    this.#renameInput.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      // 名前の変更だけを取り消し、パネルは閉じない
      e.stopPropagation();
      this.#closeRename(false);
    });

    this.el = h(
      'section',
      {
        class: 'panel',
        'aria-labelledby': 'layer-panel-heading',
        id: 'layer-panel',
        tabindex: -1,
      },
      [
        h('div', { class: 'panel-header' }, [this.#heading, this.closeButton]),
        this.#list,
        actionBar,
        this.#renameForm,
        props,
      ],
    );
  }

  /** フォーカスを移せる要素(表示されているもの) */
  focusables(): HTMLElement[] {
    return [...this.el.querySelectorAll<HTMLElement>('button, input, select, [tabindex]')].filter(
      (el) => !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );
  }

  /** パネルを開いたときにフォーカスを移す要素。アクティブレイヤーの項目を優先する */
  firstFocusable(): HTMLElement | null {
    return (
      this.#list.querySelector<HTMLElement>('[aria-current="true"]') ?? this.focusables()[0] ?? null
    );
  }

  applyLocale(): void {
    const t = this.ctx.t;
    this.#heading.textContent = t('layers');
    const label = (el: HTMLElement, key: MessageKey) => {
      el.setAttribute('aria-label', t(key));
      el.title = t(key);
    };
    label(this.closeButton, 'close');
    for (const [name, key] of ACTIONS) label(this.#actions.get(name)!, key);
    label(this.#rename, 'rename');
    label(this.#lock, 'lock');
    this.#opacity.setAttribute('aria-label', t('opacity'));
    find(this.el, '.opacity-label').textContent = t('opacity');
    this.#blend.setAttribute('aria-label', t('blendMode'));
    find(this.el, '.blend-label').textContent = t('blendMode');
    for (const option of this.#blend.options) {
      option.textContent = t(`blend.${option.value}` as MessageKey);
    }
    this.#renameInput.setAttribute('aria-label', t('layerName'));
    find(this.#renameForm, '.ok').textContent = t('ok');
    find(this.#renameForm, '.cancel').textContent = t('cancel');
    this.render();
  }

  /** 一覧と操作の表示を、Paint79 の状態に合わせる */
  render(): void {
    const p = this.ctx.paint79;
    const t = this.ctx.t;
    const layers = p.getLayers();
    const activeId = p.getActiveLayerId();
    const readOnly = p.isReadOnly();
    const can = layerActions(layers, activeId, readOnly);

    // 組み立て直しても、フォーカスのあった項目にフォーカスを戻す
    const focused = (this.el.getRootNode() as ShadowRoot | Document).activeElement;
    const focusKey =
      focused instanceof HTMLElement && this.#list.contains(focused)
        ? `${focused.dataset.layerId}:${focused.dataset.part}`
        : null;

    this.#list.replaceChildren(
      ...[...layers].reverse().map((layer) => {
        const active = layer.id === activeId;
        const visible = h('input', {
          type: 'checkbox',
          'aria-label': t('showLayer', { name: layer.name }),
          'data-layer-id': layer.id,
          'data-part': 'visible',
          disabled: !can.edit,
        });
        visible.checked = layer.visible;
        visible.addEventListener('change', () =>
          p.setLayerProperties(layer.id, { visible: visible.checked }),
        );
        const select = h(
          'button',
          {
            type: 'button',
            class: 'btn select',
            'aria-current': active ? 'true' : null,
            'data-layer-id': layer.id,
            'data-part': 'select',
          },
          [h('span', {}, [layer.name])],
        );
        select.addEventListener('click', () => p.setActiveLayer(layer.id));
        return h('li', { class: 'layer', 'data-active': active }, [
          // 44 x 44 の範囲全体を押せるよう、ラベルで包む
          h('label', { class: 'visible' }, [visible]),
          select,
          layer.locked
            ? h('span', { class: 'locked', role: 'img', 'aria-label': t('lock') }, [
                icon(ICONS.lock),
              ])
            : '',
        ]);
      }),
    );
    if (focusKey) {
      const [id, part] = focusKey.split(':');
      this.#list
        .querySelector<HTMLElement>(`[data-layer-id="${CSS.escape(id!)}"][data-part="${part}"]`)
        ?.focus();
    }

    for (const [name] of ACTIONS) this.#actions.get(name)!.disabled = !can[name];
    this.#rename.disabled = !can.edit;
    this.#lock.disabled = !can.edit;
    this.#opacity.disabled = !can.edit;
    this.#blend.disabled = !can.edit;

    const active = layers.find((l) => l.id === activeId)!;
    this.#lock.setAttribute('aria-pressed', String(active.locked));
    const percent = String(opacityToPercent(active.opacity));
    this.#opacity.value = percent;
    this.#opacityOutput.textContent = `${percent}%`;
    this.#blend.value = active.blendMode;
    if (this.#renaming !== null && (readOnly || !p.getLayer(this.#renaming))) {
      this.#closeRename(false);
    }
  }

  #runAction(name: ActionName): void {
    const p = this.ctx.paint79;
    const id = p.getActiveLayerId();
    const index = p.getLayers().findIndex((l) => l.id === id);
    switch (name) {
      case 'add':
        p.setActiveLayer(p.addLayer());
        break;
      case 'duplicate':
        p.setActiveLayer(p.duplicateLayer(id));
        break;
      case 'remove':
        p.removeLayer(id);
        break;
      case 'mergeDown':
        p.mergeDown(id);
        break;
      case 'moveUp':
        p.moveLayer(id, index + 1);
        break;
      case 'moveDown':
        p.moveLayer(id, index - 1);
        break;
    }
  }

  #openRename(): void {
    const p = this.ctx.paint79;
    this.#renaming = p.getActiveLayerId();
    this.#renameInput.value = p.getLayer(this.#renaming)!.name;
    this.#renameForm.hidden = false;
    this.#renameInput.focus();
    this.#renameInput.select();
  }

  #closeRename(apply: boolean): void {
    const id = this.#renaming;
    if (id === null) return;
    this.#renaming = null;
    this.#renameForm.hidden = true;
    const name = this.#renameInput.value.trim();
    const p = this.ctx.paint79;
    // 空の名前は適用せず、元の名前を維持する
    if (apply && name !== '' && p.getLayer(id)) p.setLayerProperties(id, { name });
    this.#rename.focus();
  }
}
