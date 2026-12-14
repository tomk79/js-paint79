// Paint79Editor の透明部分の表示(docs/specs/editor.md の「描画エリア」の「透明部分の表示」)
import { expect, test, type Page } from '@playwright/test';
import { screenPixel, setupEditor } from './helpers/editor';
import { blobPixel, expectColor, pixel, TRANSPARENT, type RGBA } from './helpers/paint';

/**
 * キャンバスの左上の 4 つのマス(1 辺 8 CSS ピクセル)の中心の、画面に表示されている色を返す。
 * 順に、左上・右上・左下・右下。マスの境界から離れた位置を調べるため、アンチエイリアスの影響を受けない
 */
async function checkerCells(page: Page): Promise<RGBA[]> {
  const r = await page.evaluate(() => {
    const { left, top } = window.paint79.getCanvas().getBoundingClientRect();
    return { left, top };
  });
  const points: [number, number][] = [
    [4, 4],
    [12, 4],
    [4, 12],
    [12, 12],
  ];
  const result: RGBA[] = [];
  for (const [dx, dy] of points) result.push(await screenPixel(page, r.left + dx, r.top + dy));
  return result;
}

/** 左上のマスが a、その隣のマスが b の市松模様であることを確かめる */
function expectChecker(cells: RGBA[], a: RGBA, b: RGBA): void {
  expectColor(cells[0]!, a);
  expectColor(cells[1]!, b);
  expectColor(cells[2]!, b);
  expectColor(cells[3]!, a);
}

const LIGHT_A: RGBA = [0xff, 0xff, 0xff, 255];
const LIGHT_B: RGBA = [0xcc, 0xcc, 0xcc, 255];
const DARK_A: RGBA = [0x55, 0x55, 0x55, 255];
const DARK_B: RGBA = [0x3d, 0x3d, 0x3d, 255];

test.describe('透明部分の表示', () => {
  test('明るい配色では、透明部分に白と灰色の市松模様が見える', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'light' });
    expectChecker(await checkerCells(page), LIGHT_A, LIGHT_B);
  });

  test('マスの大きさは、表示倍率によらず画面上で 8 CSS ピクセル', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'light' });
    const area = page.getByRole('group', { name: '描画エリア' });
    await area.focus();
    // 100% → 150% → 200%
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+=');
    await expect(page.getByRole('button', { name: '表示倍率 200%' })).toBeVisible();
    expectChecker(await checkerCells(page), LIGHT_A, LIGHT_B);
    // 200% → 150% → 100% → 66.7% → 50%
    for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+-');
    await expect(page.getByRole('button', { name: '表示倍率 50%' })).toBeVisible();
    expectChecker(await checkerCells(page), LIGHT_A, LIGHT_B);
  });

  test('暗い配色では、透明部分に暗い市松模様が見える', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null, colorScheme: 'dark' });
    expectChecker(await checkerCells(page), DARK_A, DARK_B);
    await page.evaluate(() => window.editor.setColorScheme('light'));
    expectChecker(await checkerCells(page), LIGHT_A, LIGHT_B);
  });

  test("'auto' では OS の設定に従い、変わるとすぐに追従する", async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await setupEditor(page, { width: 200, height: 150, background: null });
    expectChecker(await checkerCells(page), DARK_A, DARK_B);
    await page.emulateMedia({ colorScheme: 'light' });
    expectChecker(await checkerCells(page), LIGHT_A, LIGHT_B);
  });

  test('不透明な背景色では、市松模様は見えない', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: '#ff0000' });
    const red: RGBA = [255, 0, 0, 255];
    expectChecker(await checkerCells(page), red, red);
  });

  test('市松模様は、キャンバスの内容と書き出す画像には含まれない', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, background: null });
    expectColor(await pixel(page, 4, 4), TRANSPARENT);
    expectColor(await pixel(page, 12, 4), TRANSPARENT);
    expectColor(await blobPixel(page, 'window.paint79.exportPNG()', 4, 4), TRANSPARENT);
    expectColor(await blobPixel(page, 'window.paint79.exportPNG()', 12, 4), TRANSPARENT);
  });
});
