// canvas 要素での選択の抑止(docs/specs/api.md の「ポインター操作による描画」の「選択の抑止」)
import { test } from '@playwright/test';
import { setup } from './helpers/paint';
import { expectSelectionSuppressed } from './helpers/selection';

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
