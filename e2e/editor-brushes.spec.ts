// Paint79Editor のブラシ(docs/specs/editor.md の「ツールバー」「ブラシの設定」)
import { expect, test, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const toolButton = (page: Page, name: string) =>
  toolbar(page).getByRole('button', { name, exact: true });
const settingsButton = (page: Page) => toolButton(page, 'ブラシの設定');
const popover = (page: Page) => page.getByRole('dialog', { name: 'ブラシの設定' });
const tool = (page: Page) => page.evaluate(() => window.paint79.getTool());

/** ツールを tool にして、ブラシの設定のポップオーバーを開く */
async function openSettings(page: Page, tool: 'pencil' | 'gpen' | 'watercolor') {
  await page.evaluate((tool) => window.paint79.setTool(tool), tool);
  await settingsButton(page).click();
  await expect(popover(page)).toBeVisible();
}

/** ポップオーバーのスライダーの名前と値を、並んでいる順に返す */
const sliders = (page: Page) =>
  popover(page)
    .getByRole('slider')
    .evaluateAll((els) =>
      els.map((el) => [el.getAttribute('aria-label'), (el as HTMLInputElement).value]),
    );

/** ポップオーバーに表示している値を、並んでいる順に返す */
const outputs = (page: Page) => popover(page).locator('output').allTextContents();

test.beforeEach(async ({ page }) => {
  await setupEditor(page, { width: 200, height: 150 });
});

test('鉛筆・Gペン・水彩でツールを切り替え、選択中のツールを押された状態にする', async ({
  page,
}) => {
  for (const [name, value] of [
    ['鉛筆', 'pencil'],
    ['Gペン', 'gpen'],
    ['水彩', 'watercolor'],
  ] as const) {
    await toolButton(page, name).click();
    expect(await tool(page)).toBe(value);
    await expect(toolButton(page, name)).toHaveAttribute('aria-pressed', 'true');
    await expect(toolButton(page, 'ペン')).toHaveAttribute('aria-pressed', 'false');
  }
  // API で切り替えた場合も追従する
  await page.evaluate(() => window.paint79.setTool('pen'));
  await expect(toolButton(page, '水彩')).toHaveAttribute('aria-pressed', 'false');
  await expect(toolButton(page, 'ペン')).toHaveAttribute('aria-pressed', 'true');
});

test('ブラシの設定は、ツールがブラシでない間は無効', async ({ page }) => {
  await expect(settingsButton(page)).toBeDisabled();
  await toolButton(page, '鉛筆').click();
  await expect(settingsButton(page)).toBeEnabled();
  await page.evaluate(() => window.paint79.setTool('eraser'));
  await expect(settingsButton(page)).toBeDisabled();
});

test('ポップオーバーに、見出し(ブラシの名前)と設定項目を表の順に並べ、現在の値を表示する', async ({
  page,
}) => {
  await openSettings(page, 'pencil');
  await expect(popover(page).getByText('鉛筆', { exact: true })).toBeVisible();
  expect(await sliders(page)).toEqual([
    ['濃さ', '90'],
    ['筆圧で太さを変える', '30'],
    ['筆圧で濃さを変える', '60'],
    ['手ブレ補正', '10'],
    ['紙の凹凸', '85'],
    ['傾き', '80'],
  ]);
  expect(await outputs(page)).toEqual(['90%', '30%', '60%', '10%', '85%', '80%']);
  await expect(popover(page).getByRole('slider', { name: '濃さ', exact: true })).toHaveAttribute(
    'max',
    '100',
  );
});

test('水彩の設定項目', async ({ page }) => {
  await openSettings(page, 'watercolor');
  await expect(popover(page).getByText('水彩', { exact: true })).toBeVisible();
  expect((await sliders(page)).map(([name]) => name)).toEqual([
    '濃さ',
    '筆圧で太さを変える',
    '筆圧で濃さを変える',
    '手ブレ補正',
    '水の量',
    '混色',
    '縁の色溜まり',
    '色むら',
    '傾き',
  ]);
});

test('百分率は、UI の言語の書式で表示する', async ({ page }) => {
  await openSettings(page, 'pencil');
  await page.evaluate(() => window.editor.setLocale('ar'));
  const expected = new Intl.NumberFormat('ar', { style: 'percent' }).format(0.9);
  await expect(
    page.getByRole('dialog', { name: 'إعدادات الفرشاة' }).locator('output').first(),
  ).toHaveText(expected);
});

test('Gペンの入り・抜きは、0〜200 のピクセル数で表示・調整する', async ({ page }) => {
  await openSettings(page, 'gpen');
  expect(await sliders(page)).toEqual([
    ['濃さ', '100'],
    ['筆圧で太さを変える', '100'],
    ['筆圧で濃さを変える', '0'],
    ['手ブレ補正', '30'],
    ['入り', '20'],
    ['抜き', '30'],
  ]);
  const taper = popover(page).getByRole('slider', { name: '入り' });
  await expect(taper).toHaveAttribute('min', '0');
  await expect(taper).toHaveAttribute('max', '200');
  expect((await outputs(page)).slice(4)).toEqual(['20px', '30px']);
  await taper.fill('50');
  expect(await page.evaluate(() => window.paint79.getBrushSettings('gpen').taperStart)).toBe(50);
  expect((await outputs(page))[4]).toBe('50px');
});

test('スライダーで選んだ値 n を n / 100 として設定し、ポップオーバーは閉じない', async ({
  page,
}) => {
  await openSettings(page, 'watercolor');
  await popover(page).getByRole('slider', { name: '水の量' }).fill('25');
  expect(await page.evaluate(() => window.paint79.getBrushSettings('watercolor').water)).toBe(0.25);
  await expect(popover(page)).toBeVisible();
  expect((await outputs(page))[4]).toBe('25%');
});

test('範囲外・刻みに合わない値は、最も近い刻みの値を表示し、設定は変えない', async ({ page }) => {
  await page.evaluate(() =>
    window.paint79.setBrushSettings('gpen', { opacity: 0.456, taperStart: 500.4 }),
  );
  await openSettings(page, 'gpen');
  await expect(popover(page).getByRole('slider', { name: '濃さ', exact: true })).toHaveValue('46');
  await expect(popover(page).getByRole('slider', { name: '入り' })).toHaveValue('200');
  expect(await page.evaluate(() => window.paint79.getBrushSettings('gpen'))).toMatchObject({
    opacity: 0.456,
    taperStart: 500.4,
  });
});

test('標準に戻すで、そのブラシのすべての設定を既定値に戻す', async ({ page }) => {
  await page.evaluate(() => {
    window.paint79.setBrushSettings('pencil', { opacity: 0.2, grain: 0.1 });
    window.paint79.setBrushSettings('gpen', { taperStart: 5 });
  });
  await openSettings(page, 'pencil');
  await popover(page).getByRole('button', { name: '標準に戻す' }).click();
  expect(await page.evaluate(() => window.paint79.getBrushSettings('pencil'))).toEqual({
    opacity: 0.9,
    sizePressure: 0.3,
    opacityPressure: 0.6,
    smoothing: 0.1,
    grain: 0.85,
    tilt: 0.8,
  });
  // 他のブラシの設定は変えない
  expect(await page.evaluate(() => window.paint79.getBrushSettings('gpen').taperStart)).toBe(5);
  await expect(popover(page).getByRole('slider', { name: '濃さ', exact: true })).toHaveValue('90');
  await expect(popover(page)).toBeVisible();
});

test('API でブラシの設定が変更された場合(brushchange)も、表示を更新する', async ({ page }) => {
  await openSettings(page, 'pencil');
  await page.evaluate(() => window.paint79.setBrushSettings('pencil', { grain: 0.3 }));
  await expect(popover(page).getByRole('slider', { name: '紙の凹凸' })).toHaveValue('30');
});

test('開いている間にツールが別のブラシに変わると、その設定に切り替え、ブラシ以外に変わると閉じる', async ({
  page,
}) => {
  await openSettings(page, 'pencil');
  await page.evaluate(() => window.paint79.setTool('watercolor'));
  await expect(popover(page).getByText('水彩', { exact: true })).toBeVisible();
  await expect(popover(page).getByRole('slider', { name: '水の量' })).toBeVisible();
  await page.evaluate(() => window.paint79.setTool('eraser'));
  await expect(popover(page)).toBeHidden();
});

test('スライダーにフォーカスがある間に別のブラシに変わっても、フォーカスをポップオーバーの中に保つ', async ({
  page,
}) => {
  await openSettings(page, 'pencil');
  await popover(page).getByRole('slider', { name: '紙の凹凸' }).focus();
  await page.keyboard.press('Shift+B');
  expect(await tool(page)).toBe('gpen');
  // 同じ項目があればその項目に、なければ最初の項目に移す
  await expect(popover(page).getByRole('slider', { name: '濃さ', exact: true })).toBeFocused();
  await popover(page).getByRole('slider', { name: '入り' }).focus();
  await page.keyboard.press('Shift+B');
  expect(await tool(page)).toBe('watercolor');
  await expect(popover(page).getByRole('slider', { name: '濃さ', exact: true })).toBeFocused();
  await popover(page).getByRole('slider', { name: '手ブレ補正' }).focus();
  await page.keyboard.press('Shift+B');
  // ペンに変わると閉じる。開いたボタン(ブラシの設定)は無効になるため、ツールバーの項目に移す
  await expect(popover(page)).toBeHidden();
  const focused = () =>
    page.evaluate(() => {
      const active = document.querySelector('paint79-editor')!.shadowRoot!.activeElement;
      return active?.closest('[role=toolbar]') ? active.getAttribute('aria-label') : null;
    });
  await expect.poll(focused).not.toBeNull();
  // フォーカスがエディタの中に残っているので、ショートカットが引き続き使える
  await page.keyboard.press('e');
  expect(await tool(page)).toBe('eraser');
});

test('読み取り専用モードでも、ブラシの設定を変更できる', async ({ page }) => {
  await page.evaluate(() => window.paint79.setReadOnly(true));
  await openSettings(page, 'pencil');
  await popover(page).getByRole('slider', { name: '傾き' }).fill('40');
  expect(await page.evaluate(() => window.paint79.getBrushSettings('pencil').tilt)).toBe(0.4);
});
