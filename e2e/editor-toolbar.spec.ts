// Paint79Editor のツールバー(docs/specs/editor.md の「ツールバー」)
import { expect, test, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';
import { BLACK, expectColor, pixel } from './helpers/paint';
import { openPalette } from './helpers/palette';
import { drawStroke } from './helpers/pointer';

/**
 * 描画色の表示(パレットのポップオーバーのカラーコードの欄)の値。OS 標準の色選択をやめたため、
 * 表示はポップオーバーを開いて確かめる(docs/specs/editor.md の「ツールバー」の「描画色」)
 */
async function displayedColor(page: Page): Promise<string> {
  const popover = await openPalette(page);
  const value = await popover.getByRole('textbox', { name: 'カラーコード' }).inputValue();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  return value;
}

test.beforeEach(async ({ page }) => {
  await setupEditor(page, { width: 200, height: 150 });
});

test('toolbar ロールを持ち、ツールバーの名前が付いている', async ({ page }) => {
  await expect(page.getByRole('toolbar', { name: 'ツールバー' })).toBeVisible();
});

test('ペン・消しゴムでツールを切り替え、選択中のツールを押された状態にする', async ({ page }) => {
  const pen = page.getByRole('button', { name: 'ペン', exact: true });
  const eraser = page.getByRole('button', { name: '消しゴム' });
  await expect(pen).toHaveAttribute('aria-pressed', 'true');
  await expect(eraser).toHaveAttribute('aria-pressed', 'false');
  await eraser.click();
  expect(await page.evaluate(() => window.paint79.getTool())).toBe('eraser');
  await expect(eraser).toHaveAttribute('aria-pressed', 'true');
  await expect(pen).toHaveAttribute('aria-pressed', 'false');
  // API で切り替えた場合も追従する
  await page.evaluate(() => window.paint79.setTool('pen'));
  await expect(pen).toHaveAttribute('aria-pressed', 'true');
});

test('スポイトでツールを切り替え、押された状態にする', async ({ page }) => {
  const pen = page.getByRole('button', { name: 'ペン', exact: true });
  const eyedropper = page.getByRole('button', { name: 'スポイト' });
  await expect(eyedropper).toHaveAttribute('aria-pressed', 'false');
  await eyedropper.click();
  expect(await page.evaluate(() => window.paint79.getTool())).toBe('eyedropper');
  await expect(eyedropper).toHaveAttribute('aria-pressed', 'true');
  await expect(pen).toHaveAttribute('aria-pressed', 'false');
});

test('スポイトでキャンバスを押すと、その位置の色が描画色の表示に反映され、ツールはスポイトのまま', async ({
  page,
}) => {
  await page.evaluate(() => window.paint79.setBackground('#336699'));
  await page.getByRole('button', { name: 'スポイト' }).click();
  await drawStroke(page, [[50, 50]]);
  expect(await displayedColor(page)).toBe('#336699');
  await expect(page.getByRole('button', { name: 'スポイト' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('読み取り専用モードでも、スポイトを選んで色を拾える', async ({ page }) => {
  await page.evaluate(() => {
    window.paint79.setBackground('#336699');
    window.paint79.setReadOnly(true);
  });
  const eyedropper = page.getByRole('button', { name: 'スポイト' });
  await expect(eyedropper).toBeEnabled();
  await eyedropper.click();
  await drawStroke(page, [[50, 50]]);
  expect(await displayedColor(page)).toBe('#336699');
});

test('描画色を選ぶと #rrggbb で setColor() する', async ({ page }) => {
  expect(await displayedColor(page)).toBe('#000000');
  const popover = await openPalette(page);
  const color = popover.getByRole('textbox', { name: 'カラーコード' });
  await color.fill('#00ff80');
  await color.press('Enter');
  expect(await page.evaluate(() => window.paint79.getColor())).toBe('#00ff80');
});

test('#rrggbb で表せない描画色は、透明度を除いた近似色を表示し、描画色は変えない', async ({
  page,
}) => {
  await page.evaluate(() => window.paint79.setColor('rgba(255, 0, 0, 0.5)'));
  expect(await displayedColor(page)).toBe('#ff0000');
  await page.evaluate(() => window.paint79.setColor('blue'));
  expect(await displayedColor(page)).toBe('#0000ff');
  expect(await page.evaluate(() => window.paint79.getColor())).toBe('blue');
});

test('広色域・他の色空間の描画色も、sRGB の近似色を表示する', async ({ page }) => {
  // ブラウザによっては、これらの色を rgb() ではなく指定した形式のまま直列化する
  const cases: [string, [number, number, number]][] = [
    ['color(display-p3 1 0 0)', [255, 0, 0]],
    ['oklch(0.6 0.2 30 / 0.5)', [0xde, 0x3e, 0x2d]],
    // 透明度は除いて表示する(完全に透明、ごく薄い場合も)
    ['color(display-p3 1 0 0 / 0)', [255, 0, 0]],
    ['oklch(0.6 0.2 30 / 0.01)', [0xde, 0x3e, 0x2d]],
  ];
  for (const [css, [r, g, b]] of cases) {
    await page.evaluate((c) => window.paint79.setColor(c), css);
    const value = await displayedColor(page);
    const rgb = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
    // 色空間の変換の誤差を許容する
    expect(Math.abs(rgb[0]! - r), `${css}: ${value}`).toBeLessThanOrEqual(8);
    expect(Math.abs(rgb[1]! - g), `${css}: ${value}`).toBeLessThanOrEqual(8);
    expect(Math.abs(rgb[2]! - b), `${css}: ${value}`).toBeLessThanOrEqual(8);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe(css);
  }
});

test('線の太さは、ボタンで開くポップオーバーで選ぶ。ボタンには現在の値を表示する', async ({
  page,
}) => {
  const button = page.getByRole('button', { name: '線の太さ' });
  await expect(button).toContainText('4');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const slider = page.getByRole('slider', { name: '線の太さ' });
  await expect(slider).toBeFocused();
  await expect(slider).toHaveValue('4');
  await slider.fill('20');
  expect(await page.evaluate(() => window.paint79.getLineWidth())).toBe(20);
  await expect(button).toContainText('20');
});

test('線の太さが範囲外の場合は、丸めた値を表示し、線の太さは変えない', async ({ page }) => {
  await page.evaluate(() => window.paint79.setLineWidth(250.5));
  const button = page.getByRole('button', { name: '線の太さ' });
  await expect(button).toContainText('100');
  await button.click();
  await expect(page.getByRole('slider', { name: '線の太さ' })).toHaveValue('100');
  expect(await page.evaluate(() => window.paint79.getLineWidth())).toBe(250.5);
});

test('元に戻す・やり直す。できないときは無効にする', async ({ page }) => {
  const undo = page.getByRole('button', { name: '元に戻す' });
  const redo = page.getByRole('button', { name: 'やり直す' });
  await expect(undo).toBeDisabled();
  await expect(redo).toBeDisabled();
  await drawStroke(page, [
    [20, 50],
    [180, 50],
  ]);
  expectColor(await pixel(page, 100, 50), BLACK);
  await expect(undo).toBeEnabled();
  await undo.click();
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  await expect(undo).toBeDisabled();
  await expect(redo).toBeEnabled();
  await redo.click();
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
  await expect(redo).toBeDisabled();
});
