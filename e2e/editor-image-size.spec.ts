// Paint79Editor の画像サイズのダイアログ(docs/specs/editor.md の「画像サイズ」)
import { expect, test, type Page } from '@playwright/test';
import { COMPACT, resizeContainer, setupEditor, STANDARD } from './helpers/editor';
import { expectColor, pixel, WHITE, type RGBA } from './helpers/paint';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const openButton = (page: Page) => toolbar(page).getByRole('button', { name: '画像サイズ' });
const dialog = (page: Page) => page.getByRole('dialog', { name: '画像サイズ' });
const widthInput = (page: Page) => dialog(page).getByRole('spinbutton', { name: '幅' });
const heightInput = (page: Page) => dialog(page).getByRole('spinbutton', { name: '高さ' });
const keepAspect = (page: Page) => dialog(page).getByRole('checkbox', { name: '縦横比を保つ' });
const method = (page: Page, name: '拡大・縮小' | '余白を足す・端を切る') =>
  dialog(page).getByRole('radio', { name });
const interpolation = (page: Page) => dialog(page).getByRole('combobox', { name: '補間' });
const anchor = (page: Page, name: string) =>
  dialog(page)
    .getByRole('radiogroup', { name: '基準点' })
    .getByRole('radio', { name, exact: true });
const okButton = (page: Page) => dialog(page).getByRole('button', { name: '決定' });
const cancelButton = (page: Page) => dialog(page).getByRole('button', { name: 'キャンセル' });
const size = (page: Page) => page.evaluate(() => window.paint79.getSize());

/** フォーカスがエディタの中にあるか(閉じた後も、キーボードで操作を続けられるように) */
const focusInEditor = (page: Page) =>
  page.evaluate(() => {
    const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
    const active = root.activeElement;
    return !!active && active.getClientRects().length > 0;
  });

/** 元の画像の (x, y) の色。列ごと・行ごとに異なる色にして、どの画素が写されたかを判別できるようにする */
const patternAt = (x: number, y: number): RGBA => [x * 20, y * 20, 0, 255];

/** アクティブレイヤーに、patternAt() の模様を描く(キャンバスと同じ大きさ) */
async function fillPattern(page: Page) {
  await page.evaluate(async () => {
    const p = window.paint79;
    const { width: w, height: h } = p.getSize();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const image = new ImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) image.data.set([x * 20, y * 20, 0, 255], (y * w + x) * 4);
    }
    c.getContext('2d')!.putImageData(image, 0, 0);
    await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
  });
}

test.describe('開閉', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
  });

  test('ツールバーのボタンで、モーダルなダイアログを開く', async ({ page }) => {
    await expect(openButton(page)).toHaveAttribute('aria-haspopup', 'dialog');
    await openButton(page).click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
    await expect(widthInput(page)).toBeFocused();
  });

  test('キャンセルで、変更せずに閉じ、開いた項目にフォーカスを戻す', async ({ page }) => {
    await openButton(page).click();
    await widthInput(page).fill('200');
    await cancelButton(page).click();
    await expect(dialog(page)).toBeHidden();
    await expect(openButton(page)).toBeFocused();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
  });

  test('Esc キーで、キャンセルとして閉じる(入力欄にフォーカスがある場合も)', async ({ page }) => {
    await openButton(page).click();
    await widthInput(page).fill('200');
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(openButton(page)).toBeFocused();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
  });

  test('ダイアログの外を押すと、キャンセルとして閉じる。ストロークは開始しない', async ({
    page,
  }) => {
    await openButton(page).click();
    await widthInput(page).fill('200');
    const area = await page.getByRole('group', { name: '描画エリア' }).boundingBox();
    await page.mouse.click(area!.x + 10, area!.y + 10);
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('開いている間は、Esc 以外のショートカットを受け付けない', async ({ page }) => {
    await page.evaluate(() => window.paint79.addLayer());
    await openButton(page).click();
    await keepAspect(page).focus();
    const zoom = toolbar(page).getByRole('button', { name: /^表示倍率/ });
    const zoomLabel = await zoom.getAttribute('aria-label');
    await page.keyboard.press('ControlOrMeta+z');
    await page.keyboard.press('e');
    await page.keyboard.press('ControlOrMeta+1');
    await interpolation(page).focus();
    await page.keyboard.press('ControlOrMeta+z');
    const r = await page.evaluate(() => ({
      layers: window.paint79.getLayers().length,
      tool: window.paint79.getTool(),
    }));
    expect(r).toEqual({ layers: 2, tool: 'pen' });
    await expect(zoom).toHaveAttribute('aria-label', zoomLabel!);
    await expect(dialog(page)).toBeVisible();
  });

  test('フォーカスをダイアログの中に閉じ込める', async ({ page }) => {
    await openButton(page).click();
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press(i % 3 === 0 ? 'Shift+Tab' : 'Tab');
      const inside = await page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        return !!root.activeElement?.closest('[role="dialog"]');
      });
      expect(inside).toBe(true);
    }
  });

  test('レイアウトが切り替わると、キャンセルとして閉じる。フォーカスはエディタの中に残す', async ({
    page,
  }) => {
    await openButton(page).click();
    await resizeContainer(page, COMPACT);
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
    await expect.poll(() => focusInEditor(page)).toBe(true);
  });

  test('コンパクトレイアウトから標準レイアウトに切り替わった場合も閉じる', async ({ page }) => {
    await resizeContainer(page, COMPACT);
    await toolbar(page).getByRole('button', { name: 'その他' }).click();
    await page.getByRole('menuitem', { name: '画像サイズ' }).click();
    await resizeContainer(page, STANDARD);
    await expect(dialog(page)).toBeHidden();
    await expect.poll(() => focusInEditor(page)).toBe(true);
  });
});

test.describe('項目', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    await openButton(page).click();
  });

  test('開いたときの値', async ({ page }) => {
    await expect(dialog(page)).toContainText('現在のサイズ: 400 × 300 px');
    await expect(widthInput(page)).toHaveValue('400');
    await expect(heightInput(page)).toHaveValue('300');
    await expect(keepAspect(page)).toBeChecked();
    await expect(method(page, '拡大・縮小')).toBeChecked();
    await expect(interpolation(page)).toHaveValue('smooth');
    await expect(interpolation(page)).toBeEnabled();
    await expect(anchor(page, '中央')).toBeChecked();
    // 基準点は「余白を足す・端を切る」の場合だけ有効
    await expect(anchor(page, '中央')).toBeDisabled();
  });

  test('幅・高さの入力欄に、単位 px を言語によらず同じ表記で表示する', async ({ page }) => {
    await expect(dialog(page).getByText('px', { exact: true })).toHaveCount(2);
    await page.evaluate(() => window.editor.setLocale('ar'));
    await expect(page.getByRole('dialog').getByText('px', { exact: true })).toHaveCount(2);
  });

  test('方法に応じて、補間と基準点の有効・無効を切り替える', async ({ page }) => {
    await method(page, '余白を足す・端を切る').check();
    await expect(interpolation(page)).toBeDisabled();
    await expect(anchor(page, '左上')).toBeEnabled();
    await method(page, '拡大・縮小').check();
    await expect(interpolation(page)).toBeEnabled();
    await expect(anchor(page, '左上')).toBeDisabled();
  });

  test('縦横比を保つ: 一方を変えると、もう一方を現在のキャンバスの縦横比に合わせる', async ({
    page,
  }) => {
    await widthInput(page).fill('200');
    await expect(heightInput(page)).toHaveValue('150');
    await heightInput(page).fill('600');
    await expect(widthInput(page)).toHaveValue('800');
  });

  test('縦横比を保つをオフにすると連動しない。オンに戻すと、幅に合わせて高さを変える', async ({
    page,
  }) => {
    await keepAspect(page).uncheck();
    await widthInput(page).fill('200');
    await expect(heightInput(page)).toHaveValue('300');
    await keepAspect(page).check();
    await expect(heightInput(page)).toHaveValue('150');
  });

  test('幅・高さが正しい値でない間は、もう一方を変えない', async ({ page }) => {
    await widthInput(page).fill('');
    await expect(heightInput(page)).toHaveValue('300');
  });

  test('開くたびに、開いたときの値に戻す', async ({ page }) => {
    await keepAspect(page).uncheck();
    await widthInput(page).fill('123');
    await method(page, '余白を足す・端を切る').check();
    await anchor(page, '右下').check();
    await cancelButton(page).click();
    await openButton(page).click();
    await expect(widthInput(page)).toHaveValue('400');
    await expect(keepAspect(page)).toBeChecked();
    await expect(method(page, '拡大・縮小')).toBeChecked();
    await expect(anchor(page, '中央')).toBeChecked();
  });

  test('開いている間に API でキャンバスサイズが変わったら、現在のサイズの表示を更新する', async ({
    page,
  }) => {
    await widthInput(page).fill('200');
    await page.evaluate(() => window.paint79.resize(100, 50));
    await expect(dialog(page)).toContainText('現在のサイズ: 100 × 50 px');
    // 入力中の値は変えない
    await expect(widthInput(page)).toHaveValue('200');
    // 縦横比の計算には新しい大きさを使う
    await widthInput(page).fill('300');
    await expect(heightInput(page)).toHaveValue('150');
  });

  test('基準点の並びは、UI を左右反転する言語でも反転しない', async ({ page }) => {
    await page.evaluate(() => window.editor.setLocale('ar'));
    // ダイアログの名前も ar の文言になるため、名前で探さない
    const box = async (name: string) =>
      page.getByRole('dialog').getByRole('radio', { name, exact: true }).boundingBox();
    // ar の「左上」「右上」
    const topLeft = await box('أعلى اليسار');
    const topRight = await box('أعلى اليمين');
    expect(topLeft!.x).toBeLessThan(topRight!.x);
  });

  test('基準点は、44 x 44 CSS ピクセルのマス全体を押して選べる', async ({ page }) => {
    await method(page, '余白を足す・端を切る').check();
    const group = await dialog(page).getByRole('radiogroup', { name: '基準点' }).boundingBox();
    expect(group!.width).toBeGreaterThanOrEqual(44 * 3);
    expect(group!.height).toBeGreaterThanOrEqual(44 * 3);
    // 右下のマスの、左上の隅の近く(ラジオボタンの円の外)を押す
    await page.mouse.click(group!.x + 44 * 2 + 3, group!.y + 44 * 2 + 3);
    await expect(anchor(page, '右下')).toBeChecked();
    // 左上のマスの、右下の隅の近く
    await page.mouse.click(group!.x + 44 - 3, group!.y + 44 - 3);
    await expect(anchor(page, '左上')).toBeChecked();
  });
});

test.describe('決定', () => {
  test('拡大・縮小(ドット): resize() を呼び出して閉じる', async ({ page }) => {
    await setupEditor(page, { width: 10, height: 10 }, STANDARD);
    await fillPattern(page);
    await openButton(page).click();
    await interpolation(page).selectOption('nearest');
    await widthInput(page).fill('20');
    await expect(heightInput(page)).toHaveValue('20');
    await okButton(page).click();
    await expect(dialog(page)).toBeHidden();
    await expect(openButton(page)).toBeFocused();
    expect(await size(page)).toEqual({ width: 20, height: 20 });
    expectColor(await pixel(page, 6, 14), patternAt(3, 7), 0);
    expectColor(await pixel(page, 7, 15), patternAt(3, 7), 0);
    // 1 つの履歴になる
    await page.evaluate(() => window.paint79.undo());
    expect(await size(page)).toEqual({ width: 10, height: 10 });
  });

  test('余白を足す・端を切る: 選んだ基準点で、resize() を呼び出す', async ({ page }) => {
    await setupEditor(page, { width: 10, height: 10 }, STANDARD);
    await fillPattern(page);
    await openButton(page).click();
    await method(page, '余白を足す・端を切る').check();
    await anchor(page, '右下').check();
    await keepAspect(page).uncheck();
    await widthInput(page).fill('15');
    await heightInput(page).fill('12');
    await okButton(page).click();
    expect(await size(page)).toEqual({ width: 15, height: 12 });
    expectColor(await pixel(page, 5, 2), patternAt(0, 0), 0);
    expectColor(await pixel(page, 4, 2), WHITE, 0);
  });

  test('入力欄で Enter キーを押すと決定する', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    await openButton(page).click();
    await widthInput(page).fill('200');
    await widthInput(page).press('Enter');
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 200, height: 150 });
  });

  test('幅・高さが 1 以上の整数でない場合は、エラーを表示して閉じない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    await openButton(page).click();
    await keepAspect(page).uncheck();
    await widthInput(page).fill('0');
    await okButton(page).click();
    await expect(dialog(page).getByRole('alert')).toHaveText('1 以上の整数を入力してください');
    await expect(dialog(page)).toBeVisible();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
  });

  test('画像が大きすぎる場合は、エラーを表示して閉じない', async ({ page }) => {
    await setupEditor(page, { width: 100, height: 100 }, STANDARD);
    await page.evaluate(() => window.paint79.addLayer());
    await openButton(page).click();
    // 16384 x 16384 のレイヤー 2 枚は上限を超える
    await widthInput(page).fill('16384');
    await okButton(page).click();
    await expect(dialog(page).getByRole('alert')).toHaveText(
      '画像が大きすぎるため、変更できません',
    );
    await expect(dialog(page)).toBeVisible();
    expect(await size(page)).toEqual({ width: 100, height: 100 });
  });
});

test.describe('決定(canvas を作成できない大きさ)', () => {
  test('resize() が Error を投げた場合も、エラーを表示して閉じない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    await openButton(page).click();
    await keepAspect(page).uncheck();
    // レイヤーが 1 枚なら上限以内だが、この大きさの canvas は作成できない
    await widthInput(page).fill('268435456');
    await heightInput(page).fill('1');
    await okButton(page).click();
    await expect(dialog(page).getByRole('alert')).toHaveText(
      '画像が大きすぎるため、変更できません',
    );
    await expect(dialog(page)).toBeVisible();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
  });
});

test.describe('destroy', () => {
  test('ダイアログを開いたまま破棄しても、例外を投げず、要素を残さない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await openButton(page).click();
    await page.evaluate(() => window.editor.destroy());
    expect(await page.locator('paint79-editor').count()).toBe(0);
    // 外の押下の監視も解除されている
    await page.mouse.click(5, 5);
    expect(errors).toEqual([]);
  });
});

test.describe('決定(リスナーの例外)', () => {
  test('変更を適用した後に、利用者のリスナーが例外を投げても、エラーを表示せずに閉じる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(() =>
      window.paint79.on('change', () => {
        throw new Error('listener failed');
      }),
    );
    await openButton(page).click();
    await widthInput(page).fill('200');
    await okButton(page).click();
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 200, height: 150 });
    // リスナーの例外は握りつぶさない
    await expect.poll(() => errors).toContain('listener failed');
  });
});

test.describe('読み取り専用モード', () => {
  test('ボタンを無効にする。開いている間に読み取り専用になったら、変更せずに閉じる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 }, STANDARD);
    await openButton(page).click();
    await widthInput(page).fill('200');
    await page.evaluate(() => window.paint79.setReadOnly(true));
    await expect(dialog(page)).toBeHidden();
    await expect(openButton(page)).toBeDisabled();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
    await expect.poll(() => focusInEditor(page)).toBe(true);
  });
});

test.describe('コンパクトレイアウト', () => {
  test('「その他」メニューから開き、閉じると「その他」のボタンにフォーカスを戻す', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 }, COMPACT);
    await expect(openButton(page)).toBeHidden();
    const more = toolbar(page).getByRole('button', { name: 'その他' });
    await more.click();
    await page.getByRole('menuitem', { name: '画像サイズ' }).click();
    await expect(dialog(page)).toBeVisible();
    await expect(page.getByRole('menu')).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(more).toBeFocused();
  });

  test('開いている間、「その他」のボタンはメニューを開いた状態にしない。押すとキャンセルとして閉じる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 }, COMPACT);
    const more = toolbar(page).getByRole('button', { name: 'その他' });
    await more.click();
    await page.getByRole('menuitem', { name: '画像サイズ' }).click();
    await widthInput(page).fill('200');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
  });

  test('ダイアログの外を押すと、キャンセルとして閉じる', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 }, COMPACT);
    await toolbar(page).getByRole('button', { name: 'その他' }).click();
    await page.getByRole('menuitem', { name: '画像サイズ' }).click();
    await widthInput(page).fill('200');
    const box = await dialog(page).boundingBox();
    const area = await page.getByRole('group', { name: '描画エリア' }).boundingBox();
    // ダイアログの下の、描画エリアの中を押す
    await page.mouse.click(area!.x + 10, box!.y + box!.height + 5);
    await expect(dialog(page)).toBeHidden();
    expect(await size(page)).toEqual({ width: 400, height: 300 });
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('読み取り専用モードでは、メニューの項目を無効にする', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, readOnly: true }, COMPACT);
    await toolbar(page).getByRole('button', { name: 'その他' }).click();
    await expect(page.getByRole('menuitem', { name: '画像サイズ' })).toBeDisabled();
  });
});
