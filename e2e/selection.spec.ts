// canvas 要素での選択の抑止と、ペンによるシステムのジェスチャーの抑止
// (docs/specs/api.md の「ポインター操作による描画」の「選択の抑止」「ペンによるシステムのジェスチャーの抑止」)
import { expect, test, type Page } from '@playwright/test';
import { setup } from './helpers/paint';
import { expectSelectionSuppressed, touchDefaultPrevented } from './helpers/selection';

test.describe('選択の抑止', () => {
  test('canvas 要素では、テキストの選択と長押しのメニューを抑止する', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    await expectSelectionSuppressed(page.locator('#paint-area canvas'));
  });

  test('palmRejection・pointerTypes・readOnly の設定によらず抑止する', async ({ page }) => {
    await setup(page, {
      width: 200,
      height: 100,
      palmRejection: true,
      pointerTypes: ['pen'],
      readOnly: true,
    });
    await expectSelectionSuppressed(page.locator('#paint-area canvas'));
  });
});

test.describe('ペンによるシステムのジェスチャーの抑止', () => {
  const canvas = (page: Page) => page.locator('#paint-area canvas');

  test('ペンで描画できる間は、ペンの接触の touchstart / touchmove の既定の動作を抑止する', async ({
    page,
  }) => {
    await setup(page, { width: 200, height: 100 });
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(true);
    expect(await touchDefaultPrevented(canvas(page), 'touchmove', 'stylus')).toBe(true);
  });

  test('指の接触では抑止しない', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'direct')).toBe(false);
    expect(await touchDefaultPrevented(canvas(page), 'touchmove', 'direct')).toBe(false);
  });

  test('読み取り専用モードの間は抑止しない', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    await page.evaluate(() => window.paint79.setReadOnly(true));
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(false);
    await page.evaluate(() => window.paint79.setReadOnly(false));
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(true);
  });

  test('読み取り専用モードでも、ツールがスポイトの間は抑止する', async ({ page }) => {
    await setup(page, { width: 200, height: 100, readOnly: true, tool: 'eyedropper' });
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(true);
    await page.evaluate(() => window.paint79.setTool('pen'));
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(false);
  });

  test('pointerTypes に pen を含まない場合は抑止しない', async ({ page }) => {
    await setup(page, { width: 200, height: 100, pointerTypes: ['mouse', 'touch'] });
    expect(await touchDefaultPrevented(canvas(page), 'touchstart', 'stylus')).toBe(false);
  });

  test('destroy() の後は抑止しない', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    // destroy() で canvas は DOM から取り除かれるので、参照を残しておいて送る
    const prevented = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      window.paint79.destroy();
      const e = new Event('touchstart', { cancelable: true });
      Object.defineProperty(e, 'changedTouches', {
        value: [{ identifier: 1, touchType: 'stylus' }],
      });
      c.dispatchEvent(e);
      return e.defaultPrevented;
    });
    expect(prevented).toBe(false);
  });
});
