// Paint79Editor の公開クラス。Paint79 の公開 API だけを使って、標準の UI を組み合わせる。
// 仕様: docs/specs/editor.md
// Paint79 は ../index.js から読み込む。ビルドの際に、ES Modules 版のエディタが dist/paint79.mjs を
// そのまま共有できるようにするため(Paint79.js を直接読み込むと、本体が別のチャンクに分けられる)
import Paint79 from '../index.js';
import { Emitter } from '../events/Emitter.js';
import { isRtlLocale, validateLocale, type Locale } from '../model/locale.js';
import type { Paint79Options } from '../model/options.js';
import { createHexConverter } from './color.js';
import { h } from './dom.js';
import { ImageSizeDialog } from './ImageSizeDialog.js';
import { LayerPanel } from './LayerPanel.js';
import { message, type MessageKey } from './messages.js';
import {
  clampView,
  clampZoom,
  decideShortcut,
  nextDrawingTool,
  fitView,
  formatZoom,
  isHandKey,
  isPixelated,
  layoutMode,
  nudgeOffset,
  overflows,
  pastePlan,
  pastePosition,
  selectionMenuState,
  startsOperation,
  validateColorScheme,
  wheelPan,
  wheelZoomFactor,
  zoomAround,
  zoomStep,
  type ColorScheme,
  type LayoutMode,
  type SelectionMenuItem,
  type Size,
  type View,
} from './logic.js';
import { PaletteEditDialog } from './PaletteEditDialog.js';
import { validateLibraryInput } from './palette-logic.js';
import { PalettePopover } from './PalettePopover.js';
import { PaletteStore, type PaletteItem } from './PaletteStore.js';
import { PopupController } from './popup.js';
import { createStyleSheet } from './styles.js';
import { Toolbar, type ZoomAction } from './Toolbar.js';

export type { ColorScheme } from './logic.js';

/** アプリケーションが用意するパレット(docs/specs/editor.md の「ライブラリ」) */
export interface PaletteInput {
  /** パレット名 */
  name: string;
  /** パレット画像の Blob、または URL 文字列(data URL を含む) */
  image: Blob | string;
}

/** アプリケーションが用意するライブラリ(docs/specs/editor.md の「ライブラリ」) */
export interface LibraryInput {
  /** パレットの配列。先頭に、未編集の標準パレットを補う */
  palettes?: PaletteInput[];
}

export interface Paint79EditorOptions extends Paint79Options {
  colorScheme?: ColorScheme;
  /** ライブラリ。librarychange で受け取った Blob、または LibraryInput */
  library?: Blob | LibraryInput;
}

/** librarychange イベントのイベントオブジェクト */
export interface LibraryChangeEvent {
  /** 変更後のライブラリ(docs/specs/library-format.md) */
  library: Blob;
}

export interface Paint79EditorEventMap {
  librarychange: LibraryChangeEvent;
}

/** エディタが発行するイベント(docs/specs/editor.md の「イベント」) */
const EVENT_NAMES = ['librarychange'] as const;

/**
 * 編集画面の中のエディタ(docs/specs/editor.md の「パレットの編集画面」)を作るときの設定。
 * 公開 API にしないため、オプションではなく、このモジュールの中だけで受け渡す
 */
interface NestedConfig {
  store: PaletteStore;
}
let pendingNested: NestedConfig | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** タイマーで貼り付ける処理と、遅れて届いた paste イベントとの調停 */
interface PasteGuard {
  /** paste イベントが届いたため、貼り付けない */
  cancelled: boolean;
  /** 貼り付けた(paste() を呼んだ) */
  committed: boolean;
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

/**
 * エディタの中のクリップボード(docs/specs/editor.md の「クリップボード」)。コピーの完了を待たずに
 * 貼り付けられた場合も、コピーした順に扱えるよう、画像とシステムへの書き込みの結果は Promise で持つ
 */
interface ClipEntry {
  /** 画像。取り出せなかった場合は null */
  blob: Promise<Blob | null>;
  /** コピーした位置(コピーした時点の選択範囲の境界の左上) */
  x: number;
  y: number;
  /** システムのクリップボードに書き込めたか */
  synced: Promise<boolean>;
  /**
   * synced の結果(決着していなければ undefined)。決着していれば、貼り付けの際に待たずに
   * navigator.clipboard.read() を呼べる(Safari は、利用者の操作の中で呼ぶ必要があるため)
   */
  syncedValue?: boolean;
}

/** システムのクリップボードから、最初の画像を読み取る。読めない場合は null */
async function readSystemImage(): Promise<Blob | null> {
  // HTTPS でないページ等では navigator.clipboard がない
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (!clipboard || typeof clipboard.read !== 'function') return null;
  try {
    for (const item of await clipboard.read()) {
      const type = item.types.find((t) => t.startsWith('image/'));
      if (type) return await item.getType(type);
    }
  } catch {
    // 利用者が許可しなかった場合等。エディタの中の画像に任せる
  }
  return null;
}

/** システムのクリップボードに PNG の画像を書き込む。書き込めたら true */
function writeSystemImage(blob: Promise<Blob>): Promise<boolean> {
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (!clipboard || typeof clipboard.write !== 'function' || typeof ClipboardItem === 'undefined') {
    return Promise.resolve(false);
  }
  try {
    // Safari は、利用者の操作の中で write() を呼ぶ必要があるため、画像は Promise のまま渡す
    return clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(
      () => true,
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

/** Safari の GestureEvent のうち、使うプロパティ(TypeScript の DOM の型定義には含まれない) */
interface GestureLike extends Event {
  scale: number;
  clientX: number;
  clientY: number;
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
  readonly #imageSize: ImageSizeDialog;
  readonly #emitter = new Emitter(EVENT_NAMES);
  /** ライブラリ。編集画面の中のエディタは、外側のエディタのものを共有する */
  readonly #store: PaletteStore;
  readonly #ownsStore: boolean;
  readonly #palette: PalettePopover;
  /** パレットの編集画面。編集画面の中のエディタにはない */
  readonly #paletteDialog: PaletteEditDialog | null;
  readonly #editorEl: HTMLDivElement;
  /** 登録したイベントリスナー(内部の Paint79 と DOM)の解除 */
  readonly #unbind: (() => void)[] = [];
  /** UI の部品が登録したイベントリスナーを、destroy() でまとめて解除する */
  readonly #abort = new AbortController();
  #locale: Locale;
  #colorScheme: ColorScheme;
  #destroyed = false;
  /** 内部の Paint79 の pixelRatio(既定のキャンバスサイズ、ドット表示の判定に使う) */
  #pixelRatio = 1;
  /**
   * スポイトの操作が始まるかを判断するための、Paint79 の入力の設定と状態(docs/specs/editor.md の
   * 「スポイトの操作中」)。これらのオプションは、作成後に変更する API がない
   */
  #input = {
    pointerTypes: ['mouse', 'touch', 'pen'] as readonly string[],
    palmRejection: false,
    penDetected: false,
  };
  /**
   * pointerdown を受けた時点のツール。Paint79 は pointerdown の処理の中で toolchange を発生させるため、
   * そのリスナーでツールが切り替えられても、押した時点のツールで判断する
   */
  #toolAtDown = '';
  /** 描画エリアでのキャンバスの表示 */
  #view: View = { scale: 1, x: 0, y: 0 };
  /** 画面に合わせた表示か(docs/specs/editor.md の「画面に合わせる」) */
  #fitted = true;
  /** 前回、表示を計算したときのキャンバスサイズと描画エリアの大きさ */
  #canvasSize: Size | null = null;
  #areaSize: Size = { width: 0, height: 0 };
  /**
   * 描画中のストローク、または操作中のスポイトのポインター。描画中に表示を変えると描画位置がずれるため、
   * ピンチ以外の表示の操作を行わない(docs/specs/editor.md の「ストロークの描画中」「スポイトの操作中」)
   */
  #stroke: { id: number; type: string } | null = null;
  /** strokestart を受けた。そのストロークを始めた pointerdown を、描画エリアで受けたときに記録する */
  #strokeStarted = false;
  /** 描画エリアに触れている指の位置(クライアント座標) */
  readonly #touches = new Map<number, { x: number; y: number }>();
  /** ピンチ操作。開始時の 2 本の指の間隔・中点(描画エリアの座標)と表示 */
  #pinch: {
    ids: [number, number];
    dist: number;
    mid: { x: number; y: number };
    view: View;
  } | null = null;
  /** ピンチを始めてから、すべての指が離れるまでの間。この間、指では描画しない */
  #touchLocked = false;
  /** Space を押している間(ドラッグで表示位置を移動する) */
  #hand = false;
  /**
   * Space を押しながらのドラッグ。直前のポインターの位置(クライアント座標)。
   * 移動量を現在の表示に加えるため、ドラッグの途中でほかの操作により表示が変わっても、それを保つ
   */
  #pan: { id: number; x: number; y: number } | null = null;
  /**
   * Safari のトラックパッドのピンチ(ジェスチャーのイベント)。基準にする表示倍率と、その時点の
   * イベントの scale(gesturestart からの累積の倍率)。ignored のジェスチャーは、終わるまで拡縮に使わない
   */
  #gesture: { scale: number; base: number; ignored: boolean } | null = null;
  /** エディタの中のクリップボード。コピー・カットしていなければ null */
  #clip: ClipEntry | null = null;
  /**
   * Mod + V / Mod + Shift + V を受けてから、paste イベントを待っているキー入力(古い順)。paste イベントが
   * 届かないブラウザでは、タイマーで貼り付ける。続けて押した場合(キーの繰り返しを含む)も、それぞれ扱う
   */
  #pendingPastes: { inPlace: boolean; timer: ReturnType<typeof setTimeout> }[] = [];
  /**
   * paste イベントが届かず、タイマーで貼り付けているキー入力(古い順)。遅れて paste イベントが届いた
   * 場合に、同じキー入力で二重に貼り付けないため、貼り付けを終えてから until(performance.now() の値)
   * まで覚えておく。
   * 期限を設けるのは、タイマーで貼り付けた後に届く paste イベントが、同じキー入力のものか、新しい
   * 貼り付け(ブラウザのメニューの「ペースト」等。キー入力を伴わない)かを区別できないため。期限を
   * なくすと、後の新しい貼り付けを無視してしまう。キー入力の paste イベントは、キーの既定の動作として
   * すぐに発生し(許可を求める UI は navigator.clipboard.read() のもので、paste イベントを遅らせない)、
   * 期限を超えて遅れることはない
   */
  #fallbackPastes: { inPlace: boolean; guard: PasteGuard; until: number }[] = [];

  constructor(container: HTMLElement, options?: Paint79EditorOptions) {
    const nested = pendingNested;
    pendingNested = null;
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('container には HTMLElement を指定してください');
    }
    if (options === undefined || options === null) options = {};
    if (!isRecord(options)) throw new TypeError('options にはオブジェクトを指定してください');
    // 各値の検証は、validateColorScheme / validateLocale と Paint79 のコンストラクタが行う
    const { colorScheme, library, ...paintOptions } = options as Paint79EditorOptions;
    this.#colorScheme = colorScheme === undefined ? 'auto' : validateColorScheme(colorScheme);
    const librarySource = library === undefined ? null : validateLibraryInput(library);
    this.#locale =
      paintOptions.locale === undefined ? browserLocale() : validateLocale(paintOptions.locale);

    this.#host = document.createElement('paint79-editor');
    const shadow = this.#host.attachShadow({ mode: 'open' });
    shadow.adoptedStyleSheets = [createStyleSheet()];
    const stage = h('div', { class: 'stage' });
    this.#stage = stage;
    this.#area = h('div', { class: 'area', role: 'group', tabindex: 0 }, [stage]);
    const editor = h('div', { class: 'editor' }, [this.#area]);
    this.#editorEl = editor;
    this.#root = h('div', { class: 'root' }, [editor]);
    shadow.appendChild(this.#root);
    this.#popups = new PopupController(this.#root, shadow);
    // UI の部品は、Paint79 を作る前に組み立てる(描画エリアの大きさを、配置した後の大きさにするため)。
    // 部品は、操作されたときと描画するときに、作成済みの Paint79 を参照する
    const paint79 = () => this.#paint79;
    this.#ownsStore = !nested;
    this.#store =
      nested?.store ??
      new PaletteStore((blob) => this.#emitter.emit('librarychange', { library: blob }));
    // UI の部品で共有する。paint79 はゲッターのため、オブジェクトを複製(スプレッド構文等)すると、
    // その時点の値(作成前の undefined)に固定される。部品ごとに必要な項目も、ここにまとめる
    const ctx = {
      get paint79() {
        return paint79();
      },
      popups: this.#popups,
      signal: this.#abort.signal,
      t: this.#t,
      zoom: (action: ZoomAction) => this.#zoom(action),
      selectionAction: (item: SelectionMenuItem) => this.#selectionAction(item),
      openImageSize: (trigger: HTMLElement) => this.#openImageSize(trigger),
      hex: createHexConverter(),
      store: this.#store,
      nested: !!nested,
      edit: (item: PaletteItem, mode: 'edit' | 'new') => this.#paletteDialog?.open(item, mode),
      locale: () => this.#locale,
      colorScheme: () => this.#colorScheme,
      pixelRatio: () => this.#pixelRatio,
      createNested: (el: HTMLElement, size: { width: number; height: number }) =>
        this.#createNested(el, size),
      setInert: (inert: boolean) => this.#setInert(inert),
      closed: (id: string | null) => {
        if (id !== null) this.#palette.select(id);
        this.#toolbar.colorButton.focus();
      },
    };
    this.#toolbar = new Toolbar(ctx);
    this.#panel = new LayerPanel(ctx);
    this.#imageSize = new ImageSizeDialog(ctx);
    this.#paletteDialog = nested ? null : new PaletteEditDialog(ctx);
    this.#palette = new PalettePopover(ctx);
    editor.prepend(this.#toolbar.el);
    editor.append(this.#panel.el);
    this.#root.append(
      this.#toolbar.widthPopover,
      this.#toolbar.drawingPopover,
      this.#toolbar.selectionToolPopover,
      this.#toolbar.selectionMenu,
      this.#toolbar.brushPopover.el,
      this.#toolbar.zoomPopover,
      this.#toolbar.moreMenu,
      this.#palette.el,
      this.#imageSize.el,
    );
    if (this.#paletteDialog) this.#root.append(this.#paletteDialog.el);
    this.#applyColorScheme();
    container.appendChild(this.#host);

    // Paint79 と同じ規則で決める(不正な値は Paint79 のコンストラクタが検証して例外を投げる)
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 0;
    this.#pixelRatio =
      paintOptions.pixelRatio !== undefined ? paintOptions.pixelRatio : dpr > 0 ? dpr : 1;
    // 省略時のキャンバスサイズは、描画エリアいっぱいに表示されるピクセル数(docs/specs/editor.md)
    const defaultSize = (area: number, fallback: number) =>
      // 四捨五入すると、pixelRatio が端数の場合に描画エリアをわずかに超え、100% 未満に縮小して表示される
      area > 0 ? Math.max(1, Math.floor(area * this.#pixelRatio)) : fallback;

    try {
      this.#paint79 = new Paint79(stage, {
        ...paintOptions,
        // 描画エリアの大きさは、エディタを DOM に追加した後でなければ求められない。
        // 省略された場合(undefined)だけ補い、null 等の不正な値は Paint79 の検証に任せる
        width:
          paintOptions.width === undefined
            ? defaultSize(this.#area.clientWidth, 300)
            : paintOptions.width,
        height:
          paintOptions.height === undefined
            ? defaultSize(this.#area.clientHeight, 150)
            : paintOptions.height,
        locale: this.#locale,
      });
    } catch (e) {
      this.#host.remove();
      throw e;
    }
    // 読めないライブラリも、オプションの場合は例外を投げない(docs/specs/editor.md の「読めないライブラリ」)
    if (librarySource) this.#store.load(librarySource).catch(() => {});
    // Paint79 のコンストラクタで検証済み。呼び出し側の配列が後で変更されても影響されないよう、複製する
    if (paintOptions.pointerTypes !== undefined) {
      this.#input.pointerTypes = [...paintOptions.pointerTypes];
    }
    this.#input.palmRejection = paintOptions.palmRejection ?? false;

    this.#applyLocale();
    this.#bind();
    this.#renderAll();
    this.#updateLayout();
    this.#layoutView();
    // 描画エリアの大きさが変わったとき(レイアウトの切り替えを含む)に、配置を計算し直す
    this.#resizeObserver = new ResizeObserver(() => {
      this.#updateLayout();
      this.#layoutView();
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

  setLibrary(library: Blob | LibraryInput): Promise<void> {
    this.#alive();
    return this.#store.load(validateLibraryInput(library));
  }

  on<K extends keyof Paint79EditorEventMap>(
    eventName: K,
    listener: (event: Paint79EditorEventMap[K]) => void,
  ): void {
    this.#alive();
    this.#emitter.on(eventName, listener);
  }

  off<K extends keyof Paint79EditorEventMap>(
    eventName: K,
    listener: (event: Paint79EditorEventMap[K]) => void,
  ): void {
    this.#alive();
    // Emitter の off() は listener を検証しない(Paint79 の off() の仕様に合わせている)ため、ここで確かめる
    if (typeof listener !== 'function') throw new TypeError('listener には関数を指定してください');
    this.#emitter.off(eventName, listener);
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#unbind.forEach((fn) => fn());
    this.#unbind.length = 0;
    this.#abort.abort();
    this.#emitter.clear();
    this.#paletteDialog?.destroy();
    if (this.#ownsStore) this.#store.destroy();
    // 開いているものがあれば閉じ、エディタの外の押下の監視を解除する
    this.#popups.close({ restoreFocus: false });
    this.#resizeObserver.disconnect();
    for (const p of this.#pendingPastes) clearTimeout(p.timer);
    this.#pendingPastes = [];
    for (const f of this.#fallbackPastes) f.guard.cancelled = true;
    this.#fallbackPastes = [];
    this.#clip = null;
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
    on('toolchange', () => {
      this.#toolbar.renderTool();
      this.#palette.renderColor();
      this.#renderCursor();
    });
    on('brushchange', () => this.#toolbar.renderBrush());
    on('historychange', () => this.#renderHistory());
    on('layerchange', () => {
      this.#panel.render();
      this.#renderSelection();
    });
    on('selectionchange', () => this.#renderSelection());
    on('readonlychange', () => this.#renderAll());
    on('strokestart', () => (this.#strokeStarted = true));
    on('strokeend', () => (this.#stroke = null));
    // resize() や open() でキャンバスサイズが変わった場合に、画面に合わせた表示に戻す
    on('change', () => {
      this.#layoutView();
      this.#imageSize.refreshSize();
    });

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
          // 閉じるために押した指も、ピンチの 1 本目として数える(描画エリアの処理には届かないため)
          if (e.pointerType === 'touch') this.#trackTouch(e);
        }
      },
      true,
    );
    // Paint79 が pointerdown を処理する前に、押した時点のツールを記録する
    listen(this.#area, 'pointerdown', () => (this.#toolAtDown = this.#paint79.getTool()), true);
    // 描画エリアを押したら、描画エリアにフォーカスを移す(Paint79 が既定の動作を抑止するため)
    listen(this.#area, 'pointerdown', (e) => {
      this.#area.focus({ preventScroll: true });
      const onCanvas = e.composedPath()[0] === this.#paint79.getCanvas();
      // Paint79 は、キャンバスで受けたペンの入力を記録する(パームリジェクションに使う)
      if (onCanvas && e.pointerType === 'pen') this.#input.penDetected = true;
      // strokestart は、ストロークを始めた pointerdown の処理の中で発生する。スポイトは strokestart を
      // 発生させないため、Paint79 と同じ開始の条件で判断する(ペンでスポイトを操作している途中に
      // 手のひらが触れても、ピンチが始まって操作が取り消されないようにするため)
      const layer = this.#paint79.getLayer(this.#paint79.getActiveLayerId());
      const pickStarted = startsOperation({
        tool: this.#toolAtDown,
        onCanvas,
        pointerType: e.pointerType,
        button: e.button,
        ...this.#input,
        activeType: this.#stroke?.type ?? null,
        readOnly: this.#paint79.isReadOnly(),
        layerDrawable: !!layer && layer.visible && !layer.locked,
      });
      if (this.#strokeStarted || pickStarted) {
        this.#stroke = { id: e.pointerId, type: e.pointerType };
        // ピンチの途中にペン・マウスで描き始めたら、描画を優先してピンチを終える
        // (触れている指は、すべて離すまで使わない)
        this.#pinch = null;
      }
      this.#strokeStarted = false;
    });
    // Space を押しながらのドラッグとピンチ操作。Paint79 より先に受け取り、それらの操作に使う
    // ポインターのイベントを Paint79 に渡さない
    listen(this.#area, 'pointerdown', (e) => this.#onPanDown(e), true);
    listen(this.#area, 'pointermove', (e) => this.#onPanMove(e), true);
    // 捕捉を失った場合も、pointerup を取りこぼしたものとしてドラッグを終える
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      listen(this.#area, type, (e) => this.#onPanUp(e), true);
    }
    listen(this.#area, 'pointerdown', (e) => this.#onTouchDown(e), true);
    listen(this.#area, 'pointermove', (e) => this.#onTouchMove(e), true);
    for (const type of ['pointerup', 'pointercancel'] as const) {
      listen(this.#area, type, (e) => this.#onTouchUp(e), true);
    }
    // ストロークが取り消された場合(strokeend が発生しない)も、ポインターを離したら描画中ではなくなる
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      listen(this.#area, type, (e) => {
        if (this.#stroke?.id === e.pointerId) this.#stroke = null;
      });
    }
    // ボタンがすべて離されているマウスの移動は、Paint79 が pointerup の取りこぼしとして操作を終える
    // (docs/specs/api.md)。スポイトの操作は strokeend を発生させないため、エディタも同じ規則で終える
    listen(this.#area, 'pointermove', (e) => {
      if (this.#stroke?.id === e.pointerId && e.pointerType === 'mouse' && e.buttons === 0) {
        this.#stroke = null;
      }
    });
    listen(this.#root, 'keydown', (e) => this.#onKeyDown(e));
    listen(this.#root, 'paste', (e) => this.#onPaste(e));
    listen(this.#root, 'keyup', (e) => {
      if (e.key === ' ') this.#setHand(false);
    });
    listen(this.#area, 'focusout', () => this.#setHand(false));
    // ウィンドウの外で Space を離した場合は keyup を受け取れないため、フォーカスを失ったら離したとみなす
    const win = this.#host.ownerDocument.defaultView;
    if (win) {
      const onBlur = () => this.#setHand(false);
      win.addEventListener('blur', onBlur);
      this.#unbind.push(() => win.removeEventListener('blur', onBlur));
    }
    // ホイールの既定の動作(ページの拡大・スクロール)を抑止するため、passive にしない
    const onWheel = (e: WheelEvent) => this.#onWheel(e);
    this.#area.addEventListener('wheel', onWheel, { passive: false });
    this.#unbind.push(() => this.#area.removeEventListener('wheel', onWheel));
    // Safari のトラックパッドのピンチ
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
      const fn = (e: Event) => this.#onGesture(e as GestureLike);
      this.#area.addEventListener(type, fn);
      this.#unbind.push(() => this.#area.removeEventListener(type, fn));
    }
    listen(this.#toolbar.layersButton, 'click', () =>
      this.#popups.toggle(this.#panel.el, this.#toolbar.layersButton, {
        anchored: false,
        focus: this.#panel.firstFocusable(),
      }),
    );
    listen(this.#panel.closeButton, 'click', () => this.#popups.close());
    listen(this.#toolbar.colorButton, 'click', () =>
      this.#palette.toggle(this.#toolbar.colorButton),
    );
    const unsubscribe = this.#store.subscribe(() => {
      this.#palette.render();
      this.#paletteDialog?.sync();
    });
    this.#unbind.push(unsubscribe);
  }

  #onKeyDown(e: KeyboardEvent): void {
    const target = e.composedPath()[0];
    const input = {
      key: e.key,
      code: e.code,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      isComposing: e.isComposing,
      inTextField: isTextField(target),
    };
    // パレットの編集画面を開いている間は、このエディタのショートカットを受け付けない
    // (Esc は編集画面が扱う。docs/specs/editor.md の「パレットの編集画面」)
    if (this.#paletteDialog?.isOpen) return;
    // 画像サイズのダイアログを開いている間は、Esc 以外のショートカットを受け付けない
    // (ダイアログの裏で、キャンバスやツールの状態を変えないため)。Tab はフォーカスの閉じ込めに使う
    const modal = this.#imageSize.isOpen;
    // Space は、描画エリアにフォーカスがある場合だけ扱う(ボタン等では、その項目を押す操作にする)
    if (!modal && target === this.#area && isHandKey(input)) {
      e.preventDefault();
      this.#setHand(true);
      return;
    }
    // 矢印キーは、描画エリアにフォーカスがあり、ツールが移動のときだけ扱う(ツールバー等では項目間の移動)
    const nudge = nudgeOffset(input);
    if (!modal && nudge && target === this.#area && this.#paint79.getTool() === 'move') {
      e.preventDefault();
      if (this.#canEditActiveLayer()) this.#paint79.moveSelectedPixels(nudge.dx, nudge.dy);
      return;
    }
    const action = decideShortcut(input, isMacPlatform());
    if (action === 'escape') {
      if (this.#popups.current) {
        e.preventDefault();
        this.#popups.close();
      } else if (!modal && this.#paint79.hasSelection()) {
        // 閉じるものがない場合は、選択を解除する
        e.preventDefault();
        this.#paint79.deselect();
      }
      return;
    }
    if (action !== null && !modal) {
      const p = this.#paint79;
      const readOnly = p.isReadOnly();
      if (action === 'paste' || action === 'pasteInPlace') {
        // システムのクリップボードの画像を paste イベントで受け取るため、既定の動作を抑止しない
        this.#expectPaste(action === 'pasteInPlace');
        return;
      }
      e.preventDefault();
      if (action === 'undo' && !readOnly) p.undo();
      else if (action === 'redo' && !readOnly) p.redo();
      else if (
        action === 'pen' ||
        action === 'eraser' ||
        action === 'eyedropper' ||
        action === 'marquee' ||
        action === 'lasso' ||
        action === 'move'
      )
        p.setTool(action);
      else if (action === 'drawingTool') p.setTool(nextDrawingTool(p.getTool()));
      else if (
        action === 'zoomIn' ||
        action === 'zoomOut' ||
        action === 'zoomFit' ||
        action === 'zoom100'
      )
        this.#zoom(action);
      else if (action !== 'undo' && action !== 'redo') this.#selectionAction(action);
      return;
    }
    // 画像サイズのダイアログと、コンパクトレイアウトで重ねて表示しているレイヤーパネルは、
    // モーダルなダイアログとして、フォーカスをその中に閉じ込める
    // Tab による移動は、すべてここで行う(ブラウザによっては Tab でボタンにフォーカスを移さず、
    // 既定の動作に任せるとダイアログの外に出てしまうため)
    if (e.key !== 'Tab') return;
    const items = this.#imageSize.isOpen
      ? this.#imageSize.focusables()
      : this.#layout === 'compact' && this.#popups.isOpen(this.#panel.el)
        ? this.#panel.focusables()
        : null;
    if (!items || items.length === 0) return;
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

  /** 描画エリアの座標(左上が原点)に変換する */
  #toArea(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.#area.getBoundingClientRect();
    return {
      x: clientX - r.left - this.#area.clientLeft,
      y: clientY - r.top - this.#area.clientTop,
    };
  }

  #setHand(on: boolean): void {
    this.#hand = on;
    if (on) this.#area.dataset.hand = '';
    else delete this.#area.dataset.hand;
  }

  #onPanDown(e: PointerEvent): void {
    if (!this.#hand) return;
    e.stopPropagation();
    e.preventDefault();
    // 同じポインターの pointerdown は、pointerup を取りこぼしたものとして、ドラッグし直す
    if (this.#pan && this.#pan.id !== e.pointerId) return;
    // ピンチの後、すべての指を離すまでは、指でドラッグしない(主ポインターの指は新しい操作)
    if (e.pointerType === 'touch' && this.#touchLocked && !e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try {
      this.#area.setPointerCapture(e.pointerId);
    } catch {
      // 合成イベント等で、ポインターが存在しない場合は捕捉しない
    }
    this.#pan = { id: e.pointerId, x: e.clientX, y: e.clientY };
    this.#area.dataset.panning = '';
  }

  #onPanMove(e: PointerEvent): void {
    const pan = this.#pan;
    if (!pan || e.pointerId !== pan.id) return;
    e.stopPropagation();
    // ボタンがすべて離されたマウスの移動は、pointerup を取りこぼしたものとしてドラッグを終える
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.#onPanUp(e);
      return;
    }
    const dx = e.clientX - pan.x;
    const dy = e.clientY - pan.y;
    pan.x = e.clientX;
    pan.y = e.clientY;
    if (this.#stroke) return;
    const v = this.#view;
    this.#setView({ scale: v.scale, x: v.x + dx, y: v.y + dy });
  }

  #onPanUp(e: PointerEvent): void {
    if (this.#pan?.id !== e.pointerId) return;
    e.stopPropagation();
    this.#pan = null;
    delete this.#area.dataset.panning;
  }

  /** 触れた指を記録する */
  #trackTouch(e: PointerEvent): void {
    // 主ポインターの指は、ほかの指がすべて離れた後に触れた指。pointerup を取りこぼして残っている
    // 記録を捨てる(残ると、ピンチの後に指で描けない状態が続く)
    if (e.isPrimary) {
      this.#touches.clear();
      this.#pinch = null;
      this.#touchLocked = false;
    }
    this.#touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  #onTouchDown(e: PointerEvent): void {
    if (e.pointerType !== 'touch') return;
    this.#trackTouch(e);
    if (this.#touchLocked) {
      // ピンチの間、およびピンチの後にすべての指が離れるまでは、指で描画しない
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    if (this.#touches.size < 2) return;
    // ペン・マウスで描いている途中は、描画を優先する
    if (this.#stroke && this.#stroke.type !== 'touch') return;
    e.stopPropagation();
    e.preventDefault();
    if (this.#stroke) {
      this.#paint79.cancelStroke();
      this.#stroke = null;
    }
    const [first] = this.#touches.keys();
    const ids: [number, number] = [first!, e.pointerId];
    for (const id of ids) {
      try {
        // 指が描画エリアの外に出ても、イベントを受け取れるようにする
        this.#area.setPointerCapture(id);
      } catch {
        // 合成イベント等で、ポインターが存在しない場合は捕捉しない
      }
    }
    // Space を押しながら指でドラッグしていた場合は、ドラッグを終えてピンチにする
    if (this.#pan) {
      this.#pan = null;
      delete this.#area.dataset.panning;
    }
    const g = this.#pinchGeometry(ids);
    this.#pinch = { ids, dist: g.dist, mid: g.mid, view: this.#view };
    this.#touchLocked = true;
  }

  #onTouchMove(e: PointerEvent): void {
    if (!this.#touches.has(e.pointerId)) return;
    this.#touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!this.#touchLocked) return;
    e.stopPropagation();
    const pinch = this.#pinch;
    if (!pinch || !pinch.ids.includes(e.pointerId)) return;
    const { dist, mid } = this.#pinchGeometry(pinch.ids);
    const start = pinch.view;
    const scale = clampZoom((start.scale * dist) / Math.max(1, pinch.dist), this.#fitScale());
    if (start.scale <= 0) return;
    // 開始時の中点に表示されていたキャンバス上の点を、現在の中点に表示する
    const px = (pinch.mid.x - start.x) / start.scale;
    const py = (pinch.mid.y - start.y) / start.scale;
    this.#setView({ scale, x: mid.x - px * scale, y: mid.y - py * scale });
  }

  #onTouchUp(e: PointerEvent): void {
    if (!this.#touches.delete(e.pointerId)) return;
    if (this.#pinch?.ids.includes(e.pointerId)) this.#pinch = null;
    if (this.#touches.size === 0) this.#touchLocked = false;
  }

  /** ピンチの 2 本の指の間隔と中点(描画エリアの座標) */
  #pinchGeometry(ids: [number, number]) {
    const a = this.#touches.get(ids[0])!;
    const b = this.#touches.get(ids[1])!;
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      mid: this.#toArea((a.x + b.x) / 2, (a.y + b.y) / 2),
    };
  }

  #onGesture(e: GestureLike): void {
    // ページの拡大を抑止する
    e.preventDefault();
    if (e.type === 'gestureend') {
      this.#gesture = null;
      return;
    }
    // gesturestart を受け取れなかった場合は、その時点の倍率を基準にする
    if (e.type === 'gesturestart' || !this.#gesture) {
      this.#gesture = { scale: this.#view.scale, base: e.scale || 1, ignored: false };
    }
    const g = this.#gesture;
    // タッチのピンチの間にも通知される(iPadOS 等)。二重に拡縮しないよう、ピンチ操作に任せる。
    // ストロークの描画中も拡縮しない。途中で条件が外れても、累積の倍率で表示が飛ばないよう、
    // そのジェスチャーは終わるまで使わない
    if (this.#touches.size > 0 || this.#stroke) g.ignored = true;
    if (g.ignored || e.type === 'gesturestart') return;
    const p = this.#toArea(e.clientX, e.clientY);
    this.#zoomTo((g.scale * e.scale) / g.base, p.x, p.y);
  }

  #onWheel(e: WheelEvent): void {
    const size = this.#canvasSize;
    if (!size) return;
    const area = this.#areaRect();
    // 修飾キーを押しながらのホイール(トラックパッドのピンチを含む)で拡大・縮小する
    if (e.ctrlKey || e.metaKey || e.altKey) {
      e.preventDefault();
      // ジェスチャーのイベントで拡縮している間は、同じピンチを二重に扱わない
      if (this.#stroke || this.#gesture) return;
      const factor = wheelZoomFactor(e.deltaY, e.deltaMode, area.height);
      const p = this.#toArea(e.clientX, e.clientY);
      this.#zoomTo(this.#view.scale * factor, p.x, p.y);
      return;
    }
    const { dx, dy } = wheelPan(e.deltaX, e.deltaY, e.deltaMode, e.shiftKey, area.height);
    const v = this.#view;
    // はみ出していない方向には移動しない。どの方向にも移動しない場合は、ページのスクロールに任せる
    const moveX = dx !== 0 && overflows(size.width, v.scale, area.width);
    const moveY = dy !== 0 && overflows(size.height, v.scale, area.height);
    if (!moveX && !moveY) return;
    e.preventDefault();
    if (this.#stroke) return;
    this.#setView({ scale: v.scale, x: v.x + (moveX ? dx : 0), y: v.y + (moveY ? dy : 0) });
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
    // 切り替えたときは、開いていたメニュー・ポップオーバー・ダイアログ・重ねて表示していたパネルを閉じる
    this.#closePopup({ restoreFocus: false });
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

  /** 内部の Paint79 のキャンバスサイズ。内部の Paint79 が直接 destroy() されていた場合は null */
  #canvasPixels(): Size | null {
    try {
      return this.#paint79.getSize();
    } catch {
      return null;
    }
  }

  #areaRect(): Size {
    return { width: this.#area.clientWidth, height: this.#area.clientHeight };
  }

  /**
   * 描画エリアの大きさ・キャンバスサイズに合わせて、表示を計算し直す。
   * キャンバスサイズが変わった場合は、画面に合わせた表示に戻す。画面に合わせた表示でない場合は、
   * 表示倍率を保ち、描画エリアの中央に表示していた点を中央に保つ
   */
  #layoutView(): void {
    const pixels = this.#canvasPixels();
    if (!pixels) return;
    // 表示倍率 100% の大きさ(キャンバスサイズ ÷ pixelRatio。docs/specs/editor.md の「表示倍率」)
    const size = {
      width: pixels.width / this.#pixelRatio,
      height: pixels.height / this.#pixelRatio,
    };
    const area = this.#areaRect();
    const prev = this.#canvasSize;
    if (!prev || prev.width !== size.width || prev.height !== size.height) this.#fitted = true;
    if (this.#fitted) {
      this.#view = fitView(area, size);
    } else {
      const v = this.#view;
      const dx = (area.width - this.#areaSize.width) / 2;
      const dy = (area.height - this.#areaSize.height) / 2;
      const moved = { scale: v.scale, x: v.x + dx, y: v.y + dy };
      // 新しい描画エリアで、表示倍率が範囲の外になる場合(下限は画面に合わせた倍率による)は、
      // 中央の点を保って範囲内に収める
      const scale = clampZoom(v.scale, fitView(area, size).scale);
      const zoomed =
        scale === v.scale || v.scale <= 0
          ? moved
          : zoomAround(moved, scale, area.width / 2, area.height / 2);
      this.#view = clampView(zoomed, area, size);
    }
    this.#canvasSize = size;
    this.#areaSize = area;
    this.#applyView();
  }

  /** 拡大・縮小、表示位置の移動の操作で、表示を変える(画面に合わせた表示ではなくなる) */
  #setView(view: View): void {
    const size = this.#canvasSize;
    if (!size) return;
    this.#fitted = false;
    this.#view = clampView(view, this.#areaRect(), size);
    this.#applyView();
  }

  /** 画面に合わせた表示の倍率 */
  #fitScale(): number {
    const size = this.#canvasSize;
    return size ? fitView(this.#areaRect(), size).scale : 1;
  }

  /** 表示倍率を scale にする。(cx, cy) は拡縮の中心(描画エリアの座標)。省略時は描画エリアの中央 */
  #zoomTo(scale: number, cx?: number, cy?: number): void {
    const s = clampZoom(scale, this.#fitScale());
    const area = this.#areaRect();
    const v = this.#view;
    // 描画エリアの大きさが 0 の間は倍率が 0 になっており、中心を保つ計算ができない
    if (v.scale <= 0) {
      this.#setView({ scale: s, x: 0, y: 0 });
      return;
    }
    this.#setView(zoomAround(v, s, cx ?? area.width / 2, cy ?? area.height / 2));
  }

  /** ツールバー・メニュー・ショートカットによる表示倍率の操作 */
  #zoom(action: ZoomAction): void {
    if (this.#stroke) return;
    if (action === 'zoomFit') {
      this.#fitted = true;
      this.#layoutView();
      return;
    }
    if (action === 'zoom100') {
      this.#zoomTo(1);
      return;
    }
    const next = zoomStep(this.#view.scale, action === 'zoomIn' ? 1 : -1);
    if (next !== null) this.#zoomTo(next);
  }

  /** 表示を描画エリアに反映する */
  #applyView(): void {
    const { scale, x, y } = this.#view;
    const s = this.#stage.style;
    s.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    // 倍率が 0(描画エリアの大きさが 0)のときに、0 で割らないようにする
    s.setProperty('--zoom', String(Math.max(scale, 1e-6)));
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    s.imageRendering = isPixelated(scale, dpr, this.#pixelRatio) ? 'pixelated' : '';
    this.#renderZoom();
  }

  #renderZoom(): void {
    const scale = this.#view.scale;
    this.#toolbar.renderZoom({
      value: formatZoom(scale, this.#locale),
      actual: formatZoom(1, this.#locale),
      canZoomIn: zoomStep(scale, 1) !== null,
      canZoomOut: zoomStep(scale, -1) !== null,
    });
  }

  #renderAll(): void {
    this.#toolbar.renderTool();
    this.#panel.render();
    this.#renderHistory();
    this.#renderSelection();
    this.#renderCursor();
    // 読み取り専用モードになったら、変更を適用せずにダイアログを閉じる
    // (開いた項目は無効になっているため、フォーカスは戻せない)
    if (this.#paint79.isReadOnly() && this.#imageSize.isOpen) this.#closePopup();
  }

  /**
   * 開いているものを閉じる。フォーカスがその中にあり、閉じた後に表示されていない・無効な要素に
   * 残る場合は、描画エリアに移す。フォーカスがエディタの外に出ると、キーボードで操作を続けられないため
   */
  #closePopup(options?: { restoreFocus?: boolean }): void {
    const el = this.#popups.current;
    if (!el) return;
    const shadow = this.#host.shadowRoot!;
    const inside = el.contains(shadow.activeElement);
    this.#popups.close(options);
    const active = shadow.activeElement;
    const usable =
      active instanceof HTMLElement &&
      active.getClientRects().length > 0 &&
      !(active as HTMLButtonElement).disabled;
    if (inside && !usable) this.#area.focus({ preventScroll: true });
  }

  /** 画像サイズのダイアログを開く。開いている場合は閉じる */
  #openImageSize(trigger: HTMLElement): void {
    if (this.#imageSize.isOpen) {
      this.#popups.close();
      return;
    }
    if (this.#paint79.isReadOnly()) return;
    this.#imageSize.open(trigger);
  }

  #renderHistory(): void {
    this.#toolbar.renderHistory(this.#paint79.isReadOnly());
  }

  /** アクティブレイヤーの画素を変更できるか(読み取り専用モードでなく、ロック・非表示でない) */
  #canEditActiveLayer(): boolean {
    const p = this.#paint79;
    const layer = p.getLayer(p.getActiveLayerId());
    return !p.isReadOnly() && !!layer && layer.visible && !layer.locked;
  }

  #selectionMenuState(): Record<SelectionMenuItem, boolean> {
    const p = this.#paint79;
    const layer = p.getLayer(p.getActiveLayerId());
    const hasSelection = p.hasSelection();
    return selectionMenuState({
      hasSelection,
      outside: hasSelection && p.getSelectionBounds() === null,
      readOnly: p.isReadOnly(),
      layerDrawable: !!layer && layer.visible && !layer.locked,
    });
  }

  #renderSelection(): void {
    this.#toolbar.renderSelection(this.#selectionMenuState());
  }

  /** キャンバスの上のカーソル(docs/specs/editor.md の「選択範囲のメニュー」の「カーソル」) */
  #renderCursor(): void {
    this.#area.dataset.tool = this.#paint79.getTool();
  }

  /**
   * 選択範囲のメニューの項目(ショートカットを含む)を実行する。項目が無効になる条件では何もしない
   * (docs/specs/editor.md の「ショートカット」)
   */
  #selectionAction(item: SelectionMenuItem): void {
    if (!this.#selectionMenuState()[item]) return;
    const p = this.#paint79;
    switch (item) {
      case 'selectAll':
        p.selectAll();
        break;
      case 'deselect':
        p.deselect();
        break;
      case 'invertSelection':
        p.invertSelection();
        break;
      case 'eraseSelection':
        p.eraseSelection();
        break;
      case 'cut':
      case 'copy':
      case 'copyMerged':
        this.#copy(item);
        break;
      case 'paste':
      case 'pasteInPlace':
        // メニューの操作では paste イベントがないため、システムのクリップボードを直接読む
        void this.#paste(item === 'pasteInPlace', undefined);
        break;
    }
  }

  /** コピー・カットした画像を、エディタの中のクリップボードと、システムのクリップボードに入れる */
  #copy(kind: 'cut' | 'copy' | 'copyMerged'): void {
    const p = this.#paint79;
    const bounds = p.getSelectionBounds();
    const image =
      kind === 'cut' ? p.cut() : p.copy(kind === 'copyMerged' ? { merged: true } : undefined);
    const previous = this.#clip;
    const entry: ClipEntry = {
      blob: image.catch(() => null),
      x: bounds?.x ?? 0,
      y: bounds?.y ?? 0,
      // 利用者の操作の中で書き込みを始める(Safari の制約)
      synced: writeSystemImage(image),
    };
    void entry.synced.then((v) => (entry.syncedValue = v));
    // 画像を取り出せなかった場合は、前にコピーした画像を残す(以後のペーストが何もしなくならないように)
    void entry.blob.then((b) => {
      if (!b && this.#clip === entry) this.#clip = previous;
    });
    this.#clip = entry;
  }

  /** Mod + V / Mod + Shift + V を受けた。paste イベントが届かなければ、タイマーで貼り付ける */
  #expectPaste(inPlace: boolean): void {
    this.#dropExpiredFallbacks();
    const pending = {
      inPlace,
      timer: setTimeout(() => {
        this.#pendingPastes = this.#pendingPastes.filter((p) => p !== pending);
        if (!this.#selectionMenuState()[inPlace ? 'pasteInPlace' : 'paste']) return;
        // メニューと同じく、必要ならシステムのクリップボードを read() で読み取り、貼り付ける画像の
        // 優先順位を保つ
        const fallback = {
          inPlace,
          guard: { cancelled: false, committed: false },
          until: Infinity,
        };
        this.#fallbackPastes.push(fallback);
        void this.#paste(inPlace, undefined, fallback.guard).finally(() => {
          fallback.until = performance.now() + 1000;
        });
      }, 100),
    };
    this.#pendingPastes.push(pending);
  }

  /** 遅れた paste イベントを待つ期限を過ぎた、タイマーの貼り付けを忘れる */
  #dropExpiredFallbacks(): void {
    const now = performance.now();
    this.#fallbackPastes = this.#fallbackPastes.filter((f) => now < f.until);
  }

  #onPaste(e: ClipboardEvent): void {
    // テキストの入力欄への貼り付けと、モーダルなダイアログを開いている間は扱わない。
    // ショートカットはこれらの中では受け付けないため、この paste イベントは待っているキー入力とは
    // 無関係であり、待ち合わせの状態にも触れない
    if (isTextField(e.composedPath()[0])) return;
    if (this.#imageSize.isOpen || this.#paletteDialog?.isOpen) return;
    // 古いキー入力から順に、paste イベントを対応させる
    const pending = this.#pendingPastes.shift();
    if (pending) clearTimeout(pending.timer);
    this.#dropExpiredFallbacks();
    const fallback = pending ? undefined : this.#fallbackPastes.shift();
    let inPlace = pending?.inPlace ?? false;
    if (fallback) {
      // タイマーで扱っているキー入力の paste イベントが、遅れて届いた。タイマーで貼り付けていれば
      // 二重に貼り付けない。まだなら、タイマーの貼り付けをやめ、この paste イベントの画像(システムの
      // クリップボード)を使う。タイマーで貼り付けるものがなかった場合も、この画像を使う
      if (fallback.guard.committed) {
        e.preventDefault();
        return;
      }
      fallback.guard.cancelled = true;
      inPlace = fallback.inPlace;
    }
    if (!this.#selectionMenuState()[inPlace ? 'pasteInPlace' : 'paste']) return;
    e.preventDefault();
    const items = Array.from(e.clipboardData?.items ?? []);
    const file = items.find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    void this.#paste(inPlace, file?.getAsFile() ?? null);
  }

  /**
   * 貼り付ける(docs/specs/editor.md の「クリップボード」)。system は paste イベントで受け取った
   * システムのクリップボードの画像(なければ null)。undefined の場合は、必要になったときに読み取る。
   * guard を渡した場合は、貼り付ける直前に cancelled を確かめ、貼り付けたら committed にする
   */
  async #paste(
    inPlace: boolean,
    system: Blob | null | undefined,
    guard?: PasteGuard,
  ): Promise<void> {
    const clip = this.#clip;
    // 同じ位置にペーストは、エディタの中の画像だけを使うため、システムへの書き込みの結果を待たない
    // (ブラウザが許可を求めている間も貼り付けられるように)。それ以外では、書き込みの結果が決着していれば
    // 待たない。システムのクリップボードを読む場合に、利用者の操作の中で read() を呼ぶため(Safari の制約)
    const synced = !clip || inPlace ? false : (clip.syncedValue ?? (await clip.synced));
    const plan = pastePlan(inPlace, clip ? { synced } : null);
    let blob: Blob | null;
    let position: { x: number; y: number } | null = null;
    if (plan === 'internalInPlace') {
      blob = await clip!.blob;
      position = { x: clip!.x, y: clip!.y };
    } else if (plan === 'internal') {
      blob = await clip!.blob;
    } else {
      blob = system === undefined ? await readSystemImage() : system;
      if (!blob && clip) blob = await clip.blob;
    }
    if (!blob || this.#destroyed) return;
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(blob);
    } catch {
      return;
    }
    try {
      if (this.#destroyed || this.#paint79.isReadOnly()) return;
      if (guard?.cancelled) return;
      if (guard) guard.committed = true;
      position ??= pastePosition(this.#view, this.#areaSize, this.#pixelRatio, bitmap);
      await this.#paint79.paste(bitmap, position);
    } catch {
      // デコードできない画像等。利用者への通知はしない
    } finally {
      bitmap.close();
    }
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
    this.#renderZoom();
    this.#panel.applyLocale();
    this.#imageSize.applyLocale();
    this.#palette.applyLocale();
    this.#paletteDialog?.applyLocale();
    // 文字の方向と文言の長さが変わると、トリガーの位置が変わる
    this.#popups.reposition();
  }

  #applyColorScheme(): void {
    this.#root.dataset.scheme = this.#colorScheme;
    this.#paletteDialog?.applyColorScheme();
  }

  /** 編集画面の中のエディタを作る。ライブラリは、このエディタのものを共有する */
  #createNested(container: HTMLElement, size: { width: number; height: number }): Paint79Editor {
    pendingNested = { store: this.#store };
    try {
      return new Paint79Editor(container, {
        width: size.width,
        height: size.height,
        // 既定の白で開くと、保存したときにパレット画像の透明な部分(チップの間等)が白くなる
        background: null,
        pixelRatio: this.#pixelRatio,
        locale: this.#locale,
        colorScheme: this.#colorScheme,
      });
    } finally {
      pendingNested = null;
    }
  }

  /** 編集画面を開いている間、このエディタの UI を操作できなくする(フォーカスも移らない) */
  #setInert(inert: boolean): void {
    this.#popups.close({ restoreFocus: false });
    this.#editorEl.inert = inert;
  }
}
