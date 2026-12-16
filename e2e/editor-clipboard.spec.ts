// Paint79Editor のクリップボード(docs/specs/editor.md の「クリップボード」)
import { expect, test, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';
import { expectColor, pixel } from './helpers/paint';
import { drawStroke } from './helpers/pointer';

declare global {
  interface Window {
    /** システムのクリップボードの代わり。write() で書き込まれた項目、read() で返す項目 */
    __clip: {
      mode: 'ok' | 'reject' | 'none';
      written: { types: string[]; blob: Blob | null }[];
      items: { type: string; blob: Blob }[];
      reads: number;
      /** read() が結果を返すまでの時間(ミリ秒)。ブラウザが許可を求める間を再現する */
      readDelay: number;
      /** true の場合、write() が終わらない(ブラウザが許可を求めたまま) */
      writeHangs: boolean;
    };
    __image: (w: number, h: number, color: string) => Promise<Blob>;
  }
}

const RED: [number, number, number, number] = [255, 0, 0, 255];
const BLUE: [number, number, number, number] = [0, 0, 255, 255];
const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const area = (page: Page) => page.getByRole('group', { name: '描画エリア' });
const layerCount = (page: Page) => page.evaluate(() => window.paint79.getLayers().length);

/**
 * navigator.clipboard と ClipboardItem を差し替える。エンジンによって対応状況・権限の扱いが異なるため、
 * 書き込みの成功・失敗と読み取る内容を、テストから決められるようにする
 */
async function stubClipboard(page: Page, mode: 'ok' | 'reject' | 'none') {
  await page.addInitScript((mode) => {
    const state: Window['__clip'] = {
      mode,
      written: [],
      items: [],
      reads: 0,
      readDelay: 0,
      writeHangs: false,
    };
    window.__clip = state;
    window.__image = (w, h, color) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      return new Promise((r) => c.toBlob((b) => r(b!)));
    };
    class FakeItem {
      readonly types: string[];
      constructor(readonly data: Record<string, Blob | Promise<Blob>>) {
        this.types = Object.keys(data);
      }
      getType(type: string) {
        return Promise.resolve(this.data[type]!);
      }
    }
    Object.defineProperty(window, 'ClipboardItem', { value: FakeItem, configurable: true });
    const clipboard =
      mode === 'none'
        ? undefined
        : {
            async write(items: FakeItem[]) {
              if (state.mode === 'reject') throw new DOMException('denied', 'NotAllowedError');
              if (state.writeHangs) await new Promise(() => {});
              state.written = [];
              for (const item of items) {
                const blob = await item.getType('image/png').catch(() => null);
                state.written.push({ types: item.types, blob });
              }
              state.items = state.written
                .filter((w) => w.blob)
                .map((w) => ({ type: 'image/png', blob: w.blob! }));
            },
            async read() {
              state.reads++;
              if (state.readDelay) await new Promise((r) => setTimeout(r, state.readDelay));
              return state.items.map((i) => new FakeItem({ [i.type]: i.blob }));
            },
          };
    Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
  }, mode);
}

/** アクティブレイヤーの矩形を塗る */
async function fillRect(page: Page, x: number, y: number, w: number, h: number, color: string) {
  await page.evaluate(
    async ({ x, y, w, h, color }) => {
      const p = window.paint79;
      const { width, height } = p.getSize();
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
    },
    { x, y, w, h, color },
  );
}

async function menuItem(page: Page, name: string) {
  await toolbar(page).getByRole('button', { name: '選択範囲' }).click();
  await page
    .getByRole('menu', { name: '選択範囲' })
    .getByRole('menuitem', { name, exact: true })
    .click();
}

/** 描画エリアを押してフォーカスを移す(スポイトで押し、ツールを戻す) */
async function focusArea(page: Page) {
  await page.evaluate(() => window.paint79.setTool('eyedropper'));
  await drawStroke(page, [[1, 1]]);
  await page.evaluate(() => window.paint79.setTool('pen'));
  await expect(area(page)).toBeFocused();
}

/** paste イベントを伴わない Mod + V を、描画エリアに送る(エディタがタイマーで貼り付ける経路) */
async function pressPasteWithoutEvent(page: Page) {
  await page.evaluate(() => {
    const mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
    const target = window.paint79.getCanvas().closest('[aria-label="描画エリア"]')!;
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'v',
        code: 'KeyV',
        ctrlKey: !mac,
        metaKey: mac,
        bubbles: true,
        cancelable: true,
        composed: true,
      }),
    );
  });
}

/** 画像を持つ paste イベントを、描画エリアに送る */
async function dispatchImagePaste(page: Page, w: number, h: number, color: string) {
  await page.evaluate(
    async ({ w, h, color }) => {
      const blob = await window.__image(w, h, color);
      const file = new File([blob], 'image.png', { type: 'image/png' });
      const e = new Event('paste', { bubbles: true, cancelable: true, composed: true });
      // DataTransfer の構築に対応しないエンジンがあるため、同じ形のオブジェクトで代用する
      Object.defineProperty(e, 'clipboardData', {
        value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
      });
      const target = window.paint79.getCanvas().closest('[aria-label="描画エリア"]')!;
      target.dispatchEvent(e);
    },
    { w, h, color },
  );
}

/** 新しいレイヤーができるまで待つ(貼り付けは非同期) */
async function waitLayers(page: Page, count: number) {
  await expect.poll(() => layerCount(page)).toBe(count);
}

/** 描画エリアの中央に表示しているキャンバス上の点(キャンバスのピクセル。pixelRatio は 1) */
async function centerPoint(page: Page) {
  return page.evaluate(() => {
    const c = window.paint79.getCanvas();
    const a = c.closest('[aria-label="描画エリア"]')!.getBoundingClientRect();
    const r = c.getBoundingClientRect();
    const scale = r.width / c.width;
    return {
      x: (a.left + a.width / 2 - r.left) / scale,
      y: (a.top + a.height / 2 - r.top) / scale,
    };
  });
}

test.describe('システムのクリップボードに書き込める場合', () => {
  test.beforeEach(async ({ page }) => {
    await stubClipboard(page, 'ok');
    await setupEditor(page, { width: 200, height: 150, background: null });
    await fillRect(page, 20, 30, 10, 10, '#ff0000');
    await page.evaluate(() => window.paint79.selectRect(20, 30, 10, 10));
  });

  test('コピーは、PNG の画像をシステムのクリップボードに書き込む', async ({ page }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    const written = await page.evaluate(async () => {
      const w = window.__clip.written[0]!;
      const bitmap = await createImageBitmap(w.blob!);
      return { types: w.types, type: w.blob!.type, width: bitmap.width, height: bitmap.height };
    });
    expect(written).toEqual({ types: ['image/png'], type: 'image/png', width: 10, height: 10 });
  });

  test('ペーストは、システムのクリップボードの画像を、描画エリアの中央に貼り付ける', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    // ほかのアプリケーションでコピーした画像に置き換わった
    await page.evaluate(async () => {
      window.__clip.items = [{ type: 'image/png', blob: await window.__image(4, 4, '#0000ff') }];
    });
    await menuItem(page, 'ペースト');
    await waitLayers(page, 2);
    const c = await centerPoint(page);
    const x = Math.floor(c.x - 2);
    const y = Math.floor(c.y - 2);
    expect(await page.evaluate(() => window.paint79.getSelectionBounds())).toEqual({
      x,
      y,
      width: 4,
      height: 4,
    });
    expectColor(await pixel(page, x + 1, y + 1), BLUE, 0);
    expect(await page.evaluate(() => window.__clip.reads)).toBe(1);
  });

  test('システムのクリップボードに画像がなければ、エディタの中の画像を貼り付ける', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await page.evaluate(() => (window.__clip.items = []));
    await menuItem(page, 'ペースト');
    await waitLayers(page, 2);
    const b = await page.evaluate(() => window.paint79.getSelectionBounds());
    expect({ width: b!.width, height: b!.height }).toEqual({ width: 10, height: 10 });
  });

  test('同じ位置にペーストは、エディタの中の画像をコピーした位置に貼り付ける', async ({ page }) => {
    await menuItem(page, 'カット');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    expectColor(await pixel(page, 25, 35), [0, 0, 0, 0], 0);
    await menuItem(page, '同じ位置にペースト');
    await waitLayers(page, 2);
    expectColor(await pixel(page, 25, 35), RED, 0);
    expect(await page.evaluate(() => window.paint79.getSelectionBounds())).toEqual({
      x: 20,
      y: 30,
      width: 10,
      height: 10,
    });
    expect(await page.evaluate(() => window.__clip.reads)).toBe(0);
  });

  test('キーボードのペーストは、paste イベントの画像を貼り付ける', async ({ page }) => {
    await focusArea(page);
    await page.evaluate(async () => {
      const blob = await window.__image(6, 6, '#0000ff');
      const file = new File([blob], 'image.png', { type: 'image/png' });
      const e = new Event('paste', { bubbles: true, cancelable: true, composed: true });
      // DataTransfer の構築に対応しないエンジンがあるため、同じ形のオブジェクトで代用する
      Object.defineProperty(e, 'clipboardData', {
        value: { items: [{ kind: 'file', type: 'image/png', getAsFile: () => file }] },
      });
      const target = window.paint79.getCanvas().closest('[aria-label="描画エリア"]')!;
      target.dispatchEvent(e);
    });
    await waitLayers(page, 2);
    const b = await page.evaluate(() => window.paint79.getSelectionBounds());
    expect({ width: b!.width, height: b!.height }).toEqual({ width: 6, height: 6 });
  });

  test('Mod + C でコピーし、Mod + Shift + V で同じ位置に貼り付ける', async ({ page }) => {
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+c');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await page.evaluate(() => window.paint79.clearLayer());
    await page.keyboard.press('ControlOrMeta+Shift+V');
    await waitLayers(page, 2);
    expectColor(await pixel(page, 25, 35), RED, 0);
  });

  test('Mod + X でカットし、システムのクリップボードに書き込む', async ({ page }) => {
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+x');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    expectColor(await pixel(page, 25, 35), [0, 0, 0, 0], 0);
    await page.keyboard.press('ControlOrMeta+Shift+V');
    await waitLayers(page, 2);
    expectColor(await pixel(page, 25, 35), RED, 0);
  });

  test('読み取り専用モードでは、ペーストしない', async ({ page }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await page.evaluate(() => window.paint79.setReadOnly(true));
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+v');
    await page.keyboard.press('ControlOrMeta+Shift+V');
    await page.waitForTimeout(100);
    expect(await layerCount(page)).toBe(1);
  });

  test('paste イベントが届かずに貼り付けた直後でも、入力欄への貼り付けは妨げない', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await waitLayers(page, 2);
    // 続けて、レイヤー名の入力欄に貼り付ける
    const panel = page.getByRole('region', { name: 'レイヤー' });
    await panel.getByRole('button', { name: '名前を変更', exact: true }).click();
    const input = panel.getByRole('textbox', { name: 'レイヤー名' });
    await expect(input).toBeFocused();
    const prevented = await input.evaluate((el) => {
      const e = new Event('paste', { bubbles: true, cancelable: true, composed: true });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    });
    expect(prevented).toBe(false);
  });

  test('タイマーで貼り付けるものがなかった場合は、遅れて届いた paste イベントの画像を貼り付ける', async ({
    page,
  }) => {
    // エディタの中にコピーした画像がない状態で、paste イベントが遅れて届く
    // (ブラウザがクリップボードの読み取りの許可を求める場合等)
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await page.waitForTimeout(300);
    expect(await layerCount(page)).toBe(1);
    await dispatchImagePaste(page, 6, 6, '#0000ff');
    await waitLayers(page, 2);
    const b = await page.evaluate(() => window.paint79.getSelectionBounds());
    expect({ width: b!.width, height: b!.height }).toEqual({ width: 6, height: 6 });
  });

  test('システムのクリップボードへの書き込みが終わらなくても、同じ位置にペーストできる', async ({
    page,
  }) => {
    await page.evaluate(() => (window.__clip.writeHangs = true));
    await menuItem(page, 'コピー');
    await page.evaluate(() => window.paint79.clearLayer());
    await menuItem(page, '同じ位置にペースト');
    await waitLayers(page, 2);
    expectColor(await pixel(page, 25, 35), RED, 0);
  });

  test('paste イベントが届かない場合も、システムのクリップボードの画像を優先する', async ({
    page,
  }) => {
    // エディタの中の画像をシステムに書き込んだ後、ほかのアプリケーションが画像をコピーした
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await page.evaluate(async () => {
      window.__clip.items = [{ type: 'image/png', blob: await window.__image(6, 6, '#0000ff') }];
    });
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await waitLayers(page, 2);
    const b = await page.evaluate(() => window.paint79.getSelectionBounds());
    expect({ width: b!.width, height: b!.height }).toEqual({ width: 6, height: 6 });
  });

  test('システムのクリップボードを読み取る間に paste イベントが届いた場合は、その画像を 1 回だけ貼り付ける', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await page.evaluate(async () => {
      window.__clip.items = [{ type: 'image/png', blob: await window.__image(6, 6, '#0000ff') }];
      window.__clip.readDelay = 500;
    });
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await expect.poll(() => page.evaluate(() => window.__clip.reads)).toBe(1);
    await dispatchImagePaste(page, 4, 4, '#00ff00');
    await waitLayers(page, 2);
    // 読み取りが終わっても、2 回目を貼り付けない
    await page.waitForTimeout(800);
    expect(await layerCount(page)).toBe(2);
    const b = await page.evaluate(() => window.paint79.getSelectionBounds());
    expect({ width: b!.width, height: b!.height }).toEqual({ width: 4, height: 4 });
  });

  test('paste イベントが届かない場合も、続けて押したペーストをそれぞれ貼り付ける', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await focusArea(page);
    // 100 ミリ秒以内に 2 回(キーを押し続けた場合の繰り返しを含む)
    await pressPasteWithoutEvent(page);
    await pressPasteWithoutEvent(page);
    await waitLayers(page, 3);
    await page.waitForTimeout(300);
    expect(await layerCount(page)).toBe(3);
  });

  test('続けて押したペーストのそれぞれに paste イベントが届いた場合は、それぞれ 1 回ずつ貼り付ける', async ({
    page,
  }) => {
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await pressPasteWithoutEvent(page);
    await dispatchImagePaste(page, 6, 6, '#0000ff');
    await dispatchImagePaste(page, 6, 6, '#0000ff');
    await waitLayers(page, 3);
    await page.waitForTimeout(300);
    expect(await layerCount(page)).toBe(3);
  });

  test('タイマーで貼り付けた後に遅れて届いた paste イベントでは、2 回目を貼り付けない', async ({
    page,
  }) => {
    await menuItem(page, 'コピー');
    await expect.poll(() => page.evaluate(() => window.__clip.written.length)).toBe(1);
    await focusArea(page);
    await pressPasteWithoutEvent(page);
    await waitLayers(page, 2);
    await dispatchImagePaste(page, 6, 6, '#0000ff');
    await page.waitForTimeout(300);
    expect(await layerCount(page)).toBe(2);
  });
});

test.describe('システムのクリップボードに書き込めない場合', () => {
  for (const mode of ['reject', 'none'] as const) {
    test(`エディタの中の画像を貼り付け、システムのクリップボードは読まない(${mode})`, async ({
      page,
    }) => {
      await stubClipboard(page, mode);
      await setupEditor(page, { width: 200, height: 150, background: null });
      await fillRect(page, 20, 30, 10, 10, '#ff0000');
      await page.evaluate(async () => {
        window.paint79.selectRect(20, 30, 10, 10);
        if (window.__clip.mode === 'reject') {
          window.__clip.items = [
            { type: 'image/png', blob: await window.__image(4, 4, '#0000ff') },
          ];
        }
      });
      await menuItem(page, 'コピー');
      await menuItem(page, 'ペースト');
      await waitLayers(page, 2);
      const b = await page.evaluate(() => window.paint79.getSelectionBounds());
      expect({ width: b!.width, height: b!.height }).toEqual({ width: 10, height: 10 });
      expect(await page.evaluate(() => window.__clip.reads)).toBe(0);
      // キーボードのペーストも同じ
      await focusArea(page);
      await page.keyboard.press('ControlOrMeta+v');
      await waitLayers(page, 3);
    });
  }
});
