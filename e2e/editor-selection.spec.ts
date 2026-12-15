// Paint79Editor の選択の抑止(docs/specs/editor.md の「構成要素」の「選択の抑止」)
import { expect, test, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';
import {
  expectSelectable,
  expectSelectionSuppressed,
  touchDefaultPrevented,
} from './helpers/selection';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const panel = (page: Page) => page.getByRole('region', { name: 'レイヤー' });

test.describe('選択の抑止', () => {
  test('ツールバー・描画エリア・レイヤーパネルで、選択と長押しのメニューを抑止する', async ({
    page,
  }) => {
    await setupEditor(page);
    const targets = [
      toolbar(page),
      toolbar(page).getByRole('button', { name: 'ペン', exact: true }),
      page.getByRole('group', { name: '描画エリア' }),
      page.locator('canvas').first(),
      panel(page),
      panel(page).getByRole('button', { name: 'レイヤー 1', exact: true }),
    ];
    for (const target of targets) await expectSelectionSuppressed(target);
  });

  test('ポップオーバーで、選択と長押しのメニューを抑止する', async ({ page }) => {
    await setupEditor(page);
    await toolbar(page).getByRole('button', { name: '線の太さ' }).click();
    await expectSelectionSuppressed(page.getByRole('dialog', { name: '線の太さ' }));
  });

  test('画像サイズのダイアログでは抑止し、文字を入力する欄では抑止しない', async ({ page }) => {
    await setupEditor(page);
    await toolbar(page).getByRole('button', { name: '画像サイズ' }).click();
    const dialog = page.getByRole('dialog', { name: '画像サイズ' });
    await expectSelectionSuppressed(dialog);
    await expectSelectable(dialog.getByRole('spinbutton', { name: '幅' }));
    await expectSelectable(dialog.getByRole('spinbutton', { name: '高さ' }));
  });

  test('ペンによるシステムのジェスチャーは、キャンバスの上だけで抑止する', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    const canvas = page.locator('canvas').first();
    expect(await touchDefaultPrevented(canvas, 'touchstart', 'stylus')).toBe(true);
    // 描画エリアの要素そのもの(キャンバスの外)に送ったイベントでは抑止しない
    expect(
      await touchDefaultPrevented(
        page.getByRole('group', { name: '描画エリア' }),
        'touchstart',
        'stylus',
      ),
    ).toBe(false);
  });
});
