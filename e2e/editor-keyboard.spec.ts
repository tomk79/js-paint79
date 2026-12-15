// Paint79Editor のキーボード操作(docs/specs/editor.md の「キーボード操作」)
import { expect, test, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';
import { drawStroke } from './helpers/pointer';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const area = (page: Page) => page.getByRole('group', { name: '描画エリア' });
const tool = (page: Page) => page.evaluate(() => window.paint79.getTool());
const layerCount = (page: Page) => page.evaluate(() => window.paint79.getLayers().length);

/** 描画エリアを押してフォーカスを移す */
async function focusArea(page: Page) {
  await drawStroke(page, [[10, 10]]);
  await expect(area(page)).toBeFocused();
}

const isMac = (page: Page) => page.evaluate(() => /Mac|iPhone|iPad|iPod/.test(navigator.platform));

test.beforeEach(async ({ page }) => {
  await setupEditor(page, { width: 200, height: 150 });
});

test.describe('ショートカット', () => {
  test('描画エリアを押すと、描画エリアにフォーカスを移す', async ({ page }) => {
    await focusArea(page);
  });

  test('Mod + Z で元に戻し、Mod + Shift + Z でやり直す', async ({ page }) => {
    await focusArea(page); // 点を 1 つ描画する
    await page.evaluate(() => window.paint79.addLayer());
    await page.keyboard.press('ControlOrMeta+z');
    expect(await layerCount(page)).toBe(1);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    expect(await layerCount(page)).toBe(2);
  });

  test('Ctrl + Y は macOS 以外でのみやり直す', async ({ page }) => {
    await focusArea(page);
    await page.evaluate(() => {
      window.paint79.addLayer();
      window.paint79.undo();
    });
    await page.keyboard.press('Control+y');
    expect(await layerCount(page)).toBe((await isMac(page)) ? 1 : 2);
  });

  test('B でペン、E で消しゴム、I でスポイト', async ({ page }) => {
    await focusArea(page);
    await page.keyboard.press('e');
    expect(await tool(page)).toBe('eraser');
    await page.keyboard.press('i');
    expect(await tool(page)).toBe('eyedropper');
    await page.keyboard.press('b');
    expect(await tool(page)).toBe('pen');
  });

  test('Shift + B で、描画ツールをペン → 鉛筆 → Gペン → 水彩 → ペン の順に切り替える', async ({
    page,
  }) => {
    await focusArea(page);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+B');
      seen.push(await tool(page));
    }
    expect(seen).toEqual(['pencil', 'gpen', 'watercolor', 'pen']);
    // 描画ツール以外からは、ペンにする
    await page.keyboard.press('e');
    await page.keyboard.press('Shift+B');
    expect(await tool(page)).toBe('pen');
  });

  test('読み取り専用モードでも、I でスポイトに切り替えられる', async ({ page }) => {
    await focusArea(page);
    await page.evaluate(() => window.paint79.setReadOnly(true));
    await page.keyboard.press('i');
    expect(await tool(page)).toBe('eyedropper');
  });

  test('処理したキー入力は、既定の動作を抑止する', async ({ page }) => {
    await focusArea(page);
    await page.evaluate(() => {
      const w = window as unknown as { __prevented: [string, boolean][] };
      w.__prevented = [];
      window.addEventListener('keydown', (e) => w.__prevented.push([e.key, e.defaultPrevented]));
    });
    await page.keyboard.press('e');
    await page.keyboard.press('x');
    const r = await page.evaluate(
      () => (window as unknown as { __prevented: [string, boolean][] }).__prevented,
    );
    expect(r).toEqual([
      ['e', true],
      ['x', false],
    ]);
  });

  test('エディタの外にフォーカスがある場合は扱わない', async ({ page }) => {
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'outside';
      document.body.appendChild(input);
      input.focus();
    });
    await page.keyboard.press('e');
    expect(await tool(page)).toBe('pen');
  });

  test('テキストの入力欄(レイヤー名)では扱わない', async ({ page }) => {
    await page.getByRole('button', { name: '名前を変更' }).click();
    await page.keyboard.press('e');
    expect(await tool(page)).toBe('pen');
    await expect(page.getByRole('textbox', { name: 'レイヤー名' })).toHaveValue('e');
  });

  test('IME で変換中のキー入力は扱わない', async ({ page }) => {
    await focusArea(page);
    await area(page).evaluate((el) =>
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'e',
          code: 'KeyE',
          isComposing: true,
          bubbles: true,
          composed: true,
        }),
      ),
    );
    expect(await tool(page)).toBe('pen');
  });

  test('読み取り専用モードでは、元に戻す・やり直すは何もしない', async ({ page }) => {
    await focusArea(page);
    await page.evaluate(() => window.paint79.setReadOnly(true));
    await page.keyboard.press('ControlOrMeta+z');
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
  });
});

test.describe('ツールバー', () => {
  test('矢印キーで項目間を移動する。Tab で止まるのは 1 項目だけ', async ({ page }) => {
    // 元に戻す・やり直すを有効にしておく
    await page.evaluate(() => {
      window.paint79.addLayer();
      window.paint79.addLayer();
      window.paint79.undo();
    });
    const pen = toolbar(page).getByRole('button', { name: 'ペン', exact: true });
    await pen.focus();
    await page.keyboard.press('ArrowRight');
    await expect(toolbar(page).getByRole('button', { name: '鉛筆' })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(pen).toBeFocused();
    await page.keyboard.press('ArrowLeft'); // 先頭から末尾へ回り込む
    await expect(toolbar(page).getByRole('button', { name: '画像サイズ' })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(toolbar(page).getByRole('button', { name: /^表示倍率/ })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(toolbar(page).getByRole('button', { name: 'やり直す' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(pen).toBeFocused();
    const tabbable = await toolbar(page).evaluate(
      (el) =>
        [...el.querySelectorAll<HTMLElement>('button, input')].filter(
          (b) => b.tabIndex === 0 && b.getClientRects().length > 0,
        ).length,
    );
    expect(tabbable).toBe(1);
  });

  test('無効な項目は飛ばす', async ({ page }) => {
    // 初期状態では、元に戻す・やり直すは無効
    await toolbar(page)
      .getByRole('button', { name: /^表示倍率/ })
      .focus();
    await page.keyboard.press('ArrowLeft');
    await expect(toolbar(page).getByRole('button', { name: '線の太さ' })).toBeFocused();
  });

  test('右から左の言語では、矢印の向きを反転する', async ({ page }) => {
    await page.evaluate(() => window.editor.setLocale('ar'));
    const t = page.getByRole('toolbar', { name: 'شريط الأدوات' });
    await t.getByRole('button', { name: 'قلم', exact: true }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(t.getByRole('button', { name: 'قلم رصاص', exact: true })).toBeFocused();
  });
});

test.describe('ツールバーの roving tabindex', () => {
  test('Tab で止まる項目が無効になった場合は、別の項目で止まる', async ({ page }) => {
    await page.evaluate(() => window.paint79.addLayer());
    const undo = toolbar(page).getByRole('button', { name: '元に戻す' });
    await undo.click(); // 元に戻すと、元に戻すボタンは無効になる
    await expect(undo).toBeDisabled();
    const tabbable = await toolbar(page).evaluate((el) =>
      [...el.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')]
        .filter((b) => b.tabIndex === 0 && !b.disabled && b.getClientRects().length > 0)
        .map((b) => b.getAttribute('aria-label')),
    );
    expect(tabbable).toHaveLength(1);
  });
});
