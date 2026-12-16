// コピー・カット・消去・ペースト(docs/specs/selection.md の「コピー・カット・消去」「ペースト」)
import { expect, test, type Page } from '@playwright/test';
import {
  BLACK,
  blobPixel,
  events,
  expectColor,
  pixel,
  recordEvents,
  setup,
  TRANSPARENT,
  WHITE,
} from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';
import { bounds } from './helpers/region';

declare global {
  interface Window {
    __blob: Blob;
    /** selectionchange のたびに toDataURL() で書き出した画像 */
    __shots: string[];
  }
}

const RED: [number, number, number, number] = [255, 0, 0, 255];

/** アクティブレイヤーの (x, y, width, height) を color で塗る(アンチエイリアスのない領域を作るため) */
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

/** 式が返す Blob を window.__blob に保存し、その画像の大きさと MIME タイプを返す */
async function keepBlob(page: Page, expression: string) {
  return page.evaluate(async (expr) => {
    const blob = (await (0, eval)(expr)) as Blob;
    window.__blob = blob;
    const bitmap = await createImageBitmap(blob);
    return { type: blob.type, width: bitmap.width, height: bitmap.height };
  }, expression);
}

const kept = (page: Page, x: number, y: number) => blobPixel(page, 'window.__blob', x, y);

test.describe('copy()', () => {
  test('選択範囲の境界の矩形の PNG を返し、選択されていない画素は透明にする', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    await page.evaluate(() =>
      window.paint79.selectLasso([
        { x: 10, y: 10 },
        { x: 50, y: 10 },
        { x: 10, y: 50 },
      ]),
    );
    expect(await keepBlob(page, 'window.paint79.copy()')).toEqual({
      type: 'image/png',
      width: 40,
      height: 40,
    });
    expectColor(await kept(page, 2, 2), RED, 0);
    expectColor(await kept(page, 36, 36), TRANSPARENT, 0);
  });

  test('選択範囲がない場合は、キャンバス全体を返す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 90, 70, 10, 10, '#ff0000');
    expect(await keepBlob(page, 'window.paint79.copy()')).toMatchObject({
      width: 100,
      height: 80,
    });
    expectColor(await kept(page, 95, 75), RED, 0);
  });

  test('アクティブレイヤーの画素を取る。merged では完成イメージ(背景色を含む)から取る', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: '#ffffff' });
    await fillRect(page, 0, 0, 50, 80, '#ff0000');
    await page.evaluate(() => {
      const p = window.paint79;
      p.setActiveLayer(p.addLayer());
      p.setLayerProperties(p.getActiveLayerId(), { opacity: 0.5 });
      p.selectRect(40, 0, 20, 10);
    });
    await fillRect(page, 0, 0, 100, 80, '#000000');
    await keepBlob(page, 'window.paint79.copy()');
    // アクティブレイヤーの画素そのもの(opacity は適用しない)
    expectColor(await kept(page, 5, 5), BLACK, 0);
    await keepBlob(page, 'window.paint79.copy({ merged: true })');
    // 背景の白・下のレイヤーの赤の上に、50% の黒を重ねた色
    expectColor(await kept(page, 5, 5), [128, 0, 0, 255]);
    expectColor(await kept(page, 15, 5), [128, 128, 128, 255]);
  });

  test('ドキュメント・選択範囲・履歴を変更しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 10, 10));
    await recordEvents(page, ['change', 'historychange', 'selectionchange']);
    await page.evaluate(() => window.paint79.copy());
    expect(await events(page)).toEqual([]);
  });

  test('描画中のストロークは含めない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await drawStroke(
      page,
      [
        [0, 40],
        [100, 40],
      ],
      { keepDown: true },
    );
    await keepBlob(page, 'window.paint79.copy()');
    expectColor(await kept(page, 50, 40), TRANSPARENT, 0);
  });

  test('引数の検証', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    const names = await page.evaluate(async () => {
      const p = window.paint79;
      const name = (promise: Promise<unknown>) =>
        promise.then(
          () => 'none',
          (e: Error) => e.name,
        );
      return [
        await name(p.copy({ merged: 1 as never })),
        // options がオブジェクトでない場合(docs/specs/api.md の「引数の検証」)
        await name(p.copy(42 as never)),
        await name(p.copy(null as never)),
      ];
    });
    expect(names).toEqual(['TypeError', 'TypeError', 'TypeError']);
  });
});

test.describe('cut()', () => {
  test('copy() と同じ画像を返し、選択範囲の中を透明にする(1 つの履歴)', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    await page.evaluate(() => {
      window.paint79.clearHistory();
      window.paint79.selectRect(10, 10, 20, 20);
    });
    expect(await keepBlob(page, 'window.paint79.cut()')).toMatchObject({ width: 20, height: 20 });
    expectColor(await kept(page, 0, 0), RED, 0);
    expectColor(await pixel(page, 15, 15), TRANSPARENT, 0);
    expectColor(await pixel(page, 35, 15), RED, 0);
    // 選択範囲は変更しない
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 20, height: 20 });
    await page.evaluate(() => window.paint79.undo());
    expectColor(await pixel(page, 15, 15), RED, 0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('選択範囲がない場合は、アクティブレイヤー全体を透明にする', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    expect(await keepBlob(page, 'window.paint79.cut()')).toMatchObject({
      width: 100,
      height: 80,
    });
    expectColor(await pixel(page, 99, 79), TRANSPARENT, 0);
  });

  test('ロックされたレイヤーにも適用する(API の操作)', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    await page.evaluate(async () => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { locked: true });
      p.selectRect(0, 0, 10, 10);
      await p.cut();
    });
    expectColor(await pixel(page, 5, 5), TRANSPARENT, 0);
  });
});

test.describe('選択範囲がすべてキャンバスの外にある場合', () => {
  test('copy() と cut() は Error で reject し、eraseSelection() は false を返す。レイヤーは変更しない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null });
    const r = await page.evaluate(async () => {
      const p = window.paint79;
      const c = document.createElement('canvas');
      c.width = 10;
      c.height = 10;
      c.getContext('2d')!.fillRect(0, 0, 10, 10);
      // キャンバスの外に貼り付けると、選択範囲はすべてキャンバスの外になる
      await p.paste(await new Promise<Blob>((r) => c.toBlob((b) => r(b!))), { x: 200, y: 0 });
      const name = (promise: Promise<unknown>) =>
        promise.then(
          () => 'none',
          (e: Error) => e.name,
        );
      const copy = await name(p.copy());
      const cut = await name(p.cut());
      const erased = p.eraseSelection();
      p.undo();
      return { has: p.hasSelection(), copy, cut, erased, layers: p.getLayers().length };
    });
    expect(r).toEqual({ has: false, copy: 'Error', cut: 'Error', erased: false, layers: 1 });
  });
});

test.describe('描画中のストローク', () => {
  test('描画中のレイヤーに cut() すると、ストロークを取り消してから切り取る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => window.paint79.clearHistory());
    await drawStroke(
      page,
      [
        [0, 40],
        [100, 40],
      ],
      { keepDown: true },
    );
    await page.evaluate(() => window.paint79.cut());
    // 取り消したストロークのポインターを離しても、ストロークは記録されない
    await sendPointer(page, 'pointerup', [100, 40]);
    expectColor(await pixel(page, 10, 40), TRANSPARENT, 0);
    await page.evaluate(() => window.paint79.undo());
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });
});

test.describe('eraseSelection()', () => {
  test('選択範囲の中を透明にして true を返す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    await page.evaluate(() =>
      window.paint79.selectLasso([
        { x: 0, y: 0 },
        { x: 60, y: 0 },
        { x: 0, y: 60 },
      ]),
    );
    await recordEvents(page, ['change']);
    expect(await page.evaluate(() => window.paint79.eraseSelection())).toBe(true);
    expectColor(await pixel(page, 10, 10), TRANSPARENT, 0);
    expectColor(await pixel(page, 50, 50), RED, 0);
    expect((await events(page)).length).toBe(1);
    await page.evaluate(() => window.paint79.undo());
    expectColor(await pixel(page, 10, 10), RED, 0);
  });

  test('選択範囲がない場合は、何もせずに false を返す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 100, 80, '#ff0000');
    await page.evaluate(() => window.paint79.clearHistory());
    expect(await page.evaluate(() => window.paint79.eraseSelection())).toBe(false);
    expectColor(await pixel(page, 10, 10), RED, 0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });
});

test.describe('paste()', () => {
  /** 幅 w、高さ h の、黒で塗った画像の Blob を window.__blob に作る */
  async function blackImage(page: Page, w: number, h: number) {
    await page.evaluate(
      async ({ w, h }) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        window.__blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!)));
      },
      { w, h },
    );
  }

  test('新しいレイヤーをアクティブレイヤーの 1 つ上に作って貼り付け、アクティブにする', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: '#ffffff' });
    await blackImage(page, 20, 10);
    const r = await page.evaluate(async () => {
      const p = window.paint79;
      const first = p.getActiveLayerId();
      p.addLayer({ index: 1 });
      const id = await p.paste(window.__blob);
      return {
        id,
        active: p.getActiveLayerId(),
        order: p.getLayers().map((l) => l.id),
        first,
        name: p.getLayer(id)!.name,
      };
    });
    expect(r.active).toBe(r.id);
    expect(r.order).toEqual([r.first, r.id, r.order[2]]);
    expect(r.name).toBe('レイヤー 3');
    // 既定の位置はキャンバスの中央: floor((100 - 20) / 2) = 40、floor((80 - 10) / 2) = 35
    expectColor(await pixel(page, 40, 35), BLACK, 0);
    expectColor(await pixel(page, 59, 44), BLACK, 0);
    expectColor(await pixel(page, 39, 35), WHITE, 0);
    expectColor(await pixel(page, 60, 44), WHITE, 0);
    expect(await bounds(page)).toEqual({ x: 40, y: 35, width: 20, height: 10 });
  });

  test('options.x, options.y の位置に貼り付ける。選択範囲はキャンバスの外を含む画像の矩形', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await blackImage(page, 20, 10);
    await page.evaluate(() => window.paint79.paste(window.__blob, { x: -5, y: 75 }));
    expectColor(await pixel(page, 0, 75), BLACK, 0);
    expectColor(await pixel(page, 14, 79), BLACK, 0);
    expectColor(await pixel(page, 15, 75), TRANSPARENT, 0);
    expect(await bounds(page)).toEqual({ x: 0, y: 75, width: 15, height: 5 });
  });

  test('1 つの履歴になり、アンドゥするとレイヤー・アクティブレイヤー・選択範囲が戻る', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await blackImage(page, 20, 10);
    const r = await page.evaluate(async () => {
      const p = window.paint79;
      const active = p.getActiveLayerId();
      p.selectRect(0, 0, 5, 5);
      await p.paste(window.__blob);
      p.undo();
      return {
        layers: p.getLayers().length,
        active: p.getActiveLayerId() === active,
        bounds: p.getSelectionBounds(),
        canUndo: p.canUndo(),
      };
    });
    expect(r).toEqual({
      layers: 1,
      active: true,
      bounds: { x: 0, y: 0, width: 5, height: 5 },
      canUndo: false,
    });
  });

  test('copy() の画像を、同じ位置に貼り付けられる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 30, 20, 10, 10, '#ff0000');
    await page.evaluate(async () => {
      const p = window.paint79;
      p.selectRect(30, 20, 10, 10);
      const { x, y } = p.getSelectionBounds()!;
      const blob = await p.copy();
      p.clearLayer();
      await p.paste(blob, { x, y });
    });
    expectColor(await pixel(page, 30, 20), RED, 0);
    expectColor(await pixel(page, 39, 29), RED, 0);
    expectColor(await pixel(page, 40, 30), TRANSPARENT, 0);
  });

  test('引数の検証', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await blackImage(page, 2, 2);
    const names = await page.evaluate(async () => {
      const p = window.paint79;
      const name = (promise: Promise<unknown>) =>
        promise.then(
          () => 'none',
          (e: Error) => e.name,
        );
      return [
        await name(p.paste(window.__blob, { x: 1.5 })),
        await name(p.paste(window.__blob, { y: '1' as never })),
        await name(p.paste(1 as never)),
        await name(p.paste(window.__blob, 42 as never)),
        await name(p.paste(window.__blob, null as never)),
      ];
    });
    expect(names).toEqual(['RangeError', 'TypeError', 'TypeError', 'TypeError', 'TypeError']);
    // 不正な options では、レイヤーを作らない
    expect(await page.evaluate(() => window.paint79.getLayers().length)).toBe(1);
  });

  test('別オリジンの画像を CORS の許可なしに読み込んだ場合は Error で、状態を変更しない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80 });
    const r = await page.evaluate(async () => {
      const img = new Image();
      img.src = `http://127.0.0.1:${location.port}/test/fixtures/paint79-v1.png`;
      await img.decode();
      const error = await window.paint79.paste(img).then(
        () => 'none',
        (e: Error) => e.name,
      );
      return { error, layers: window.paint79.getLayers().length };
    });
    expect(r).toEqual({ error: 'Error', layers: 1 });
  });
});

test.describe('浮いた状態の終了(レビューで見つかった抜け)', () => {
  test('cut() の後は浮いた状態が終わり、キャンバスの外に出ていた画素は戻らない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRect(page, 0, 0, 20, 10, '#ff0000');
    await page.evaluate(async () => {
      const p = window.paint79;
      p.selectRect(0, 0, 20, 10);
      // 半分(x: -10〜-1)をキャンバスの外に出し、浮いた状態にする
      p.moveSelectedPixels(-10, 0);
      await p.cut();
      // 浮いた状態が続いていれば、外に出ていた画素が x: 10〜19 に戻る
      p.moveSelectedPixels(20, 0);
    });
    expectColor(await pixel(page, 15, 5), TRANSPARENT, 0);
  });
});

test.describe('selectionchange のリスナーでの書き出し', () => {
  /** selectionchange のたびに、完成イメージを書き出して保存する */
  async function recordShots(page: Page) {
    await page.evaluate(() => {
      window.__shots = [];
      window.paint79.on('selectionchange', () => {
        window.__shots.push(window.paint79.toDataURL());
      });
    });
  }
  const shotPixel = (page: Page, i: number, x: number, y: number) =>
    blobPixel(page, `fetch(window.__shots[${i}]).then((r) => r.blob())`, x, y);

  test('paste() とアンドゥでは、変更後の画像を書き出す', async ({ page }) => {
    await setup(page, { width: 40, height: 30, background: null });
    await page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, 4, 4);
      window.__blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!)));
    });
    await recordShots(page);
    await page.evaluate(() => window.paint79.paste(window.__blob, { x: 2, y: 2 }));
    await page.evaluate(() => window.paint79.undo());
    expect(await page.evaluate(() => window.__shots.length)).toBe(2);
    expectColor(await shotPixel(page, 0, 3, 3), RED, 0);
    expectColor(await shotPixel(page, 1, 3, 3), TRANSPARENT, 0);
  });

  test('resize() では、変更後の画像を書き出す', async ({ page }) => {
    await setup(page, { width: 40, height: 30, background: null });
    await fillRect(page, 0, 0, 40, 30, '#ff0000');
    await page.evaluate(() => window.paint79.selectRect(5, 5, 10, 10));
    await recordShots(page);
    await page.evaluate(() => window.paint79.resize(20, 16));
    expect(await page.evaluate(() => window.__shots.length)).toBe(1);
    expectColor(await shotPixel(page, 0, 10, 8), RED, 0);
  });
});
