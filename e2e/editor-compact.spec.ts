// Paint79Editor のコンパクトレイアウト(docs/specs/editor.md の「コンパクトレイアウト」「切り替え時の振る舞い」)
import { expect, test, type Page } from '@playwright/test';
import { COMPACT, resizeContainer, setupEditor, STANDARD } from './helpers/editor';
import { expectColor, pixel, WHITE } from './helpers/paint';
import { drawStroke } from './helpers/pointer';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const dialog = (page: Page) => page.getByRole('dialog', { name: 'レイヤー' });
const layersButton = (page: Page) =>
  toolbar(page).getByRole('button', { name: 'レイヤー', exact: true });
const moreButton = (page: Page) => toolbar(page).getByRole('button', { name: 'その他' });

/** 描画エリアの (50, 50)〜(150, 50) をポインターで押す(線が描かれれば黒くなる) */
const pressArea = (page: Page) =>
  drawStroke(page, [
    [50, 50],
    [150, 50],
  ]);

test.beforeEach(async ({ page }) => {
  await setupEditor(page, { width: 200, height: 200 }, COMPACT);
});

test.describe('レイヤーパネル', () => {
  test('レイヤーボタンで開閉する。開いている間はモーダルなダイアログ', async ({ page }) => {
    await expect(layersButton(page)).toHaveAttribute('aria-expanded', 'false');
    await layersButton(page).click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
    await expect(layersButton(page)).toHaveAttribute('aria-expanded', 'true');
    await layersButton(page).click();
    await expect(dialog(page)).toBeHidden();
  });

  test('開くとフォーカスをパネルの中に移し、Esc で閉じると元の要素に戻す', async ({ page }) => {
    await layersButton(page).click();
    await expect(dialog(page).getByRole('button', { name: 'レイヤー 1' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(layersButton(page)).toBeFocused();
  });

  test('閉じるボタンで閉じる', async ({ page }) => {
    await layersButton(page).click();
    await dialog(page).getByRole('button', { name: '閉じる' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(layersButton(page)).toBeFocused();
  });

  test('フォーカスをパネルの中に閉じ込める', async ({ page }) => {
    await layersButton(page).click();
    const inside = () =>
      page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        return !!root.activeElement?.closest('[role="dialog"]');
      });
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab');
      expect(await inside()).toBe(true);
    }
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await inside()).toBe(true);
    }
  });

  test('パネルの外(描画エリア)を押すと閉じ、ストロークは開始しない', async ({ page }) => {
    await layersButton(page).click();
    await pressArea(page);
    await expect(dialog(page)).toBeHidden();
    expectColor(await pixel(page, 100, 50), WHITE);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('パネルの外(描画エリア)を押して閉じたときも、開く前の要素にフォーカスを戻す', async ({
    page,
  }) => {
    await layersButton(page).click();
    await expect(dialog(page)).toBeVisible();
    // 合成イベントではフォーカスが移らないため、実際のマウス入力で押す
    const box = (await page.getByRole('group', { name: '描画エリア' }).boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + box.height - 20);
    await expect(dialog(page)).toBeHidden();
    await expect(layersButton(page)).toBeFocused();
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('高さが低い場合は、パネルをスクロールして最下部の操作まで届く', async ({ page }) => {
    const size = { width: 360, height: 240 };
    await resizeContainer(page, size);
    await layersButton(page).click();
    const blend = dialog(page).getByRole('combobox', { name: '合成モード' });
    // 合成モードはパネルの最下部にあり、初めはエディタの範囲の外にある
    const bottom = () => blend.evaluate((el) => el.getBoundingClientRect().bottom);
    expect(await bottom()).toBeGreaterThan(size.height);
    const box = (await dialog(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 1000);
    await expect.poll(bottom).toBeLessThanOrEqual(size.height);
    await blend.selectOption('multiply');
    expect(await page.evaluate(() => window.paint79.getLayers()[0]!.blendMode)).toBe('multiply');
  });

  test('閉じた Shadow DOM の中に置いた場合も、パネルの中は操作でき、外を押すと閉じる', async ({
    page,
  }) => {
    await page.evaluate(() => {
      // 利用者の Web Component の、閉じた Shadow DOM の中にエディタを置く
      const outer = document.createElement('div');
      document.body.prepend(outer);
      const shadow = outer.attachShadow({ mode: 'closed' });
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display: flex; align-items: flex-start';
      const container = document.createElement('div');
      container.style.cssText = 'width: 360px; height: 640px; flex: none';
      const other = document.createElement('div');
      other.style.cssText = 'width: 200px; height: 200px; flex: none';
      wrap.append(container, other);
      shadow.append(wrap);
      window.editor.destroy();
      window.editor = new window.Paint79Editor(container, { locale: 'ja', pixelRatio: 1 });
      window.paint79 = window.editor.getPaint79();
    });
    /** エディタの中の要素の中央の座標 */
    const center = (selector: string) =>
      page.evaluate((sel) => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        const r = root.querySelector(sel)!.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }, selector);
    const isOpen = () =>
      page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        return root.querySelector('[aria-controls="layer-panel"]')!.getAttribute('aria-expanded');
      });
    const click = async (p: { x: number; y: number }) => page.mouse.click(p.x, p.y);

    await click(await center('[aria-controls="layer-panel"]'));
    expect(await isOpen()).toBe('true');
    // パネルの中を押しても閉じず、操作が届く
    await click(await center('.layer-props input[type="range"]'));
    expect(await isOpen()).toBe('true');
    expect(await page.evaluate(() => window.paint79.getLayers()[0]!.opacity)).toBeCloseTo(0.5, 1);
    // 同じ Shadow DOM の中の、エディタの外を押すと閉じる
    await click({ x: 360 + 100, y: 100 });
    expect(await isOpen()).toBe('false');
    // 利用者の Web Component の外を押しても閉じる
    await click(await center('[aria-controls="layer-panel"]'));
    expect(await isOpen()).toBe('true');
    await click({ x: 900, y: 600 });
    expect(await isOpen()).toBe('false');
  });

  test('DOM に接続する前の親要素に作った場合も、接続した後に外を押すと閉じる', async ({ page }) => {
    await page.evaluate(() => {
      window.editor.destroy();
      const container = document.createElement('div');
      container.style.cssText = 'width: 360px; height: 640px';
      window.editor = new window.Paint79Editor(container, { locale: 'ja', pixelRatio: 1 });
      window.paint79 = window.editor.getPaint79();
      document.body.prepend(container);
    });
    await layersButton(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(COMPACT.width + 100, 100);
    await expect(dialog(page)).toBeHidden();
  });

  test('エディタの外を押しても閉じる', async ({ page }) => {
    await layersButton(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(COMPACT.width + 100, 100);
    await expect(dialog(page)).toBeHidden();
  });
});

test.describe('その他メニュー', () => {
  test('「やり直す」を収める。できないときは無効', async ({ page }) => {
    await moreButton(page).click();
    const redo = page.getByRole('menuitem', { name: 'やり直す' });
    await expect(page.getByRole('menu', { name: 'その他' })).toBeVisible();
    await expect(redo).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(moreButton(page)).toBeFocused();
  });

  test('「やり直す」を選ぶと、やり直してメニューを閉じる', async ({ page }) => {
    await page.evaluate(() => {
      window.paint79.addLayer();
      window.paint79.undo();
    });
    await moreButton(page).click();
    await page.getByRole('menuitem', { name: 'やり直す' }).click();
    expect(await page.evaluate(() => window.paint79.getLayers().length)).toBe(2);
    await expect(page.getByRole('menu')).toBeHidden();
  });

  test('メニューの外(描画エリア)を押すと閉じ、ストロークは開始しない', async ({ page }) => {
    await moreButton(page).click();
    await pressArea(page);
    await expect(page.getByRole('menu')).toBeHidden();
    expectColor(await pixel(page, 100, 50), WHITE);
  });
});

test.describe('線の太さのポップオーバー', () => {
  test('外(描画エリア)を押すと閉じ、ストロークは開始しない。Esc でも閉じる', async ({ page }) => {
    const button = toolbar(page).getByRole('button', { name: '線の太さ' });
    await button.click();
    const popover = page.getByRole('dialog', { name: '線の太さ' });
    await expect(popover).toBeVisible();
    await pressArea(page);
    await expect(popover).toBeHidden();
    expectColor(await pixel(page, 100, 50), WHITE);
    await button.click();
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('閉じている状態では、描画エリアを押すと描画する', async ({ page }) => {
    await pressArea(page);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
  });
});

test.describe('切り替え時の振る舞い', () => {
  test('標準レイアウトに切り替わったら、メニューを閉じ、パネルは常に表示する', async ({ page }) => {
    await moreButton(page).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await resizeContainer(page, STANDARD);
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeVisible();
  });

  test('重ねて表示していたパネルも、標準レイアウトでは常に表示する領域になる', async ({ page }) => {
    await layersButton(page).click();
    await resizeContainer(page, STANDARD);
    await expect(page.getByRole('region', { name: 'レイヤー' })).toBeVisible();
    await resizeContainer(page, COMPACT);
    await expect(dialog(page)).toBeHidden();
  });
});

test.describe('描画ツール', () => {
  const drawing = (page: Page) =>
    toolbar(page).getByRole('button', { name: '描画ツール', exact: true });
  const tools = (page: Page) => page.getByRole('dialog', { name: '描画ツール' });
  /** ボタンのアイコンの形 */
  const iconOf = (el: ReturnType<Page['locator']>) => el.locator('path').first().getAttribute('d');

  test('ペン・ブラシの設定の代わりに、描画ツールを表示する', async ({ page }) => {
    await expect(drawing(page)).toBeVisible();
    for (const name of ['ペン', '鉛筆', 'Gペン', '水彩', 'ブラシの設定']) {
      await expect(toolbar(page).getByRole('button', { name, exact: true })).toBeHidden();
    }
  });

  test('ツールがペン・鉛筆・Gペン・水彩の間は、押された状態にする', async ({ page }) => {
    await expect(drawing(page)).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => window.paint79.setTool('eraser'));
    await expect(drawing(page)).toHaveAttribute('aria-pressed', 'false');
    await page.evaluate(() => window.paint79.setTool('watercolor'));
    await expect(drawing(page)).toHaveAttribute('aria-pressed', 'true');
  });

  test('ポップオーバーでツールを選ぶと、ツールを切り替えて閉じ、そのアイコンを表示する', async ({
    page,
  }) => {
    await drawing(page).click();
    await expect(tools(page)).toBeVisible();
    await expect(tools(page).getByRole('button', { name: 'ペン', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const gpen = tools(page).getByRole('button', { name: 'Gペン', exact: true });
    const gpenIcon = await iconOf(gpen);
    await gpen.click();
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('gpen');
    await expect(tools(page)).toBeHidden();
    expect(await iconOf(drawing(page))).toBe(gpenIcon);
  });

  test('ツールが描画ツール以外の間は、最後に選んでいた描画ツールのアイコンを表示する', async ({
    page,
  }) => {
    await drawing(page).click();
    const icons = new Map<string, string | null>();
    for (const name of ['ペン', '水彩']) {
      icons.set(name, await iconOf(tools(page).getByRole('button', { name, exact: true })));
    }
    await page.keyboard.press('Escape');
    expect(await iconOf(drawing(page))).toBe(icons.get('ペン'));
    await page.evaluate(() => {
      window.paint79.setTool('watercolor');
      window.paint79.setTool('eyedropper');
    });
    await expect.poll(() => iconOf(drawing(page))).toBe(icons.get('水彩'));
  });

  test('ブラシの設定は、ツールがブラシの間だけ有効で、押すとブラシの設定を開く', async ({
    page,
  }) => {
    await drawing(page).click();
    const settings = tools(page).getByRole('button', { name: 'ブラシの設定' });
    await expect(settings).toBeDisabled();
    await tools(page).getByRole('button', { name: '鉛筆', exact: true }).click();
    await drawing(page).click();
    await expect(settings).toBeEnabled();
    await settings.click();
    await expect(tools(page)).toBeHidden();
    const brush = page.getByRole('dialog', { name: 'ブラシの設定' });
    await expect(brush).toBeVisible();
    await expect(brush.getByRole('slider', { name: '紙の凹凸' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(brush).toBeHidden();
    await expect(drawing(page)).toBeFocused();
  });
});
