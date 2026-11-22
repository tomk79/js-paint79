// Paint79Editor のレイヤーパネル(docs/specs/editor.md の「レイヤーパネル」)
import { expect, test, type Page } from '@playwright/test';
import type * as PngModule from '../src/format/png';
import { setupEditor } from './helpers/editor';

const panel = (page: Page) => page.getByRole('region', { name: 'レイヤー' });
const items = (page: Page) => panel(page).getByRole('listitem');
const button = (page: Page, name: string) => panel(page).getByRole('button', { name, exact: true });
const layers = (page: Page) => page.evaluate(() => window.paint79.getLayers());
const activeName = (page: Page) =>
  page.evaluate(() => window.paint79.getLayer(window.paint79.getActiveLayerId())!.name);

test.beforeEach(async ({ page }) => {
  await setupEditor(page, { width: 200, height: 150 });
});

test.describe('一覧', () => {
  test('前面のレイヤーを上にして並べ、アクティブレイヤーを区別する', async ({ page }) => {
    await page.evaluate(() => {
      const p = window.paint79;
      p.addLayer({ name: '線画' });
      p.addLayer({ name: '下書き', index: 0 });
    });
    await expect(items(page)).toHaveText(['線画', 'レイヤー 1', '下書き']);
    await expect(button(page, 'レイヤー 1')).toHaveAttribute('aria-current', 'true');
    await expect(button(page, '線画')).not.toHaveAttribute('aria-current', 'true');
  });

  test('レイヤーを選ぶと、アクティブレイヤーにする', async ({ page }) => {
    await page.evaluate(() => window.paint79.addLayer({ name: '線画' }));
    await button(page, '線画').click();
    expect(await activeName(page)).toBe('線画');
    await expect(button(page, '線画')).toHaveAttribute('aria-current', 'true');
  });

  test('キーボードで選ぶと、組み立て直した後も同じ項目にフォーカスを残す(ID に : を含む場合も)', async ({
    page,
  }) => {
    // レイヤー ID は、Paint79 PNG のヘッダーの任意の文字列(docs/specs/file-format.md)。
    // 書き出した Paint79 PNG のレイヤー ID を、同じ長さの ID に書き換えて読み込む
    await page.evaluate(async () => {
      const p = window.paint79;
      p.addLayer({ name: '線画' });
      const png: typeof PngModule = await import('/src/format/png.ts' as string);
      const bytes = new Uint8Array(await (await p.exportPNG()).arrayBuffer());
      const out: number[] = [...png.PNG_SIGNATURE];
      for (const c of png.readChunks(bytes)) {
        let data = c.data;
        if (c.type === 'paNT') {
          const len = new DataView(data.buffer, data.byteOffset).getUint32(12);
          const json = new TextDecoder()
            .decode(data.subarray(16, 16 + len))
            .replaceAll('"layer-2"', '"layer:2"');
          data = new Uint8Array(data);
          data.set(new TextEncoder().encode(json), 16);
        }
        out.push(...png.buildChunk(c.type, data));
      }
      await p.open(new Uint8Array(out));
    });
    expect(await page.evaluate(() => window.paint79.getLayers().map((l) => l.id))).toEqual([
      'layer-1',
      'layer:2',
    ]);
    await button(page, 'レイヤー 1').focus();
    await page.keyboard.press('Enter');
    expect(await activeName(page)).toBe('レイヤー 1');
    await expect(button(page, 'レイヤー 1')).toBeFocused();
    // WebKit は Tab でボタンにフォーカスを移さないため、focus() で移す
    await button(page, '線画').focus();
    await page.keyboard.press('Enter');
    expect(await activeName(page)).toBe('線画');
    await expect(button(page, '線画')).toBeFocused();
  });

  test('表示・非表示を切り替える', async ({ page }) => {
    const toggle = panel(page).getByRole('checkbox', { name: 'レイヤー 1 を表示' });
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    expect((await layers(page))[0]!.visible).toBe(false);
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { visible: true });
    });
    await expect(toggle).toBeChecked();
  });

  test('ロックされたレイヤーには、ロックされていることを示す', async ({ page }) => {
    const item = items(page).first();
    await expect(item.getByRole('img', { name: 'ロック' })).toHaveCount(0);
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { locked: true });
    });
    await expect(item.getByRole('img', { name: 'ロック' })).toHaveCount(1);
  });
});

test.describe('アクティブレイヤーに対する操作', () => {
  test('レイヤーを追加: アクティブレイヤーの 1 つ上に追加し、アクティブにする', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.addLayer({ name: '上', index: 1 }));
    await button(page, 'レイヤーを追加').click();
    await expect(items(page)).toHaveText(['上', 'レイヤー 3', 'レイヤー 1']);
    expect(await activeName(page)).toBe('レイヤー 3');
  });

  test('レイヤーを複製: 複製したレイヤーをアクティブにする', async ({ page }) => {
    await button(page, 'レイヤーを複製').click();
    await expect(items(page)).toHaveText(['レイヤー 1 のコピー', 'レイヤー 1']);
    expect(await activeName(page)).toBe('レイヤー 1 のコピー');
  });

  test('レイヤーを削除。1 枚の場合は無効', async ({ page }) => {
    await expect(button(page, 'レイヤーを削除')).toBeDisabled();
    await button(page, 'レイヤーを追加').click();
    await expect(button(page, 'レイヤーを削除')).toBeEnabled();
    await button(page, 'レイヤーを削除').click();
    await expect(items(page)).toHaveText(['レイヤー 1']);
  });

  test('下のレイヤーと統合・上へ移動・下へ移動。端では無効', async ({ page }) => {
    await expect(button(page, '下のレイヤーと統合')).toBeDisabled();
    await expect(button(page, '上へ移動')).toBeDisabled();
    await expect(button(page, '下へ移動')).toBeDisabled();
    await button(page, 'レイヤーを追加').click(); // レイヤー 2(最前面、アクティブ)
    await expect(button(page, '下のレイヤーと統合')).toBeEnabled();
    await expect(button(page, '上へ移動')).toBeDisabled();
    await button(page, '下へ移動').click();
    await expect(items(page)).toHaveText(['レイヤー 1', 'レイヤー 2']);
    await expect(button(page, '下へ移動')).toBeDisabled();
    await expect(button(page, '下のレイヤーと統合')).toBeDisabled();
    await button(page, '上へ移動').click();
    await expect(items(page)).toHaveText(['レイヤー 2', 'レイヤー 1']);
    await button(page, '下のレイヤーと統合').click();
    await expect(items(page)).toHaveText(['レイヤー 1']);
  });

  test('名前を変更: 前後の空白を取り除いて適用する', async ({ page }) => {
    await button(page, '名前を変更').click();
    const input = panel(page).getByRole('textbox', { name: 'レイヤー名' });
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('レイヤー 1');
    await input.fill('  線画  ');
    await input.press('Enter');
    expect(await activeName(page)).toBe('線画');
    await expect(input).toBeHidden();
    await expect(button(page, '名前を変更')).toBeFocused();
  });

  test('名前を変更: 決定ボタンでも適用する。空の名前は適用しない', async ({ page }) => {
    await button(page, '名前を変更').click();
    const input = panel(page).getByRole('textbox', { name: 'レイヤー名' });
    await input.fill('   ');
    await button(page, '決定').click();
    expect(await activeName(page)).toBe('レイヤー 1');
    await button(page, '名前を変更').click();
    await input.fill('塗り');
    await button(page, '決定').click();
    expect(await activeName(page)).toBe('塗り');
  });

  test('名前を変更: キャンセル・Esc では変更しない', async ({ page }) => {
    await button(page, '名前を変更').click();
    const input = panel(page).getByRole('textbox', { name: 'レイヤー名' });
    await input.fill('A');
    await button(page, 'キャンセル').click();
    await button(page, '名前を変更').click();
    await input.fill('B');
    await input.press('Escape');
    await expect(input).toBeHidden();
    expect(await activeName(page)).toBe('レイヤー 1');
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('不透明度: 操作を確定したときに 1 回だけ反映する', async ({ page }) => {
    const slider = panel(page).getByRole('slider', { name: '不透明度' });
    await expect(slider).toHaveValue('100');
    // ドラッグ中(input のみ)は反映せず、確定(change)したときに反映する
    await slider.evaluate((el: HTMLInputElement) => {
      for (const v of ['80', '60', '40']) {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    expect((await layers(page))[0]!.opacity).toBe(1);
    await expect(panel(page)).toContainText('40%');
    await slider.evaluate((el: HTMLInputElement) =>
      el.dispatchEvent(new Event('change', { bubbles: true })),
    );
    expect((await layers(page))[0]!.opacity).toBe(0.4);
    await page.evaluate(() => window.paint79.undo());
    expect((await layers(page))[0]!.opacity).toBe(1);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
    await expect(slider).toHaveValue('100');
  });

  test('合成モード: 6 種類から選ぶ', async ({ page }) => {
    const select = panel(page).getByRole('combobox', { name: '合成モード' });
    await expect(select.getByRole('option')).toHaveText([
      '通常',
      '乗算',
      'スクリーン',
      'オーバーレイ',
      '比較(暗)',
      '比較(明)',
    ]);
    await select.selectOption({ label: '乗算' });
    expect((await layers(page))[0]!.blendMode).toBe('multiply');
  });

  test('ロックを切り替える', async ({ page }) => {
    const lock = button(page, 'ロック');
    await expect(lock).toHaveAttribute('aria-pressed', 'false');
    await lock.click();
    expect((await layers(page))[0]!.locked).toBe(true);
    await expect(lock).toHaveAttribute('aria-pressed', 'true');
  });

  test('属性の表示は、アクティブレイヤーを切り替えると追従する', async ({ page }) => {
    await page.evaluate(() => {
      window.paint79.addLayer({ name: '半透明', opacity: 0.25, blendMode: 'screen', locked: true });
    });
    await button(page, '半透明').click();
    await expect(panel(page).getByRole('slider', { name: '不透明度' })).toHaveValue('25');
    await expect(panel(page).getByRole('combobox', { name: '合成モード' })).toHaveValue('screen');
    await expect(button(page, 'ロック')).toHaveAttribute('aria-pressed', 'true');
  });
});
