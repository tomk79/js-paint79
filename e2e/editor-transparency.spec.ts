// Paint79Editor の透明部分の表示(docs/specs/editor.md の「描画エリア」の「透明部分の表示」)
import { expect, test, type Page } from '@playwright/test';
import { screenColors, setupEditor } from './helpers/editor';
import { blobPixel, expectColor, pixel, TRANSPARENT, type RGBA } from './helpers/paint';

/** 仕様で定めるマスの 1 辺(CSS ピクセル) */
const CELL = 8;

/**
 * キャンバスの左上から縦・横に並べて調べる位置(CSS ピクセル)。マスの境界(8 の倍数)から 2 ピクセル
 * 離して、境界の両側を調べる。こうすると、マスの大きさが 8 から外れたときに、いずれかの点の色が変わる。
 * 境界の直近を避けるのは、キャンバスの位置が端数のときに、境界のぼかしにかからないようにするため
 */
const OFFSETS = [2, 6, 10, 14, 18, 22, 26, 30];

/**
 * 画面上で、キャンバスの左上の角を基準に、左上のマスが a、その隣のマスが b の
 * 1 辺 8 CSS ピクセルの市松模様が見えることを確かめる
 */
async function expectChecker(page: Page, a: RGBA, b: RGBA): Promise<void> {
  const { left, top } = await page.evaluate(() => {
    const r = window.paint79.getCanvas().getBoundingClientRect();
    return { left: r.left, top: r.top };
  });
  const points: [number, number][] = [
    ...OFFSETS.map((d): [number, number] => [d, 4]),
    ...OFFSETS.map((d): [number, number] => [4, d]),
    [12, 12],
  ];
  const colors = await screenColors(page, left, top, points);
  const mismatches = points.flatMap(([dx, dy], i) => {
    const expected = (Math.floor(dx / CELL) + Math.floor(dy / CELL)) % 2 === 0 ? a : b;
    const actual = colors[i]!;
    const ok = actual.every((v, j) => Math.abs(v - expected[j]!) <= 8);
    return ok ? [] : [`(${dx}, ${dy}): expected ${expected.join(',')} but got ${actual.join(',')}`];
  });
  expect(mismatches).toEqual([]);
}

const LIGHT_A: RGBA = [0xff, 0xff, 0xff, 255];
const LIGHT_B: RGBA = [0xcc, 0xcc, 0xcc, 255];
const DARK_A: RGBA = [0x55, 0x55, 0x55, 255];
const DARK_B: RGBA = [0x3d, 0x3d, 0x3d, 255];

test.describe('透明部分の表示', () => {
  test('明るい配色では、透明部分に白と灰色の市松模様が見える', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'light' });
    await expectChecker(page, LIGHT_A, LIGHT_B);
  });

  test('マスの大きさは、表示倍率によらず画面上で 8 CSS ピクセル', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'light' });
    const area = page.getByRole('group', { name: '描画エリア' });
    await area.focus();
    // 100% → 150% → 200%
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+=');
    await expect(page.getByRole('button', { name: '表示倍率 200%' })).toBeVisible();
    await expectChecker(page, LIGHT_A, LIGHT_B);
    // 200% → 150% → 100% → 66.7% → 50%
    for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+-');
    await expect(page.getByRole('button', { name: '表示倍率 50%' })).toBeVisible();
    await expectChecker(page, LIGHT_A, LIGHT_B);
  });

  test('暗い配色では、透明部分に暗い市松模様が見える', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'dark' });
    await expectChecker(page, DARK_A, DARK_B);
    await page.evaluate(() => window.editor.setColorScheme('light'));
    await expectChecker(page, LIGHT_A, LIGHT_B);
  });

  test("'auto' では OS の設定に従い、変わるとすぐに追従する", async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await setupEditor(page, { width: 200, height: 150, background: null });
    await expectChecker(page, DARK_A, DARK_B);
    await page.emulateMedia({ colorScheme: 'light' });
    await expectChecker(page, LIGHT_A, LIGHT_B);
  });

  test('不透明な背景色では、市松模様は見えない', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: '#ff0000' });
    const red: RGBA = [255, 0, 0, 255];
    await expectChecker(page, red, red);
  });

  test('市松模様は、キャンバスの内容と書き出す画像には含まれない', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null });
    expectColor(await pixel(page, 4, 4), TRANSPARENT);
    expectColor(await pixel(page, 12, 4), TRANSPARENT);
    expectColor(await blobPixel(page, 'window.paint79.exportPNG()', 4, 4), TRANSPARENT);
    expectColor(await blobPixel(page, 'window.paint79.exportPNG()', 12, 4), TRANSPARENT);
  });
});
