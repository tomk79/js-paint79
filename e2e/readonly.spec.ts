// 読み取り専用モードの状態とイベント(docs/specs/api.md の「ツール・描画設定」「イベント」)
import { expect, test } from '@playwright/test';
import { events, recordEvents, setup } from './helpers/paint';

test.describe('isReadOnly', () => {
  test('readOnly オプションと setReadOnly() の値を返す', async ({ page }) => {
    await setup(page, { width: 40, height: 40, readOnly: true });
    const r = await page.evaluate(() => {
      const p = window.paint79;
      const initial = p.isReadOnly();
      p.setReadOnly(false);
      return [initial, p.isReadOnly()];
    });
    expect(r).toEqual([true, false]);
  });

  test('readOnly を省略した場合は false', async ({ page }) => {
    await setup(page, { width: 40, height: 40 });
    expect(await page.evaluate(() => window.paint79.isReadOnly())).toBe(false);
  });
});

test.describe('readonlychange', () => {
  test('値が実際に変化したときにのみ発生する', async ({ page }) => {
    await setup(page, { width: 40, height: 40 });
    await recordEvents(page, ['readonlychange']);
    await page.evaluate(() => {
      const p = window.paint79;
      p.setReadOnly(false);
      p.setReadOnly(true);
      p.setReadOnly(true);
      p.setReadOnly(false);
    });
    expect(await events(page)).toEqual([
      { name: 'readonlychange', event: { readOnly: true } },
      { name: 'readonlychange', event: { readOnly: false } },
    ]);
  });
});
