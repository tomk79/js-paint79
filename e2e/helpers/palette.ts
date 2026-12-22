// E2E テスト用ヘルパー: Paint79Editor のパレット
import { expect, type Locator, type Page } from '@playwright/test';

/** 塗る矩形: [x, y, 幅, 高さ, 色] */
export type Rect = [number, number, number, number, string];

/** ライブラリの中のパレット(docs/specs/library-format.md) */
export interface SetEntry {
  id: string;
  standard?: boolean;
  name?: string;
  /** data URL、または __palettePng で作る画像の指定 */
  image: string | null | { width: number; height: number; rects: Rect[] };
}

declare global {
  interface Window {
    /** 透明な画像に矩形を塗った PNG の Blob を作る */
    __palettePng: (width: number, height: number, rects: Rect[]) => Promise<Blob>;
    __dataUrl: (blob: Blob) => Promise<string>;
    /** ライブラリの Blob を作る。extras は、トップレベルに足す未知のプロパティ */
    __library: (
      palettes: SetEntry[],
      version?: number,
      extras?: Record<string, unknown>,
    ) => Promise<Blob>;
    __libraryEvents: { library: Blob }[];
  }
}

/** ページに、テスト用の画像・ライブラリを作る関数を用意する */
export async function installPaletteHelpers(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__palettePng = (width, height, rects) =>
      new Promise((resolve, reject) => {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d')!;
        for (const [x, y, w, h, color] of rects) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, w, h);
        }
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png');
      });
    window.__dataUrl = (blob) =>
      new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.readAsDataURL(blob);
      });
    window.__library = async (palettes, version = 1, extras = {}) => {
      const list = [];
      for (const p of palettes) {
        const image =
          p.image && typeof p.image === 'object'
            ? await window.__dataUrl(
                await window.__palettePng(p.image.width, p.image.height, p.image.rects),
              )
            : p.image;
        list.push({ ...p, image });
      }
      const text = JSON.stringify({
        format: 'paint79-library',
        version,
        palettes: list,
        ...extras,
      });
      return new Blob([text], { type: 'application/json' });
    };
    window.__libraryEvents = [];
  });
}

/** librarychange を window.__libraryEvents に記録する */
export async function recordLibraryEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__libraryEvents = [];
    window.editor.on('librarychange', (e) => window.__libraryEvents.push(e));
  });
}

/** 記録した librarychange のライブラリを、JSON として解析して返す */
export async function libraryEvents(
  page: Page,
): Promise<{ format: string; version: number; palettes: SetEntry[]; [key: string]: unknown }[]> {
  return page.evaluate(async () =>
    Promise.all(window.__libraryEvents.map(async (e) => JSON.parse(await e.library.text()))),
  );
}

export function colorButton(page: Page): Locator {
  return page.getByRole('toolbar').first().getByRole('button', { name: '描画色' });
}

export function palettePopover(page: Page): Locator {
  return page.getByRole('dialog', { name: 'パレット' });
}

export async function openPalette(page: Page): Promise<Locator> {
  await colorButton(page).click();
  const popover = palettePopover(page);
  await expect(popover).toBeVisible();
  return popover;
}

/** パレット画像の、画像のピクセル座標 (x, y) の中心のクライアント座標 */
export async function imagePoint(image: Locator, x: number, y: number) {
  return image.evaluate(
    (el, [x, y]) => {
      const canvas = el as HTMLCanvasElement;
      const r = canvas.getBoundingClientRect();
      return {
        x: r.left + ((x! + 0.5) * r.width) / canvas.width,
        y: r.top + ((y! + 0.5) * r.height) / canvas.height,
      };
    },
    [x, y],
  );
}

/** 標準パレットの列 c・行 r のチップの中心(画像のピクセル座標) */
export function chip(c: number, r: number): [number, number] {
  return [12 + 24 * c, 12 + 24 * r];
}

/** パレット画像の (x, y) をマウスで押して離す */
export async function clickImage(page: Page, image: Locator, x: number, y: number) {
  const p = await imagePoint(image, x, y);
  await page.mouse.click(p.x, p.y);
}

/** パレット画像に、合成した PointerEvent を送る */
export async function dispatchImagePointer(
  image: Locator,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  x: number,
  y: number,
  init: { pointerId?: number; pointerType?: string; button?: number; buttons?: number } = {},
) {
  const p = await imagePoint(image, x, y);
  await image.evaluate(
    (el, { type, p, init }) => {
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerId: init.pointerId ?? 1,
          pointerType: init.pointerType ?? 'mouse',
          isPrimary: true,
          clientX: p.x,
          clientY: p.y,
          button: init.button ?? (type === 'pointerdown' || type === 'pointerup' ? 0 : -1),
          buttons: init.buttons ?? (type === 'pointerdown' || type === 'pointermove' ? 1 : 0),
        }),
      );
    },
    { type, p, init },
  );
}

export async function getColor(page: Page): Promise<string> {
  return page.evaluate(() => window.paint79.getColor());
}
