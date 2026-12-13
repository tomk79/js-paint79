// パレットの一式の保持と、画像の読み込み・書き出し(DOM 依存)
// 仕様: docs/specs/editor.md の「パレット」、docs/specs/palette-format.md
import {
  bytesToDataUrl,
  decodeDataUrl,
  parsePaletteSet,
  serializePaletteSet,
  STANDARD_PALETTE_ID,
  type PaletteEntry,
} from '../format/palette-set.js';
import {
  exceedsPaletteImageLimit,
  generatePaletteId,
  PNG_HEADER_LENGTH,
  pngHeaderExceedsPaletteImageLimit,
  STANDARD_PALETTE_SIZE,
  standardPaletteChips,
  type PaletteInput,
} from './palette-logic.js';

/** 一式に書き出すデータ。string は受け取った文字列(読み込めない場合も、そのまま書き出す) */
type PaletteData = { kind: 'string'; value: string } | { kind: 'blob'; blob: Blob };

/** 表示と色の取得に使う画像 */
export type PaletteImage = ImageBitmap | HTMLCanvasElement;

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
    // 保存した色のまま取得できるよう、色空間の変換をしない(Paint79 のレイヤー画像と同じ)
    const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none' });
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
  #destroyed = false;
  readonly #listeners = new Set<() => void>();
  /** 書き出した一式を通知する(palettechange) */
  readonly #onChange: (blob: Blob) => void;
  /** 書き出しの順序を保つ */
  #emitting: Promise<void> = Promise.resolve();
  readonly #standardImage = createStandardPaletteCanvas();
  /** Blob を data URL にした結果(同じ画像を何度も変換しないため) */
  readonly #dataUrls = new WeakMap<Blob, Promise<string>>();

  constructor(onChange: (blob: Blob) => void) {
    this.#onChange = onChange;
    this.#items = [this.#standardItem(STANDARD_PALETTE_ID)];
  }

  get items(): readonly PaletteItem[] {
    return this.#items;
  }

  /** 読めない一式を渡された状態か */
  get unreadable(): boolean {
    return this.#unreadable;
  }

  get loading(): boolean {
    return this.#loading;
  }

  /** パレットの編集・追加・削除ができるか(読み込み中と、読めない一式を渡された状態ではできない) */
  get editable(): boolean {
    return !this.#loading && !this.#unreadable;
  }

  find(id: string | null): PaletteItem | undefined {
    return this.#items.find((p) => p.id === id);
  }

  /** 一式・読み込み状態が変わったときに呼ぶ関数を登録する。戻り値で解除する */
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
   * 一式を読み込んで差し替える(palettes オプション、setPalettes())。
   * 読めない一式の場合は、標準パレットだけにして reject する
   */
  async load(input: PaletteInput): Promise<void> {
    const generation = ++this.#generation;
    this.#loading = true;
    this.#notify();
    const current = () => generation === this.#generation && !this.#destroyed;
    try {
      let entries: {
        id: string;
        standard: boolean;
        name: string | null;
        data: PaletteData | null;
      }[];
      if (input.kind === 'set') {
        let parsed: PaletteEntry[];
        try {
          parsed = parsePaletteSet(await input.blob.text());
        } catch (e) {
          if (current()) {
            this.#replace([this.#standardItem(STANDARD_PALETTE_ID)]);
            this.#unreadable = true;
          }
          throw new Error(
            `パレットの一式を読み込めません: ${e instanceof Error ? e.message : String(e)}`,
            { cause: e },
          );
        }
        entries = parsed.map((p) => ({
          id: p.id,
          standard: p.standard,
          name: p.name,
          data: p.image === null ? null : { kind: 'string', value: p.image },
        }));
      } else {
        // 配列で渡されたパレットには、そのたびに新しい id を振る
        const used = new Set([STANDARD_PALETTE_ID]);
        const ids = input.items.map(() => {
          const id = newId(used);
          used.add(id);
          return id;
        });
        // 配列で渡された画像は、取得したバイト列を書き出す。URL を取得できない場合は、その文字列のまま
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
      const items = await Promise.all(entries.map((e) => this.#decode(e)));
      if (!current()) {
        for (const item of items) if (item.image !== this.#standardImage) closeImage(item.image);
        return;
      }
      this.#replace(items);
      this.#unreadable = false;
    } finally {
      if (current()) {
        this.#loading = false;
        this.#notify();
      }
    }
  }

  /**
   * 編集画面での保存。id が null の場合は末尾に追加する。blob が null の場合は、標準パレットを
   * 未編集に戻す。undefined の場合は、画像を変えない(名前だけを変える)。
   * 保存したパレットの id を返す。保存先のパレットが一式から消えていた場合は null
   */
  async save(
    id: string | null,
    name: string | null,
    blob: Blob | null | undefined,
  ): Promise<string | null> {
    if (blob === undefined) {
      const old = this.find(id);
      if (!old || this.#destroyed) return null;
      this.#items = this.#items.map((p) =>
        p === old ? { ...old, name: old.standard ? null : name } : p,
      );
      this.#changed();
      return old.id;
    }
    const image = blob ? await decodeImage(blob) : this.#standardImage;
    const data: PaletteData | null = blob ? { kind: 'blob', blob } : null;
    if (this.#destroyed) return null;
    if (id === null) {
      const newItem: PaletteItem = {
        id: newId(new Set(this.#items.map((p) => p.id))),
        standard: false,
        name,
        data,
        image,
      };
      this.#items = [...this.#items, newItem];
      this.#changed();
      return newItem.id;
    }
    const index = this.#items.findIndex((p) => p.id === id);
    const old = this.#items[index];
    if (!old) {
      if (image !== this.#standardImage) closeImage(image);
      return null;
    }
    const next: PaletteItem = { ...old, name: old.standard ? null : name, data, image };
    this.#items = this.#items.map((p, i) => (i === index ? next : p));
    if (old.image !== this.#standardImage) closeImage(old.image);
    this.#changed();
    return id;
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
    for (const item of this.#items) if (item.image !== this.#standardImage) closeImage(item.image);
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

  async #decode(e: {
    id: string;
    standard: boolean;
    name: string | null;
    data: PaletteData | null;
  }): Promise<PaletteItem> {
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

  /** 利用者の操作で一式が変わった。表示を更新し、palettechange を発生させる */
  #changed(): void {
    this.#notify();
    // 変わった時点の一式を書き出す(書き出しの途中に変わっても、その変化は次の通知に含める)
    const snapshot = this.#items;
    this.#emitting = this.#emitting.then(async () => {
      const entries = await Promise.all(snapshot.map((p) => this.#entry(p)));
      if (this.#destroyed) return;
      const text = serializePaletteSet(entries);
      this.#onChange(new Blob([text], { type: 'application/json' }));
    });
  }

  async #entry(p: PaletteItem): Promise<PaletteEntry> {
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
