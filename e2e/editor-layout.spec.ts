// Paint79Editor のレイアウトと描画エリア(docs/specs/editor.md の「レイアウト」「描画エリア」)
import { expect, test, type Page } from '@playwright/test';
import { COMPACT, resizeContainer, setupEditor, STANDARD } from './helpers/editor';
import { BLACK, expectColor, pixel, WHITE } from './helpers/paint';
import { drawStroke } from './helpers/pointer';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });

/** 描画エリアと、表示されているキャンバスの位置・大きさ */
const geometry = (page: Page) =>
  page.evaluate(() => {
    const c = window.paint79.getCanvas();
    const area = c.closest('[aria-label="描画エリア"]')!.getBoundingClientRect();
    const r = c.getBoundingClientRect();
    return {
      area: { x: area.x, y: area.y, w: area.width, h: area.height },
      canvas: { x: r.x, y: r.y, w: r.width, h: r.height },
      size: [c.style.width, c.style.height],
    };
  });

test.describe('レイアウトの切り替え', () => {
  test('標準レイアウト: レイヤーパネルを常に表示し、ツールバーのすべての項目を表示する', async ({
    page,
  }) => {
    await setupEditor(page, {}, STANDARD);
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: 'やり直す' })).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: 'レイヤー' })).toBeHidden();
    await expect(toolbar(page).getByRole('button', { name: 'その他' })).toBeHidden();
  });

  test('コンパクトレイアウト: パネルを隠し、レイヤー・その他のボタンを表示する', async ({
    page,
  }) => {
    await setupEditor(page, {}, COMPACT);
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'レイヤー' })).toBeHidden();
    for (const name of [
      '描画ツール',
      '消しゴム',
      'スポイト',
      '線の太さ',
      '元に戻す',
      'レイヤー',
      'その他',
    ]) {
      await expect(toolbar(page).getByRole('button', { name, exact: true })).toBeVisible();
    }
    await expect(toolbar(page).getByLabel('描画色')).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: 'やり直す' })).toBeHidden();
  });

  test('判定の境界: 幅 640px 以上かつ高さ 480px 以上で標準', async ({ page }) => {
    await setupEditor(page, {}, { width: 640, height: 480 });
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeVisible();
    await resizeContainer(page, { width: 639, height: 480 });
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeHidden();
    await resizeContainer(page, { width: 1000, height: 479 });
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeHidden();
    await resizeContainer(page, { width: 1000, height: 480 });
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeVisible();
  });

  test('判定の境界: 端数のある大きさでも、表示と操作のレイアウトが一致する', async ({ page }) => {
    for (const size of [
      { width: 639.6, height: 600 },
      { width: 800, height: 479.6 },
    ]) {
      await setupEditor(page, {}, size);
      // コンパクトレイアウトの表示で、重ねて開いたパネルをモーダルなダイアログとして扱う
      await toolbar(page).getByRole('button', { name: 'レイヤー', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'レイヤー' })).toBeVisible();
    }
  });

  test('ウィンドウではなく、親要素の大きさで判定する', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await setupEditor(page, {}, COMPACT);
    await expect(toolbar(page).getByRole('button', { name: 'その他' })).toBeVisible();
  });

  test('切り替えても、ツール・描画色・アクティブレイヤーは変わらない', async ({ page }) => {
    await setupEditor(page, {}, STANDARD);
    await page.evaluate(() => {
      const p = window.paint79;
      p.setTool('eraser');
      p.setColor('#123456');
      p.setActiveLayer(p.addLayer());
    });
    const state = () =>
      page.evaluate(() => {
        const p = window.paint79;
        return [p.getTool(), p.getColor(), p.getActiveLayerId()];
      });
    const before = await state();
    await resizeContainer(page, COMPACT);
    await expect(toolbar(page).getByRole('button', { name: 'その他' })).toBeVisible();
    expect(await state()).toEqual(before);
  });
});

test.describe('描画エリア', () => {
  test('キャンバスは拡大せず、描画エリアの中央に表示する', async ({ page }) => {
    await setupEditor(page, { width: 100, height: 60 }, STANDARD);
    const g = await geometry(page);
    expect(g.canvas.w).toBeCloseTo(100, 0);
    expect(g.canvas.h).toBeCloseTo(60, 0);
    expect(g.canvas.x - g.area.x).toBeCloseTo((g.area.w - 100) / 2, 0);
    expect(g.canvas.y - g.area.y).toBeCloseTo((g.area.h - 60) / 2, 0);
  });

  test('描画エリアより大きいキャンバスは、縦横比を保って縮小し、中央に表示する', async ({
    page,
  }) => {
    await setupEditor(page, { width: 2000, height: 1000 }, STANDARD);
    const g = await geometry(page);
    const scale = Math.min(1, g.area.w / 2000, g.area.h / 1000);
    expect(g.canvas.w).toBeCloseTo(2000 * scale, 0);
    expect(g.canvas.h).toBeCloseTo(1000 * scale, 0);
    expect(g.canvas.x - g.area.x).toBeCloseTo((g.area.w - g.canvas.w) / 2, 0);
    expect(g.canvas.y - g.area.y).toBeCloseTo((g.area.h - g.canvas.h) / 2, 0);
    // キャンバスサイズは変えない
    expect(g.size).toEqual(['2000px', '1000px']);
  });

  test('縮小して表示している場合も、表示されている位置に描画する', async ({ page }) => {
    await setupEditor(page, { width: 1000, height: 1000, lineWidth: 20 }, STANDARD);
    const g = await geometry(page);
    const scale = g.canvas.w / 1000;
    expect(scale).toBeLessThan(1);
    // 表示上の (100, 100) から (300, 100) に線を引く(drawStroke にはキャンバスのピクセル座標を渡す)
    await drawStroke(page, [
      [100 / scale, 100 / scale],
      [300 / scale, 100 / scale],
    ]);
    expectColor(await pixel(page, 200 / scale, 100 / scale), BLACK);
    expectColor(await pixel(page, 200 / scale, 300 / scale), WHITE);
  });

  test('描画エリアの大きさが変わったとき、表示倍率を計算し直す。キャンバスサイズは変えない', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    expect((await geometry(page)).canvas.w).toBeCloseTo(400, 0);
    await resizeContainer(page, { width: 300, height: 600 });
    await expect.poll(async () => Math.round((await geometry(page)).canvas.w)).toBe(300);
    expect((await geometry(page)).size).toEqual(['400px', '300px']);
  });

  test('resize() でキャンバスサイズが変わったとき、表示倍率を計算し直す', async ({ page }) => {
    await setupEditor(page, { width: 100, height: 100 }, STANDARD);
    await page.evaluate(() => window.paint79.resize(3000, 100));
    const g = await geometry(page);
    expect(g.canvas.w).toBeCloseTo(g.area.w, 0);
    expect(g.canvas.x).toBeCloseTo(g.area.x, 0);
  });
});

test.describe('操作項目の大きさ', () => {
  for (const [name, size] of [
    ['標準レイアウト', STANDARD],
    ['コンパクトレイアウト', COMPACT],
  ] as const) {
    test(`${name}: ポインターで操作する項目は 44 x 44 CSS ピクセル以上`, async ({ page }) => {
      await setupEditor(page, { width: 100, height: 100 }, size);
      if (size === COMPACT) {
        await toolbar(page).getByRole('button', { name: 'レイヤー', exact: true }).click();
      }
      const small = await page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        return [...root.querySelectorAll<HTMLElement>('button, input, select')]
          .filter((el) => el.getClientRects().length > 0)
          .map((el) => {
            // ラベルで包んだ入力欄は、ラベル全体を押せる
            const r = (el.closest('label') ?? el).getBoundingClientRect();
            return {
              label: el.getAttribute('aria-label') ?? el.textContent,
              w: r.width,
              h: r.height,
            };
          })
          .filter((r) => r.w < 44 || r.h < 44);
      });
      expect(small).toEqual([]);
    });
  }
});
