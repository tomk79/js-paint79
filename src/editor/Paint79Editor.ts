// Paint79Editor の公開クラス。Paint79 の公開 API だけを使って、標準の UI を組み合わせる。
// 仕様: docs/specs/editor.md
// Paint79 は ../index.js から読み込む。ビルドの際に、ES Modules 版のエディタが dist/paint79.mjs を
// そのまま共有できるようにするため(Paint79.js を直接読み込むと、本体が別のチャンクに分けられる)
import Paint79 from '../index.js';
import { isRtlLocale, validateLocale, type Locale } from '../model/locale.js';
import type { Paint79Options } from '../model/options.js';
import { h } from './dom.js';
import { LayerPanel } from './LayerPanel.js';
import { message, type MessageKey } from './messages.js';
import {
  decideShortcut,
  fitScale,
  layoutMode,
  validateColorScheme,
  type ColorScheme,
  type LayoutMode,
} from './logic.js';
import { PopupController } from './popup.js';
import { createStyleSheet } from './styles.js';
import { Toolbar } from './Toolbar.js';

export type { ColorScheme } from './logic.js';

export interface Paint79EditorOptions extends Paint79Options {
  colorScheme?: ColorScheme;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** macOS(および iOS / iPadOS)では、ショートカットの Mod を Cmd とする */
function isMacPlatform(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

/** テキストの入力欄では、文字の入力を優先してショートカットとして扱わない */
function isTextField(el: EventTarget | undefined): boolean {
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement) {
    return !['button', 'checkbox', 'color', 'radio', 'range', 'submit', 'reset'].includes(el.type);
  }
  return el instanceof HTMLElement && el.isContentEditable;
}

/** ブラウザの言語設定。取得できない場合は en とする */
function browserLocale(): Locale {
  const lang = typeof navigator !== 'undefined' ? navigator.language : '';
  return lang && lang.trim() ? validateLocale(lang) : 'en';
}

export default class Paint79Editor {
  readonly #host: HTMLElement;
  readonly #root: HTMLDivElement;
  readonly #area: HTMLDivElement;
  readonly #stage: HTMLDivElement;
  readonly #resizeObserver: ResizeObserver;
  #layout: LayoutMode = 'standard';
  readonly #paint79: Paint79;
  readonly #popups: PopupController;
  readonly #toolbar: Toolbar;
  readonly #panel: LayerPanel;
  /** 登録したイベントリスナー(内部の Paint79 と DOM)の解除 */
  readonly #unbind: (() => void)[] = [];
  /** UI の部品が登録したイベントリスナーを、destroy() でまとめて解除する */
  readonly #abort = new AbortController();
  #locale: Locale;
  #colorScheme: ColorScheme;
  #destroyed = false;

  constructor(container: HTMLElement, options?: Paint79EditorOptions) {
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('container には HTMLElement を指定してください');
    }
    if (options === undefined || options === null) options = {};
    if (!isRecord(options)) throw new TypeError('options にはオブジェクトを指定してください');
    // 各値の検証は、validateColorScheme / validateLocale と Paint79 のコンストラクタが行う
    const { colorScheme, ...paintOptions } = options as Paint79EditorOptions;
    this.#colorScheme = colorScheme === undefined ? 'auto' : validateColorScheme(colorScheme);
    this.#locale =
      paintOptions.locale === undefined ? browserLocale() : validateLocale(paintOptions.locale);

    this.#host = document.createElement('paint79-editor');
    const shadow = this.#host.attachShadow({ mode: 'open' });
    shadow.adoptedStyleSheets = [createStyleSheet()];
    const stage = h('div', { class: 'stage' });
    this.#stage = stage;
    this.#area = h('div', { class: 'area', role: 'group', tabindex: 0 }, [stage]);
    const editor = h('div', { class: 'editor' }, [this.#area]);
    this.#root = h('div', { class: 'root' }, [editor]);
    shadow.appendChild(this.#root);
    this.#popups = new PopupController(this.#root, shadow);
    // UI の部品は、Paint79 を作る前に組み立てる(描画エリアの大きさを、配置した後の大きさにするため)。
    // 部品は、操作されたときと描画するときに、作成済みの Paint79 を参照する
    const paint79 = () => this.#paint79;
    const ctx = {
      get paint79() {
        return paint79();
      },
      popups: this.#popups,
      signal: this.#abort.signal,
      t: this.#t,
    };
    this.#toolbar = new Toolbar(ctx);
    this.#panel = new LayerPanel(ctx);
    editor.prepend(this.#toolbar.el);
    editor.append(this.#panel.el);
    this.#root.append(this.#toolbar.widthPopover, this.#toolbar.moreMenu);
    this.#applyColorScheme();
    container.appendChild(this.#host);

    try {
      this.#paint79 = new Paint79(stage, {
        ...paintOptions,
        // 描画エリアの大きさは、エディタを DOM に追加した後でなければ求められない。
        // 省略された場合(undefined)だけ補い、null 等の不正な値は Paint79 の検証に任せる
        width:
          paintOptions.width === undefined ? this.#area.clientWidth || 300 : paintOptions.width,
        height:
          paintOptions.height === undefined ? this.#area.clientHeight || 150 : paintOptions.height,
        locale: this.#locale,
      });
    } catch (e) {
      this.#host.remove();
      throw e;
    }

    this.#applyLocale();
    this.#bind();
    this.#renderAll();
    this.#updateLayout();
    this.#fit();
    // 描画エリアの大きさが変わったとき(レイアウトの切り替えを含む)に、配置を計算し直す
    this.#resizeObserver = new ResizeObserver(() => {
      this.#updateLayout();
      this.#fit();
      this.#popups.reposition();
    });
    this.#resizeObserver.observe(this.#root);
    this.#resizeObserver.observe(this.#area);
  }

  getPaint79(): Paint79 {
    this.#alive();
    return this.#paint79;
  }

  setLocale(locale: string): void {
    this.#alive();
    this.#locale = validateLocale(locale);
    this.#paint79.setLocale(this.#locale);
    this.#applyLocale();
  }

  getLocale(): Locale {
    this.#alive();
    return this.#locale;
  }

  setColorScheme(scheme: ColorScheme): void {
    this.#alive();
    this.#colorScheme = validateColorScheme(scheme, 'scheme');
    this.#applyColorScheme();
  }

  getColorScheme(): ColorScheme {
    this.#alive();
    return this.#colorScheme;
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#unbind.forEach((fn) => fn());
    this.#unbind.length = 0;
    this.#abort.abort();
    this.#resizeObserver.disconnect();
    try {
      this.#paint79.destroy();
    } catch {
      // 利用者が内部の Paint79 を直接 destroy() していた場合も、エディタは破棄する(docs/specs/editor.md)
    }
    this.#host.remove();
  }

  readonly #t = (key: MessageKey, params?: Record<string, string>): string =>
    message(this.#locale, key, params);

  #bind(): void {
    const p = this.#paint79;
    const on = <K extends Parameters<Paint79['on']>[0]>(name: K, fn: () => void) => {
      p.on(name, fn);
      this.#unbind.push(() => {
        try {
          p.off(name, fn);
        } catch {
          // 内部の Paint79 が直接 destroy() されていた場合は、解除するものがない
        }
      });
    };
    on('toolchange', () => this.#toolbar.renderTool());
    on('historychange', () => this.#renderHistory());
    on('layerchange', () => this.#panel.render());
    on('readonlychange', () => this.#renderAll());
    // resize() や open() でキャンバスサイズが変わった場合に、表示倍率を計算し直す
    on('change', () => this.#fit());

    const listen = <K extends keyof HTMLElementEventMap>(
      el: HTMLElement,
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      capture = false,
    ) => {
      el.addEventListener(type, fn, capture);
      this.#unbind.push(() => el.removeEventListener(type, fn, capture));
    };
    // 開いているポップオーバー等の外を押したら閉じる。描画エリアを押した場合はストロークを開始させない
    listen(
      this.#root,
      'pointerdown',
      (e) => {
        const target = e.composedPath()[0];
        if (!(target instanceof Node)) return;
        if (this.#popups.handlePointerDown(target, this.#area)) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true,
    );
    // エディタの外を押した場合も閉じる(押した先へのフォーカスの移動は、ブラウザの既定の動作に任せる)。
    // エディタが利用者の閉じた Shadow DOM の中にある場合、document の側の composedPath() には
    // エディタが現れず、エディタの中の押下と区別できない。そのため、エディタを含むツリーの根
    // (Shadow Root、最後は document)ごとに、その根の中でエディタを含む要素を経由しない押下を外とみなす
    let inner: Node = this.#host;
    for (;;) {
      const root = inner.getRootNode();
      const boundary = inner;
      const onOutsidePointerDown = (e: Event) => {
        if (!e.composedPath().includes(boundary)) this.#popups.close();
      };
      root.addEventListener('pointerdown', onOutsidePointerDown, true);
      this.#unbind.push(() => root.removeEventListener('pointerdown', onOutsidePointerDown, true));
      if (!(root instanceof ShadowRoot)) break;
      inner = root.host;
    }
    // 描画エリアを押したら、描画エリアにフォーカスを移す(Paint79 が既定の動作を抑止するため)
    listen(this.#area, 'pointerdown', () => this.#area.focus({ preventScroll: true }));
    listen(this.#root, 'keydown', (e) => this.#onKeyDown(e));
    listen(this.#toolbar.layersButton, 'click', () =>
      this.#popups.toggle(this.#panel.el, this.#toolbar.layersButton, {
        anchored: false,
        focus: this.#panel.firstFocusable(),
      }),
    );
    listen(this.#panel.closeButton, 'click', () => this.#popups.close());
  }

  #onKeyDown(e: KeyboardEvent): void {
    const action = decideShortcut(
      {
        key: e.key,
        code: e.code,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        isComposing: e.isComposing,
        inTextField: isTextField(e.composedPath()[0]),
      },
      isMacPlatform(),
    );
    if (action === 'escape') {
      if (!this.#popups.current) return;
      e.preventDefault();
      this.#popups.close();
      return;
    }
    if (action !== null) {
      e.preventDefault();
      const p = this.#paint79;
      const readOnly = p.isReadOnly();
      if (action === 'undo' && !readOnly) p.undo();
      else if (action === 'redo' && !readOnly) p.redo();
      else if (action === 'pen' || action === 'eraser') p.setTool(action);
      return;
    }
    // コンパクトレイアウトで重ねて表示しているレイヤーパネルは、モーダルなダイアログとして
    // フォーカスをパネルの中に閉じ込める
    // Tab による移動は、すべてここで行う(ブラウザによっては Tab でボタンにフォーカスを移さず、
    // 既定の動作に任せるとパネルの外に出てしまうため)
    if (e.key === 'Tab' && this.#layout === 'compact' && this.#popups.isOpen(this.#panel.el)) {
      const items = this.#panel.focusables();
      if (items.length === 0) return;
      e.preventDefault();
      const active = this.#host.shadowRoot!.activeElement;
      const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
      const next = e.shiftKey
        ? index <= 0
          ? items.length - 1
          : index - 1
        : index < 0 || index === items.length - 1
          ? 0
          : index + 1;
      items[next]!.focus();
    }
  }

  /** レイアウトを判定し、レイアウトによって異なる振る舞いを切り替える */
  #updateLayout(): void {
    // コンテナクエリは端数を含む大きさで判定するため、整数に丸められる clientWidth 等ではなく、
    // 計算済みの値を使う(丸めると、境界付近で CSS の表示と、ここでの判定が食い違う)
    const style = getComputedStyle(this.#root);
    const next = layoutMode(parseFloat(style.width) || 0, parseFloat(style.height) || 0);
    if (next === this.#layout && this.#root.dataset.layout) return;
    this.#layout = next;
    this.#root.dataset.layout = next;
    // 切り替えたときは、開いていたメニュー・ポップオーバー・重ねて表示していたパネルを閉じる
    this.#popups.close({ restoreFocus: false });
    const panel = this.#panel.el;
    this.#toolbar.updateRoving();
    if (next === 'compact') {
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
    }
  }

  /** キャンバスを、縦横比を保って描画エリアの中央に収める */
  #fit(): void {
    let canvas: HTMLCanvasElement;
    try {
      canvas = this.#paint79.getCanvas();
    } catch {
      return; // 内部の Paint79 が直接 destroy() されている
    }
    const w = parseFloat(canvas.style.width);
    const h = parseFloat(canvas.style.height);
    const aw = this.#area.clientWidth;
    const ah = this.#area.clientHeight;
    const scale = fitScale(aw, ah, w, h);
    const s = this.#stage.style;
    s.transform = `scale(${scale})`;
    s.left = `${(aw - w * scale) / 2}px`;
    s.top = `${(ah - h * scale) / 2}px`;
  }

  #renderAll(): void {
    this.#toolbar.renderTool();
    this.#panel.render();
    this.#renderHistory();
  }

  #renderHistory(): void {
    this.#toolbar.renderHistory(this.#paint79.isReadOnly());
  }

  #alive(): void {
    if (this.#destroyed) throw new Error('この Paint79Editor インスタンスは destroy() 済みです');
  }

  #applyLocale(): void {
    const l = this.#locale;
    this.#root.lang = l;
    this.#root.dir = isRtlLocale(l) ? 'rtl' : 'ltr';
    this.#area.setAttribute('aria-label', message(l, 'drawingArea'));
    this.#toolbar.applyLocale();
    this.#panel.applyLocale();
    // 文字の方向と文言の長さが変わると、トリガーの位置が変わる
    this.#popups.reposition();
  }

  #applyColorScheme(): void {
    this.#root.dataset.scheme = this.#colorScheme;
  }
}
