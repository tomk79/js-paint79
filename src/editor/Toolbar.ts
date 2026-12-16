// ツールバー(DOM 依存)。仕様: docs/specs/editor.md の「ツールバー」
import type Paint79 from '../index.js';
import { BrushSettingsPopover } from './BrushSettingsPopover.js';
import { find, h, icon, ICONS, listen } from './dom.js';
import {
  DRAWING_TOOLS,
  displayLineWidth,
  isBrushTool,
  isDrawingTool,
  isSelectionTool,
  LINE_WIDTH_MAX,
  LINE_WIDTH_MIN,
  nextToolbarIndex,
  SELECTION_MENU_ITEMS,
  SELECTION_TOOLS,
  type DrawingTool,
  type SelectionMenuItem,
  type SelectionToolName,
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
  /** 色を #rrggbb にする(表示用) */
  hex: (color: string) => string;
  /** UI の言語(ブラシの設定の値の書式に使う) */
  locale: () => string;
  /** 選択範囲のメニューの項目を実行する(クリップボードはエディタが管理する) */
  selectionAction: (item: SelectionMenuItem) => void;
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
  /** 描画ツール(ペン・鉛筆・Gペン・水彩)のボタン。標準レイアウトで表示する */
  readonly #drawingTools: Map<DrawingTool, HTMLButtonElement>;
  /** コンパクトレイアウトの「描画ツール」のボタンと、ツールを選ぶポップオーバー */
  readonly #drawing: HTMLButtonElement;
  readonly drawingPopover: HTMLDivElement;
  readonly #drawingItems: Map<DrawingTool, HTMLButtonElement>;
  readonly #drawingBrushSettings: HTMLButtonElement;
  /** 最後に選んでいた描画ツール。ツールが描画ツール以外の間、「描画ツール」のボタンに表示する */
  #lastDrawingTool: DrawingTool = 'pen';
  /** 標準レイアウトの「ブラシの設定」のボタンと、そのポップオーバー */
  readonly #brushSettings: HTMLButtonElement;
  readonly brushPopover: BrushSettingsPopover;
  readonly #eraser: HTMLButtonElement;
  readonly #eyedropper: HTMLButtonElement;
  /** 選択ツール(矩形選択・投げ縄・移動)のボタン。標準レイアウトで表示する */
  readonly #selectionTools: Map<SelectionToolName, HTMLButtonElement>;
  /** コンパクトレイアウトの「選択ツール」のボタンと、ツールを選ぶポップオーバー */
  readonly #selectionTool: HTMLButtonElement;
  readonly selectionToolPopover: HTMLDivElement;
  readonly #selectionToolItems: Map<SelectionToolName, HTMLButtonElement>;
  /** 最後に選んでいた選択ツール。ツールが選択ツール以外の間、「選択ツール」のボタンに表示する */
  #lastSelectionTool: SelectionToolName = 'marquee';
  /** 標準レイアウトの「選択範囲」のボタンと、そのメニュー */
  readonly #selectionButton: HTMLButtonElement;
  readonly selectionMenu: HTMLDivElement;
  readonly #selectionMenuItems: Map<SelectionMenuItem, HTMLButtonElement>;
  /** コンパクトレイアウトの「その他」メニューに置く、選択範囲のメニューの項目 */
  readonly #moreSelectionItems: Map<SelectionMenuItem, HTMLButtonElement>;
  /** 描画色。押すとパレットのポップオーバーを開く(開閉はエディタが行う) */
  readonly colorButton: HTMLButtonElement;
  readonly #swatch: HTMLSpanElement;
  readonly #widthButton: HTMLButtonElement;
  readonly #widthValue: HTMLSpanElement;
  readonly #widthSlider: HTMLInputElement;
  readonly #widthOutput: HTMLOutputElement;
  readonly #undo: HTMLButtonElement;
  readonly #redo: HTMLButtonElement;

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

    this.#drawingTools = new Map(
      DRAWING_TOOLS.map((tool) => [tool, iconButton(`${tool} standard-only`, ICONS[tool])]),
    );
    this.#drawing = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only drawing compact-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [icon(ICONS.pen)],
    );
    this.#drawingItems = new Map(
      DRAWING_TOOLS.map((tool) => [
        tool,
        h('button', { type: 'button', class: 'btn' }, [icon(ICONS[tool]), h('span')]),
      ]),
    );
    this.#drawingBrushSettings = h(
      'button',
      { type: 'button', class: 'btn', 'aria-haspopup': 'dialog' },
      [icon(ICONS.brushSettings), h('span')],
    );
    this.drawingPopover = h(
      'div',
      { class: 'popup menu', role: 'dialog', tabindex: -1, hidden: true },
      [...this.#drawingItems.values(), this.#drawingBrushSettings],
    );
    this.#brushSettings = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only brush-settings standard-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [icon(ICONS.brushSettings)],
    );
    this.brushPopover = new BrushSettingsPopover(ctx);
    this.#eraser = iconButton('eraser', ICONS.eraser);
    this.#eyedropper = iconButton('eyedropper', ICONS.eyedropper);
    this.#selectionTools = new Map(
      SELECTION_TOOLS.map((tool) => [tool, iconButton(`${tool} standard-only`, ICONS[tool])]),
    );
    this.#selectionTool = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only selection-tool compact-only',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [icon(ICONS.marquee)],
    );
    this.#selectionToolItems = new Map(
      SELECTION_TOOLS.map((tool) => [
        tool,
        h('button', { type: 'button', class: 'btn' }, [icon(ICONS[tool]), h('span')]),
      ]),
    );
    this.selectionToolPopover = h(
      'div',
      { class: 'popup menu', role: 'dialog', tabindex: -1, hidden: true },
      [...this.#selectionToolItems.values()],
    );
    this.#selectionButton = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only selection standard-only',
        'aria-haspopup': 'menu',
        'aria-expanded': 'false',
      },
      [icon(ICONS.selection)],
    );
    // 選択範囲のメニューの項目。標準レイアウトのメニューと「その他」メニューに、それぞれ作る
    const selectionItems = () =>
      new Map(
        SELECTION_MENU_ITEMS.map((item) => [
          item,
          h('button', { type: 'button', class: 'btn', role: 'menuitem' }, [
            icon(ICONS[item]),
            h('span'),
          ]),
        ]),
      );
    this.#selectionMenuItems = selectionItems();
    this.#moreSelectionItems = selectionItems();
    this.selectionMenu = h(
      'div',
      { class: 'popup menu selection-menu', role: 'menu', tabindex: -1, hidden: true },
      [...this.#selectionMenuItems.values()],
    );
    this.#swatch = h('span', { class: 'swatch', 'aria-hidden': 'true' });
    this.colorButton = h(
      'button',
      {
        type: 'button',
        class: 'btn icon-only color',
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      },
      [this.#swatch],
    );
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
      ...this.#moreSelectionItems.values(),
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
      this.#drawing,
      ...this.#drawingTools.values(),
      this.#eraser,
      this.#eyedropper,
      ...this.#selectionTools.values(),
      this.#selectionTool,
      this.#selectionButton,
      this.colorButton,
      this.#widthButton,
      this.#brushSettings,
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

    for (const [tool, el] of this.#drawingTools) on(el, 'click', () => p().setTool(tool));
    on(this.#drawing, 'click', () =>
      ctx.popups.toggle(this.drawingPopover, this.#drawing, {
        focus: this.#drawingItems.get(this.#lastDrawingTool) ?? null,
      }),
    );
    for (const [tool, el] of this.#drawingItems) {
      on(el, 'click', () => {
        p().setTool(tool);
        ctx.popups.close();
      });
    }
    on(this.#brushSettings, 'click', () => this.#toggleBrushSettings(this.#brushSettings));
    on(this.#drawingBrushSettings, 'click', () => {
      // ポップオーバーを閉じて「描画ツール」のボタンにフォーカスを戻してから開く。
      // ブラシの設定を閉じたときに、(非表示になった)ポップオーバーの項目ではなく、
      // 「描画ツール」のボタンにフォーカスを戻すため(画像サイズのメニュー項目と同じ)
      ctx.popups.close();
      this.#toggleBrushSettings(this.#drawing);
    });
    for (const [tool, el] of this.#selectionTools) on(el, 'click', () => p().setTool(tool));
    on(this.#selectionTool, 'click', () =>
      ctx.popups.toggle(this.selectionToolPopover, this.#selectionTool, {
        focus: this.#selectionToolItems.get(this.#lastSelectionTool) ?? null,
      }),
    );
    for (const [tool, el] of this.#selectionToolItems) {
      on(el, 'click', () => {
        p().setTool(tool);
        ctx.popups.close();
      });
    }
    on(this.#selectionButton, 'click', () =>
      ctx.popups.toggle(this.selectionMenu, this.#selectionButton, {
        focus: this.#selectionMenuItems.get('selectAll') ?? null,
      }),
    );
    // メニューを閉じて(フォーカスを開いたボタンに戻して)から実行する
    for (const items of [this.#selectionMenuItems, this.#moreSelectionItems]) {
      for (const [item, el] of items) {
        on(el, 'click', () => {
          ctx.popups.close();
          ctx.selectionAction(item);
        });
      }
    }
    on(this.#eraser, 'click', () => p().setTool('eraser'));
    on(this.#eyedropper, 'click', () => p().setTool('eyedropper'));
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
    for (const [tool, el] of this.#drawingTools) label(el, tool);
    label(this.#drawing, 'drawingTools');
    this.drawingPopover.setAttribute('aria-label', t('drawingTools'));
    for (const [tool, el] of this.#drawingItems) find(el, 'span').textContent = t(tool);
    find(this.#drawingBrushSettings, 'span').textContent = t('brushSettings');
    label(this.#brushSettings, 'brushSettings');
    this.brushPopover.applyLocale();
    label(this.#eraser, 'eraser');
    label(this.#eyedropper, 'eyedropper');
    for (const [tool, el] of this.#selectionTools) label(el, tool);
    label(this.#selectionTool, 'selectionTools');
    this.selectionToolPopover.setAttribute('aria-label', t('selectionTools'));
    for (const [tool, el] of this.#selectionToolItems) find(el, 'span').textContent = t(tool);
    label(this.#selectionButton, 'selection');
    this.selectionMenu.setAttribute('aria-label', t('selection'));
    for (const items of [this.#selectionMenuItems, this.#moreSelectionItems]) {
      for (const [item, el] of items) find(el, 'span').textContent = t(item);
    }
    label(this.colorButton, 'color');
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
    for (const [name, el] of this.#drawingTools)
      el.setAttribute('aria-pressed', String(tool === name));
    for (const [name, el] of this.#drawingItems)
      el.setAttribute('aria-pressed', String(tool === name));
    if (isDrawingTool(tool)) this.#lastDrawingTool = tool;
    this.#drawing.setAttribute('aria-pressed', String(isDrawingTool(tool)));
    find(this.#drawing, 'path').setAttribute('d', ICONS[this.#lastDrawingTool]);
    const brush = isBrushTool(tool);
    this.#brushSettings.disabled = !brush;
    this.#drawingBrushSettings.disabled = !brush;
    // 開いている間にツールが変わった場合は、別のブラシならその設定に切り替え、ブラシ以外なら閉じる
    if (this.ctx.popups.isOpen(this.brushPopover.el)) {
      if (brush) this.brushPopover.show(tool);
      else this.#closeBrushSettings();
    }
    this.#eraser.setAttribute('aria-pressed', String(tool === 'eraser'));
    this.#eyedropper.setAttribute('aria-pressed', String(tool === 'eyedropper'));
    for (const [name, el] of this.#selectionTools)
      el.setAttribute('aria-pressed', String(tool === name));
    for (const [name, el] of this.#selectionToolItems)
      el.setAttribute('aria-pressed', String(tool === name));
    if (isSelectionTool(tool)) this.#lastSelectionTool = tool;
    this.#selectionTool.setAttribute('aria-pressed', String(isSelectionTool(tool)));
    find(this.#selectionTool, 'path').setAttribute('d', ICONS[this.#lastSelectionTool]);
    this.#swatch.style.background = this.ctx.hex(p.getColor());
    const width = String(displayLineWidth(p.getLineWidth()));
    this.#widthValue.textContent = width;
    this.#widthOutput.textContent = width;
    // 操作中のスライダーの値を書き換えないよう、値が異なる場合だけ設定する
    if (this.#widthSlider.value !== width) this.#widthSlider.value = width;
    // Tab で止まる項目(ブラシの設定)が無効になった場合は、別の項目に移す
    this.updateRoving();
  }

  /**
   * ツールがブラシ以外に変わったときに、ブラシの設定のポップオーバーを閉じる。フォーカスは開く前の
   * 要素に戻すが、それが無効になった「ブラシの設定」のボタンの場合は、フォーカスを受け取れず
   * エディタの外に出てしまうため、ツールバーの Tab で止まる項目に移す
   */
  #closeBrushSettings(): void {
    const root = this.el.getRootNode() as Document | ShadowRoot;
    const hadFocus = this.brushPopover.el.contains(root.activeElement);
    this.ctx.popups.close();
    const active = root.activeElement;
    if (
      !hadFocus ||
      (active instanceof HTMLElement && this.el.contains(active) && !active.matches(':disabled'))
    ) {
      return;
    }
    this.updateRoving();
    this.el.querySelector<HTMLElement>('[data-roving]')?.focus();
  }

  /** ブラシの設定のポップオーバーを開閉する。trigger は開いた項目 */
  #toggleBrushSettings(trigger: HTMLElement): void {
    const tool = this.ctx.paint79.getTool();
    if (!isBrushTool(tool)) return;
    this.brushPopover.show(tool);
    this.ctx.popups.toggle(this.brushPopover.el, trigger, {
      focus: this.brushPopover.firstSlider,
    });
  }

  /** ブラシの設定の表示を、Paint79 の設定に合わせる */
  renderBrush(): void {
    this.brushPopover.render();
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

  /** 選択範囲のメニューの項目の有効・無効を反映する */
  renderSelection(state: Record<SelectionMenuItem, boolean>): void {
    const root = this.el.getRootNode() as Document | ShadowRoot;
    for (const items of [this.#selectionMenuItems, this.#moreSelectionItems]) {
      // フォーカスのある項目を無効にすると、フォーカスがエディタの外に出て、Esc 等が効かなくなる
      // (renderZoom() と同じ)。有効になる項目を先に有効にし、そこへフォーカスを移してから、無効にする
      for (const [item, el] of items) if (state[item]) el.disabled = false;
      const active = [...items].find(([item, el]) => !state[item] && el === root.activeElement);
      if (active) {
        const next = [...items].find(([item]) => state[item]);
        // 有効な項目がなければ、メニュー(tabindex="-1")に移す
        (next?.[1] ?? active[1].parentElement)?.focus();
      }
      for (const [item, el] of items) el.disabled = !state[item];
    }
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
}
