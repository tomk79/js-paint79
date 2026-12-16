// 選択範囲による描画の制限(docs/specs/selection.md の「描画の制限」)
import { expect, test, type Page } from '@playwright/test';
import { BLACK, expectColor, pixel, setup, TRANSPARENT } from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';

/** アクティブレイヤーを、全体を塗った画像で置き換える(消しゴムの確認用) */
async function fillActiveLayer(page: Page, color: string): Promise<void> {
  await page.evaluate(async (color) => {
    const p = window.paint79;
    const { width, height } = p.getSize();
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
  }, color);
}

/** 左半分(x が 0〜49)を選択し、横一直線のストロークを左端から右端まで描く */
async function strokeAcross(page: Page, tool: string): Promise<void> {
  await page.evaluate((tool) => {
    window.paint79.setTool(tool as never);
    window.paint79.setLineWidth(16);
    window.paint79.selectRect(0, 0, 50, 80);
  }, tool);
  await drawStroke(
    page,
    [
      [5, 40],
      [30, 40],
      [60, 40],
      [95, 40],
    ],
    { pointerType: 'pen', pressure: 1 },
  );
  // 水彩の乾燥を待たずに乾かす(書き出しの前に一気に乾かす)
  await page.evaluate(() => window.paint79.toDataURL());
}

const alpha = async (page: Page, x: number, y: number) => (await pixel(page, x, y))[3];

test.describe('描画の制限', () => {
  test('ペンは、選択範囲の中の画素だけを変更する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await strokeAcross(page, 'pen');
    expectColor(await pixel(page, 30, 40), BLACK);
    expectColor(await pixel(page, 49, 40), BLACK, 0);
    expectColor(await pixel(page, 50, 40), TRANSPARENT, 0);
    expectColor(await pixel(page, 80, 40), TRANSPARENT, 0);
  });

  test('消しゴムは、選択範囲の中の画素だけを透明にする', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillActiveLayer(page, '#000000');
    await strokeAcross(page, 'eraser');
    expect(await alpha(page, 30, 40)).toBe(0);
    expectColor(await pixel(page, 50, 40), BLACK, 0);
    expectColor(await pixel(page, 80, 40), BLACK, 0);
  });

  for (const tool of ['pencil', 'gpen', 'watercolor']) {
    test(`${tool}: 選択範囲の外の画素は変更しない`, async ({ page }) => {
      await setup(page, { width: 100, height: 80, background: null });
      await strokeAcross(page, tool);
      expect(await alpha(page, 30, 40)).toBeGreaterThan(0);
      for (const x of [50, 55, 70, 90]) {
        for (const y of [32, 40, 48]) expect(await alpha(page, x, y)).toBe(0);
      }
    });
  }

  test('投げ縄の選択範囲でも制限する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => {
      window.paint79.setLineWidth(30);
      // 左上の三角形
      window.paint79.selectLasso([
        { x: 0, y: 0 },
        { x: 60, y: 0 },
        { x: 0, y: 60 },
      ]);
    });
    await drawStroke(page, [
      [10, 10],
      [40, 40],
    ]);
    expectColor(await pixel(page, 15, 15), BLACK);
    expectColor(await pixel(page, 38, 38), TRANSPARENT, 0);
  });

  test('ストロークを描き始めた時点の選択範囲を使う', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => {
      window.paint79.setLineWidth(16);
      window.paint79.selectRect(0, 0, 50, 80);
    });
    await drawStroke(
      page,
      [
        [5, 40],
        [30, 40],
      ],
      { keepDown: true },
    );
    await page.evaluate(() => window.paint79.deselect());
    // 同じ ID の pointerdown は離したものとして扱われるため、続きは move と up だけで送る
    await sendPointer(page, 'pointermove', [60, 40]);
    await sendPointer(page, 'pointermove', [95, 40]);
    await sendPointer(page, 'pointerup', [95, 40]);
    expectColor(await pixel(page, 30, 40), BLACK);
    expectColor(await pixel(page, 80, 40), TRANSPARENT, 0);
    // 次のストロークからは、選択範囲がないため制限しない
    await drawStroke(page, [
      [60, 20],
      [95, 20],
    ]);
    expectColor(await pixel(page, 80, 20), BLACK);
  });

  test('アンドゥすると、ストロークの前の画素と選択範囲に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await strokeAcross(page, 'pen');
    await page.evaluate(() => window.paint79.selectRect(60, 0, 10, 10));
    await page.evaluate(() => window.paint79.undo());
    expectColor(await pixel(page, 30, 40), TRANSPARENT, 0);
    expect(await page.evaluate(() => window.paint79.getSelectionBounds())).toEqual({
      x: 0,
      y: 0,
      width: 50,
      height: 80,
    });
  });

  test('API による操作は、選択範囲によって制限しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 50, 80));
    await fillActiveLayer(page, '#000000');
    expectColor(await pixel(page, 80, 40), BLACK, 0);
    await page.evaluate(() => window.paint79.clearLayer());
    expectColor(await pixel(page, 30, 40), TRANSPARENT, 0);
  });

  test('ポインターを動かさずに離した点も、選択範囲の外には描かない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => {
      window.paint79.setLineWidth(20);
      window.paint79.selectRect(0, 0, 50, 80);
    });
    await sendPointer(page, 'pointerdown', [50, 40]);
    await sendPointer(page, 'pointerup', [50, 40]);
    expectColor(await pixel(page, 45, 40), BLACK);
    expectColor(await pixel(page, 55, 40), TRANSPARENT, 0);
  });
});
