// ライブラリの保持と、画像の読み込み・書き出し(DOM 依存)
// 仕様: docs/specs/editor.md の「パレット」、docs/specs/library-format.md
import {
  bytesToDataUrl,
  decodeDataUrl,
  LIBRARY_MAX_BYTES,
  LIBRARY_MAX_PALETTES,
  parseLibrary,
  serializeLibrary,
  STANDARD_PALETTE_ID,
  utf8ByteLength,
  type LibraryExtras,
  type PaletteEntry,
} from '../format/library.js';
import {
  exceedsPaletteImageLimit,
  generatePaletteId,
  PALETTE_IMAGE_MAX,
  PNG_HEADER_LENGTH,
  pngHeaderExceedsPaletteImageLimit,
  STANDARD_PALETTE_SIZE,
  standardPaletteChips,
  type LibrarySource,
} from './palette-logic.js';

/** ライブラリに書き出すデータ。string は受け取った文字列(読み込めない場合も、そのまま書き出す) */
type PaletteData = { kind: 'string'; value: string } | { kind: 'blob'; blob: Blob };

/** 表示と色の取得に使う画像 */
export type PaletteImage = ImageBitmap | HTMLCanvasElement;

/** 書き出す内容(画像を除いたパレット) */
interface DataEntry {
  readonly id: string;
  readonly standard: boolean;
  readonly name: string | null;
  readonly data: PaletteData | null;
}

/**
 * 保存すると上限を超える。kind は超える上限(ライブラリの個数・ライブラリの大きさ・パレットの画像の大きさ)。
 * image は、保存する画像を読み込めない場合を含む(保存すると読み込めないパレットになるため)
 */
export class PaletteLimitError extends Error {
  constructor(readonly kind: 'count' | 'size' | 'image') {
    super(
      kind === 'count'
        ? `パレットが ${LIBRARY_MAX_PALETTES} 個を超えます`
        : kind === 'size'
          ? `ライブラリの大きさが ${LIBRARY_MAX_BYTES} バイトを超えます`
          : `パレットの画像の大きさが ${PALETTE_IMAGE_MAX} ピクセルを超えるか、画像を読み込めません`,
    );
    this.name = 'PaletteLimitError';
  }
}

export interface PaletteItem {
  readonly id: string;
  readonly standard: boolean;
  /** 標準パレットでは null(UI の言語で表示する) */
  readonly name: string | null;
  /** 書き出すデータ。null は未編集の標準パレット */
  readonly data: PaletteData | null;
  /** 画像。null は読み込めないパレット */
  readonly image: PaletteImage | null;
}

/** 標準パレットの画像を描く(docs/specs/editor.md の「標準パレット」) */
export function createStandardPaletteCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = STANDARD_PALETTE_SIZE.width;
  canvas.height = STANDARD_PALETTE_SIZE.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (const chip of standardPaletteChips()) {
      ctx.fillStyle = chip.color;
      ctx.fillRect(chip.x, chip.y, chip.width, chip.height);
    }
  }
  return canvas;
}

/** 画像をデコードする。デコードできない場合と、大きさが上限を超える場合は null */
async function decodeImage(blob: Blob): Promise<ImageBitmap | null> {
  try {
    // PNG は、デコードする前にヘッダーの大きさで上限を確かめる
    const head = new Uint8Array(await blob.slice(0, PNG_HEADER_LENGTH).arrayBuffer());
    if (pngHeaderExceedsPaletteImageLimit(head)) return null;
    // 画像に埋め込まれた色空間の情報(ICC プロファイル等)は、ブラウザの既定の方法で解釈する。
    // 編集エリアの open() が完成イメージをそう読み込むため(docs/specs/api.md)、変換しないと、
    // 表示・取得する色が、編集して保存した後の色と食い違う
    const bitmap = await createImageBitmap(blob);
    if (exceedsPaletteImageLimit(bitmap.width, bitmap.height)) {
      bitmap.close();
      return null;
    }
    return bitmap;
  } catch {
    return null;
  }
}

function closeImage(image: PaletteImage | null): void {
  if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) image.close();
}

/** 乱数で id を作る(crypto.randomUUID() は非セキュアコンテキストで使えないため、getRandomValues を使う) */
function newId(used: Set<string>): string {
  for (;;) {
    const id = generatePaletteId((bytes) => crypto.getRandomValues(bytes));
    if (!used.has(id)) return id;
  }
}

export class PaletteStore {
  #items: PaletteItem[];
  #unreadable = false;
  /** 読み込みの世代。続けて読み込んだ場合に、最後のものだけを反映するために使う */
  #generation = 0;
  #loading = false;
  /** 読み込みが終わるのを待っている保存(読み込みが終わったとき、破棄したときに呼ぶ) */
  #loadWaiters: (() => void)[] = [];
  #destroyed = false;
  readonly #listeners = new Set<() => void>();
  /** 書き出したライブラリを通知する(librarychange) */
  readonly #onChange: (blob: Blob) => void;
  /** 書き出しの順序を保つ */
  #emitting: Promise<void> = Promise.resolve();
  readonly #standardImage = createStandardPaletteCanvas();
  /**
   * 読み込んだライブラリのトップレベルの未知のプロパティ。書き出すときに値のまま含める
   * (docs/specs/library-format.md の「未知のプロパティ」)
   */
  #extras: LibraryExtras = {};
  /** Blob を data URL にした結果(同じ画像を何度も変換しないため) */
  readonly #dataUrls = new WeakMap<Blob, Promise<string>>();

  constructor(onChange: (blob: Blob) => void) {
    this.#onChange = onChange;
    this.#items = [this.#standardItem(STANDARD_PALETTE_ID)];
  }

  get items(): readonly PaletteItem[] {
    return this.#items;
  }

  /** 読めないライブラリを渡された状態か */
  get unreadable(): boolean {
    return this.#unreadable;
  }

  get loading(): boolean {
    return this.#loading;
  }

  /** パレットの編集・追加・削除ができるか(読み込み中と、読めないライブラリを渡された状態ではできない) */
  get editable(): boolean {
    return !this.#loading && !this.#unreadable;
  }

  find(id: string | null): PaletteItem | undefined {
    return this.#items.find((p) => p.id === id);
  }

  /** ライブラリ・読み込み状態が変わったときに呼ぶ関数を登録する。戻り値で解除する */
  subscribe(fn: () => void): () => void {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  /** 標準パレットの画像の Blob(編集画面で開くため) */
  standardBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.#standardImage.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('標準パレットの画像を作れません'))),
        'image/png',
      );
    });
  }

  /** パレットの画像の Blob(編集画面で開くため)。読み込めないパレットでは null */
  async blobOf(item: PaletteItem): Promise<Blob | null> {
    if (!item.image) return null;
    if (!item.data) return this.standardBlob();
    if (item.data.kind === 'blob') return item.data.blob;
    const decoded = decodeDataUrl(item.data.value);
    return decoded ? new Blob([decoded.bytes], { type: decoded.mime }) : null;
  }

  /**
   * ライブラリを読み込んで差し替える(library オプション、setLibrary())。
   * 読めないライブラリの場合は、標準パレットだけにして reject する
   */
  async load(input: LibrarySource): Promise<void> {
    const generation = ++this.#generation;
    this.#loading = true;
    this.#notify();
    const current = () => generation === this.#generation && !this.#destroyed;
    // 読めないライブラリ: 標準パレットだけにして、reject する Error を返す
    const unreadable = (reason: string, cause?: unknown): Error => {
      if (current()) {
        this.#replace([this.#standardItem(STANDARD_PALETTE_ID)]);
        this.#extras = {};
        this.#unreadable = true;
      }
      return new Error(`ライブラリを読み込めません: ${reason}`, { cause });
    };
    try {
      let entries: DataEntry[];
      // LibraryInput で渡された場合は、保持するものがない
      let extras: LibraryExtras = {};
      if (input.kind === 'blob') {
        // 上限を超える大きさのライブラリは、内容を読まずに判定する
        if (input.blob.size > LIBRARY_MAX_BYTES) {
          throw unreadable(`ライブラリの大きさが ${LIBRARY_MAX_BYTES} バイトを超えています`);
        }
        // Blob.text() は、UTF-8 として正しくないバイト列を U+FFFD に置き換えて読んでしまう。
        // ライブラリは UTF-8 の JSON のため、正しくない場合は読めないライブラリとする(fatal で例外にする)
        const buffer = await input.blob.arrayBuffer();
        let text: string;
        try {
          text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
        } catch (e) {
          throw unreadable('UTF-8 として解釈できません', e);
        }
        let parsed: PaletteEntry[];
        try {
          ({ palettes: parsed, extras } = parseLibrary(text));
        } catch (e) {
          throw unreadable(e instanceof Error ? e.message : String(e), e);
        }
        entries = parsed.map((p) => ({
          id: p.id,
          standard: p.standard,
          name: p.name,
          data: p.image === null ? null : { kind: 'string', value: p.image },
        }));
      } else {
        // LibraryInput で渡されたパレットには、そのたびに新しい id を振る
        const used = new Set([STANDARD_PALETTE_ID]);
        const ids = input.items.map(() => {
          const id = newId(used);
          used.add(id);
          return id;
        });
        // LibraryInput で渡された画像は、取得したバイト列を書き出す。URL を取得できない場合は、その文字列のまま
        const data = await Promise.all(
          input.items.map((item): Promise<PaletteData> =>
            item.image instanceof Blob
              ? Promise.resolve({ kind: 'blob', blob: item.image })
              : this.#fetch(item.image),
          ),
        );
        entries = [
          { id: STANDARD_PALETTE_ID, standard: true, name: null, data: null },
          ...input.items.map((item, i) => ({
            id: ids[i]!,
            standard: false,
            name: item.name,
            data: data[i]!,
          })),
        ];
      }
      // 読み込んだライブラリを書き出したときの大きさで判定する。Blob の場合も、標準パレットを補うと
      // 元の Blob より大きくなることがある。上限以下のライブラリは、パレットを削除しても上限を超えない
      if (!(await this.#withinSizeLimit(entries, extras))) {
        throw unreadable(`書き出すと、ライブラリの大きさが ${LIBRARY_MAX_BYTES} バイトを超えます`);
      }
      const items = await Promise.all(entries.map((e) => this.#decode(e)));
      if (!current()) {
        for (const item of items) if (item.image !== this.#standardImage) closeImage(item.image);
        return;
      }
      this.#replace(items);
      this.#extras = extras;
      this.#unreadable = false;
    } catch (e) {
      // 後の呼び出しに追い越された呼び出しは、読めないライブラリであっても、ライブラリを反映せずに解決する
      if (current()) throw e;
    } finally {
      if (current()) {
        this.#loading = false;
        this.#notify();
        this.#resolveLoadWaiters();
      }
    }
  }

  /**
   * 編集画面での保存。id が null の場合は末尾に追加する。blob が null の場合は、標準パレットを
   * 未編集に戻す。undefined の場合は、画像を変えない(名前だけを変える)。
   * 保存したパレットの id を返す。保存先のパレットがライブラリから消えていた場合は null。
   * 保存するとライブラリの上限を超える場合は、保存せずに PaletteLimitError を投げる。
   * signal が中断された場合(編集画面を閉じた場合)は、保存せずに null を返す
   */
  async save(
    id: string | null,
    name: string | null,
    blob: Blob | null | undefined,
    signal?: AbortSignal,
  ): Promise<string | null> {
    // 画像を変える場合の、新しい画像とデータ
    const replacement =
      blob === undefined
        ? null
        : {
            image: blob ? await decodeImage(blob) : this.#standardImage,
            data: blob ? ({ kind: 'blob', blob } as const) : null,
          };
    // 保存すると読み込めないパレットになる画像(大きさが上限を超える、デコードできない)は、保存しない
    if (replacement && !replacement.image) throw new PaletteLimitError('image');
    const discard = () => {
      if (replacement && replacement.image !== this.#standardImage) closeImage(replacement.image);
    };
    let addedId: string | null = null;
    // 書き出して大きさを確かめている間にライブラリが変わった場合は、変わったライブラリでやり直す
    for (;;) {
      // 読み込み中は、読み込み前のライブラリで librarychange を発生させないよう、読み込み後のライブラリに保存する
      if (this.#loading && !this.#destroyed) {
        await new Promise<void>((resolve) => this.#loadWaiters.push(resolve));
        continue;
      }
      // 破棄した場合、中断された場合と、読み込んだライブラリが読めないライブラリだった場合は、保存しない
      if (this.#destroyed || signal?.aborted || this.#unreadable) {
        discard();
        return null;
      }
      const base = this.#items;
      let next: PaletteItem[];
      let old: PaletteItem | null = null;
      if (id === null) {
        if (base.length >= LIBRARY_MAX_PALETTES) {
          discard();
          throw new PaletteLimitError('count');
        }
        const used = new Set(base.map((p) => p.id));
        if (addedId === null || used.has(addedId)) addedId = newId(used);
        const added: PaletteItem = {
          id: addedId,
          standard: false,
          name,
          data: replacement?.data ?? null,
          image: replacement?.image ?? null,
        };
        next = [...base, added];
      } else {
        old = base.find((p) => p.id === id) ?? null;
        if (!old) {
          discard();
          return null;
        }
        const target: PaletteItem = old;
        const item: PaletteItem = {
          ...target,
          name: target.standard ? null : name,
          ...(replacement ?? {}),
        };
        next = base.map((p) => (p === target ? item : p));
      }
      const extras = this.#extras;
      const text = await this.#serialize(next, extras);
      if (this.#items !== base || this.#extras !== extras || this.#loading) continue;
      if (this.#destroyed || signal?.aborted) {
        discard();
        return null;
      }
      if (utf8ByteLength(text) > LIBRARY_MAX_BYTES) {
        discard();
        throw new PaletteLimitError('size');
      }
      this.#items = next;
      if (old && replacement && old.image !== this.#standardImage) closeImage(old.image);
      this.#changed(text);
      return id ?? addedId;
    }
  }

  /** パレットを削除する。標準パレットは削除できない */
  remove(id: string): void {
    const item = this.find(id);
    if (!item || item.standard) return;
    this.#items = this.#items.filter((p) => p !== item);
    if (item.image !== this.#standardImage) closeImage(item.image);
    this.#changed();
  }

  destroy(): void {
    this.#destroyed = true;
    this.#listeners.clear();
    this.#resolveLoadWaiters();
    for (const item of this.#items) if (item.image !== this.#standardImage) closeImage(item.image);
  }

  #resolveLoadWaiters(): void {
    const waiters = this.#loadWaiters;
    this.#loadWaiters = [];
    for (const resolve of waiters) resolve();
  }

  #standardItem(id: string): PaletteItem {
    return { id, standard: true, name: null, data: null, image: this.#standardImage };
  }

  async #fetch(url: string): Promise<PaletteData> {
    try {
      const res = await fetch(url);
      if (res.ok) return { kind: 'blob', blob: await res.blob() };
    } catch {
      // 取得できない URL は、読み込めないパレットとして文字列のまま残す
    }
    return { kind: 'string', value: url };
  }

  async #decode(e: DataEntry): Promise<PaletteItem> {
    const { id, standard, name, data } = e;
    if (!data) return { id, standard, name, data, image: this.#standardImage };
    let blob: Blob | null = null;
    if (data.kind === 'blob') {
      blob = data.blob;
    } else {
      const decoded = decodeDataUrl(data.value);
      if (decoded) blob = new Blob([decoded.bytes], { type: decoded.mime });
    }
    const image = blob ? await decodeImage(blob) : null;
    return { id, standard, name, data, image };
  }

  #replace(items: PaletteItem[]): void {
    for (const old of this.#items) {
      if (old.image !== this.#standardImage && !items.some((p) => p.image === old.image)) {
        closeImage(old.image);
      }
    }
    this.#items = items;
  }

  #notify(): void {
    for (const fn of [...this.#listeners]) fn();
  }

  /**
   * 利用者の操作でライブラリが変わった。表示を更新し、librarychange を発生させる。
   * text は、書き出し済みのライブラリ(保存で、上限を確かめるために書き出したもの)
   */
  #changed(text?: string): void {
    this.#notify();
    // 変わった時点のライブラリを書き出す(書き出しの途中に変わっても、その変化は次の通知に含める)
    const snapshot = this.#items;
    const extras = this.#extras;
    // 通知するまでの間に読み込み(setLibrary())が始まった場合は、通知しない。読み込み前のライブラリで
    // librarychange を発生させると、アプリケーションが渡した新しいライブラリを、古いライブラリで上書きさせるため
    const generation = this.#generation;
    this.#emitting = this.#emitting
      .then(async () => {
        if (generation !== this.#generation) return;
        const out = text ?? (await this.#serialize(snapshot, extras));
        if (this.#destroyed || generation !== this.#generation) return;
        this.#onChange(new Blob([out], { type: 'application/json' }));
      })
      // リスナーの例外等で reject したままにすると、後の通知がすべて行われなくなる。
      // 例外は握りつぶさず、ページのエラーとして報告する
      .catch((e: unknown) => reportError(e));
  }

  async #serialize(entries: readonly DataEntry[], extras: LibraryExtras): Promise<string> {
    return serializeLibrary(await Promise.all(entries.map((p) => this.#entry(p))), extras);
  }

  /** ライブラリを書き出したときの大きさが上限以下か */
  async #withinSizeLimit(entries: readonly DataEntry[], extras: LibraryExtras): Promise<boolean> {
    // data URL は元のバイト列より長いため、画像の合計が上限を超えていれば、書き出さずに判定できる
    const images = entries.reduce(
      (n, e) => n + (e.data?.kind === 'blob' ? e.data.blob.size : 0),
      0,
    );
    if (images > LIBRARY_MAX_BYTES) return false;
    return utf8ByteLength(await this.#serialize(entries, extras)) <= LIBRARY_MAX_BYTES;
  }

  async #entry(p: DataEntry): Promise<PaletteEntry> {
    let image: string | null = null;
    if (p.data?.kind === 'string') image = p.data.value;
    if (p.data?.kind === 'blob') image = await this.#dataUrl(p.data.blob);
    return { id: p.id, standard: p.standard, name: p.name, image };
  }

  #dataUrl(blob: Blob): Promise<string> {
    let url = this.#dataUrls.get(blob);
    if (!url) {
      url = blob
        .arrayBuffer()
        .then((buf) =>
          bytesToDataUrl(new Uint8Array(buf), blob.type || 'application/octet-stream'),
        );
      this.#dataUrls.set(blob, url);
    }
    return url;
  }
}
