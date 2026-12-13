// Paint79Editor の表示の拡大・縮小と移動(docs/specs/editor.md の「描画エリア」)
import { expect, test, type Page } from '@playwright/test';
import { COMPACT, resizeContainer, setupEditor } from './helpers/editor';
import { BLACK, expectColor, pixel, WHITE } from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';

const area = (page: Page) => page.getByRole('group', { name: '描画エリア' });

/** 描画エリアから見たキャンバスの表示(位置・表示倍率)と、描画エリアの大きさ */
async function view(page: Page) {
  return page.evaluate(() => {
    const c = window.paint79.getCanvas();
    const a = c.closest('[aria-label="描画エリア"]')!.getBoundingClientRect();
    const r = c.getBoundingClientRect();
    return {
      scale: r.width / parseFloat(c.style.width),
      x: r.left - a.left,
      y: r.top - a.top,
      areaW: a.width,
      areaH: a.height,
    };
  });
}

/** 描画エリアの中央に表示されているキャンバス上の点 */
async function centerPoint(page: Page) {
  const v = await view(page);
  return { x: (v.areaW / 2 - v.x) / v.scale, y: (v.areaH / 2 - v.y) / v.scale };
}

/** 描画エリアを押してフォーカスを移す(点を 1 つ描く) */
async function focusArea(page: Page) {
  await drawStroke(page, [[1, 1]]);
  await expect(area(page)).toBeFocused();
}

test.describe('ショートカット', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 1000, height: 800 });
    await focusArea(page);
  });

  test('Mod + = で拡大、Mod + - で縮小する。段階をたどる', async ({ page }) => {
    const fit = (await view(page)).scale;
    expect(fit).toBeLessThan(2 / 3);
    expect(fit).toBeGreaterThan(0.5);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(2 / 3, 3);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await page.keyboard.press('ControlOrMeta+-');
    await page.keyboard.press('ControlOrMeta+-');
    expect((await view(page)).scale).toBeCloseTo(0.5, 3);
  });

  test('拡大・縮小では、描画エリアの中央に表示していた点を中央に保つ', async ({ page }) => {
    await page.keyboard.press('ControlOrMeta+1');
    await page.keyboard.press('ControlOrMeta+=');
    const before = await centerPoint(page);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    const after = await centerPoint(page);
    expect(after.x).toBeCloseTo(before.x, 0);
    expect(after.y).toBeCloseTo(before.y, 0);
  });

  test('Mod + 1 でも、描画エリアの中央に表示していた点を中央に保つ', async ({ page }) => {
    await page.keyboard.press('ControlOrMeta+1');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ControlOrMeta+=');
    // 中央からずらしておく
    await wheel(page, 100, 100, { deltaX: 120, deltaY: 80 });
    const before = await centerPoint(page);
    await page.keyboard.press('ControlOrMeta+1');
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    const after = await centerPoint(page);
    expect(after.x).toBeCloseTo(before.x, 0);
    expect(after.y).toBeCloseTo(before.y, 0);
  });

  test('Mod + 1 で 100%、Mod + 0 で画面に合わせた表示に戻す', async ({ page }) => {
    const fit = await view(page);
    await page.keyboard.press('ControlOrMeta+1');
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await page.keyboard.press('ControlOrMeta+0');
    const back = await view(page);
    expect(back.scale).toBeCloseTo(fit.scale, 3);
    expect(back.x).toBeCloseTo(fit.x, 0);
    expect(back.y).toBeCloseTo(fit.y, 0);
  });

  test('処理したキー入力は、ブラウザの既定の動作(ページの拡大等)を抑止する', async ({ page }) => {
    await page.evaluate(() => {
      const w = window as unknown as { __prevented: [string, boolean][] };
      w.__prevented = [];
      window.addEventListener('keydown', (e) => w.__prevented.push([e.key, e.defaultPrevented]));
    });
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+-');
    await page.keyboard.press('ControlOrMeta+0');
    await page.keyboard.press('ControlOrMeta+1');
    const r = await page.evaluate(
      () => (window as unknown as { __prevented: [string, boolean][] }).__prevented,
    );
    expect(r.filter(([k]) => ['=', '-', '0', '1'].includes(k))).toEqual([
      ['=', true],
      ['-', true],
      ['0', true],
      ['1', true],
    ]);
  });

  test('読み取り専用モードでも使える', async ({ page }) => {
    await page.evaluate(() => window.paint79.setReadOnly(true));
    await page.keyboard.press('ControlOrMeta+1');
    expect((await view(page)).scale).toBeCloseTo(1, 3);
  });
});

/** キャンバス上の点(ピクセル座標)を、ページの座標にする */
async function toPage(page: Page, x: number, y: number) {
  return page.evaluate(
    ({ x, y }) => {
      const c = window.paint79.getCanvas();
      const r = c.getBoundingClientRect();
      return { x: r.left + (x * r.width) / c.width, y: r.top + (y * r.height) / c.height };
    },
    { x, y },
  );
}

test.describe('拡大した状態での描画', () => {
  test('マウスの実入力で、表示されている位置に描画される', async ({ page }) => {
    // ブラウザによっては、マウスの座標が整数に丸められる。線の中心がずれても中心のピクセルが
    // 塗りつぶされるよう、太めの線にする
    await setupEditor(page, { width: 400, height: 300, lineWidth: 4 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+1');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+='); // 400%
    expect((await view(page)).scale).toBeCloseTo(4, 3);
    const c = await centerPoint(page);
    const from = await toPage(page, c.x - 10, c.y);
    const to = await toPage(page, c.x + 10, c.y);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    expectColor(await pixel(page, c.x, c.y), BLACK);
    expectColor(await pixel(page, c.x, c.y + 6), WHITE);
    expectColor(await pixel(page, c.x + 14, c.y), WHITE);
  });
});

test.describe('画面に合わせた表示', () => {
  test('キャンバスサイズが変わったら、画面に合わせた表示に戻す', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.evaluate(() => window.paint79.resize(2000, 1000));
    const v = await view(page);
    expect(v.scale).toBeCloseTo(Math.min(1, v.areaW / 2000, v.areaH / 1000), 3);
    await page.keyboard.press('ControlOrMeta+=');
    await page.evaluate(() => window.paint79.undo());
    const back = await view(page);
    expect(back.scale).toBeCloseTo(1, 3);
    expect(back.x).toBeCloseTo((back.areaW - 400) / 2, 0);
  });

  test('open() でキャンバスサイズが変わったら、画面に合わせた表示に戻す', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.evaluate(async () => {
      const c = new OffscreenCanvas(1200, 900);
      c.getContext('2d')!.fillRect(0, 0, 10, 10);
      await window.paint79.open(await c.convertToBlob());
    });
    const v = await view(page);
    expect(v.scale).toBeCloseTo(Math.min(1, v.areaW / 1200, v.areaH / 900), 3);
  });

  test('画面に合わせた倍率が 10% 未満の場合は、その倍率まで縮小できる', async ({ page }) => {
    await setupEditor(page, { width: 8000, height: 200 });
    const fit = (await view(page)).scale;
    expect(fit).toBeLessThan(0.1);
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(0.1, 3);
    await wheel(page, 100, 100, { deltaY: 100000, ctrlKey: true });
    expect((await view(page)).scale).toBeCloseTo(fit, 4);
  });

  test('描画エリアの大きさが変わり、表示倍率が範囲の外になった場合は、範囲内に収める', async ({
    page,
  }) => {
    // 描画エリアの幅 520 では、画面に合わせた倍率は 520 / 8000 = 6.5%
    await setupEditor(page, { width: 8000, height: 200 });
    await wheel(page, 100, 100, { deltaY: 100000, ctrlKey: true });
    await wheel(page, 100, 100, { deltaY: -100, ctrlKey: true });
    const scale = (await view(page)).scale;
    expect(scale).toBeGreaterThan((await view(page)).areaW / 8000);
    expect(scale).toBeLessThan(0.1);
    // 描画エリアを広げ、画面に合わせた倍率が 10% を超えると、下限は 10% になる
    await resizeContainer(page, { width: 1400, height: 600 });
    await expect.poll(async () => (await view(page)).areaW).toBeGreaterThan(800);
    await expect.poll(async () => (await view(page)).scale).toBeCloseTo(0.1, 3);
  });

  test('キャンバスサイズが変わらない操作では、表示を変えない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+=');
    const before = await view(page);
    await drawStroke(page, [
      [10, 10],
      [20, 20],
    ]);
    await page.evaluate(() => {
      window.paint79.addLayer();
      window.paint79.undo();
    });
    expect(await view(page)).toEqual(before);
  });

  test('画面に合わせた表示の間は、描画エリアの大きさが変わると計算し直す', async ({ page }) => {
    await setupEditor(page, { width: 1000, height: 800 });
    await resizeContainer(page, { width: 700, height: 500 });
    await expect
      .poll(async () => {
        const v = await view(page);
        return Math.abs(v.scale - Math.min(1, v.areaW / 1000, v.areaH / 800)) < 0.001;
      })
      .toBe(true);
  });

  test('表示が変わらない操作でも、操作をすると画面に合わせた表示ではなくなる', async ({ page }) => {
    // 描画エリアに収まり、画面に合わせた倍率が 100% になる大きさ
    await setupEditor(page, { width: 500, height: 400 });
    await focusArea(page);
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await page.keyboard.press('ControlOrMeta+1');
    await resizeContainer(page, { width: 700, height: 500 });
    await expect.poll(async () => (await view(page)).areaW).toBeLessThan(500);
    // 100% を保つ(画面に合わせた表示なら、収まるように縮小される)
    await expect.poll(async () => (await view(page)).scale).toBeCloseTo(1, 3);
  });

  test('拡大した後は、描画エリアの大きさが変わっても、表示倍率と中央の点を保つ', async ({
    page,
  }) => {
    await setupEditor(page, { width: 1000, height: 800 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+1');
    const before = await centerPoint(page);
    await resizeContainer(page, { width: 760, height: 560 });
    await expect.poll(async () => (await view(page)).areaW).toBeLessThan(600);
    // 描画エリアの大きさの変化は、ResizeObserver で非同期に反映される
    await expect
      .poll(async () => {
        const c = await centerPoint(page);
        return Math.abs(c.x - before.x) < 0.5 && Math.abs(c.y - before.y) < 0.5;
      })
      .toBe(true);
    expect((await view(page)).scale).toBeCloseTo(1, 3);
  });
});

test.describe('表示位置', () => {
  test('描画エリアより大きい場合も、キャンバスの外の余白は見えない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    // 左上付近を中心に拡大しても、キャンバスの左上は描画エリアの左上より内側に入らない
    await page.keyboard.press('ControlOrMeta+1');
    for (let i = 0; i < 6; i++) await page.keyboard.press('ControlOrMeta+=');
    const v = await view(page);
    expect(v.scale).toBeCloseTo(8, 3);
    expect(v.x).toBeLessThanOrEqual(0.5);
    expect(v.y).toBeLessThanOrEqual(0.5);
    expect(v.x + 400 * v.scale).toBeGreaterThanOrEqual(v.areaW - 0.5);
    expect(v.y + 300 * v.scale).toBeGreaterThanOrEqual(v.areaH - 0.5);
  });
});

test.describe('キャンバスの枠線', () => {
  test('表示倍率によらず 1 CSS ピクセルの太さ', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await focusArea(page);
    const border = () =>
      page.evaluate(() => {
        const stage = window.paint79.getCanvas().parentElement!;
        const c = window.paint79.getCanvas();
        const scale = c.getBoundingClientRect().width / parseFloat(c.style.width);
        // box-shadow: <色> 0px 0px 0px <広がり>
        const spread = parseFloat(getComputedStyle(stage).boxShadow.split(' ').at(-1)!);
        return spread * scale;
      });
    expect(await border()).toBeCloseTo(1, 2);
    for (let i = 0; i < 4; i++) await page.keyboard.press('ControlOrMeta+=');
    expect(await border()).toBeCloseTo(1, 2);
    await page.keyboard.press('ControlOrMeta+0');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ControlOrMeta+-');
    expect(await border()).toBeCloseTo(1, 2);
  });
});

/** キャンバスの image-rendering(補間せずに表示しているか) */
const rendering = (page: Page) =>
  page.evaluate(() => getComputedStyle(window.paint79.getCanvas()).imageRendering);

test.describe('ドット表示', () => {
  test('画像の 1 ピクセルが 2 デバイスピクセル以上になる場合は、補間せずに表示する', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, pixelRatio: 1 });
    await focusArea(page);
    const dpr = await page.evaluate(() => devicePixelRatio);
    await page.keyboard.press('ControlOrMeta+1');
    expect(await rendering(page)).toBe(dpr >= 2 ? 'pixelated' : 'auto');
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+=');
    expect(await rendering(page)).toBe('pixelated');
  });
});

test.describe('ドット表示(devicePixelRatio 1)', () => {
  // 期待値を実装と同じ式で求めないよう、devicePixelRatio を 1 に固定する
  test.use({ deviceScaleFactor: 1 });

  test('判定には pixelRatio を使う(表示倍率 × devicePixelRatio ÷ pixelRatio が 2 以上)', async ({
    page,
  }) => {
    // 600 x 450 ピクセルのキャンバスを、既定では 400 x 300 CSS ピクセルで表示する
    await setupEditor(page, { width: 600, height: 450, pixelRatio: 1.5 });
    await focusArea(page);
    const dpr = await page.evaluate(() => devicePixelRatio);
    await page.keyboard.press('ControlOrMeta+1');
    for (let i = 0; i < 2; i++) await page.keyboard.press('ControlOrMeta+='); // 200%
    expect(dpr).toBe(1);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    // 2 × 1 ÷ 1.5 ≒ 1.33 < 2(pixelRatio を考慮しなければ 2 × 1 = 2 で補間しない表示になる)
    expect(await rendering(page)).toBe('auto');
    await page.keyboard.press('ControlOrMeta+='); // 300%
    expect((await view(page)).scale).toBeCloseTo(3, 3);
    // 3 × 1 ÷ 1.5 = 2
    expect(await rendering(page)).toBe('pixelated');
  });
});

test.describe('ツールバー', () => {
  const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
  const zoomButton = (page: Page) => toolbar(page).getByRole('button', { name: /^表示倍率/ });
  const popover = (page: Page) => page.getByRole('dialog', { name: '表示倍率' });

  test('表示倍率ボタンに現在の表示倍率を表示する', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await expect(zoomButton(page)).toHaveAccessibleName('表示倍率 100%');
    await expect(zoomButton(page)).toHaveText('100%');
    await setupEditor(page, { width: 1000, height: 800 });
    const v = await view(page);
    const percent = `${Math.round(v.scale * 100)}%`;
    await expect(zoomButton(page)).toHaveText(percent);
    await expect(zoomButton(page)).toHaveAccessibleName(`表示倍率 ${percent}`);
  });

  test('ポップオーバーの縮小・拡大で段階をたどり、押してもポップオーバーは閉じない', async ({
    page,
  }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await zoomButton(page).click();
    await expect(popover(page)).toBeVisible();
    await popover(page).getByRole('button', { name: '拡大' }).click();
    await popover(page).getByRole('button', { name: '拡大' }).click();
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await expect(popover(page)).toBeVisible();
    await expect(zoomButton(page)).toHaveText('200%');
    await popover(page).getByRole('button', { name: '縮小' }).click();
    expect((await view(page)).scale).toBeCloseTo(1.5, 3);
  });

  test('ポップオーバーには、見出しと現在の表示倍率を表示する', async ({ page }) => {
    // 「100%」の項目と区別できるよう、100% 以外の倍率で確かめる
    await setupEditor(page, { width: 1000, height: 800 });
    const percent = `${Math.round((await view(page)).scale * 100)}%`;
    await zoomButton(page).click();
    await expect(popover(page).getByText('表示倍率', { exact: true })).toBeVisible();
    await expect(popover(page).getByText(percent, { exact: true })).toBeVisible();
    await popover(page).getByRole('button', { name: '拡大' }).click();
    await expect(popover(page).getByText('67%', { exact: true })).toBeVisible();
  });

  test('100% と画面に合わせる', async ({ page }) => {
    await setupEditor(page, { width: 1000, height: 800 });
    const fit = (await view(page)).scale;
    await zoomButton(page).click();
    await popover(page).getByRole('button', { name: '100%', exact: true }).click();
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await popover(page).getByRole('button', { name: '画面に合わせる' }).click();
    expect((await view(page)).scale).toBeCloseTo(fit, 3);
  });

  test('それ以上拡大・縮小できない場合は無効にする', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await zoomButton(page).click();
    const zoomIn = popover(page).getByRole('button', { name: '拡大' });
    const zoomOut = popover(page).getByRole('button', { name: '縮小' });
    for (let i = 0; i < 8; i++) await zoomIn.click();
    await expect(zoomIn).toBeDisabled();
    expect((await view(page)).scale).toBeCloseTo(16, 3);
    for (let i = 0; i < 13; i++) await zoomOut.click();
    await expect(zoomOut).toBeDisabled();
    await expect(zoomIn).toBeEnabled();
    expect((await view(page)).scale).toBeCloseTo(0.1, 3);
  });

  test('キーボードで上限・下限まで進めて項目が無効になっても、フォーカスはポップオーバーの中に残る', async ({
    page,
  }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await zoomButton(page).focus();
    await page.keyboard.press('Enter');
    const zoomIn = popover(page).getByRole('button', { name: '拡大' });
    await expect(zoomIn).toBeFocused();
    for (let i = 0; i < 8; i++) await page.keyboard.press('Enter');
    await expect(zoomIn).toBeDisabled();
    await expect(popover(page).getByRole('button', { name: '縮小' })).toBeFocused();
    for (let i = 0; i < 13; i++) await page.keyboard.press('Enter');
    expect((await view(page)).scale).toBeCloseTo(0.1, 3);
    await expect(zoomIn).toBeFocused();
    // 下限から一度に上限まで拡大しても(ホイール)、フォーカスはポップオーバーの中に残る
    await wheel(page, 50, 50, { deltaY: -100000, ctrlKey: true });
    expect((await view(page)).scale).toBeCloseTo(16, 3);
    await expect(popover(page).getByRole('button', { name: '縮小' })).toBeFocused();
    // Esc で閉じられる
    await page.keyboard.press('Escape');
    await expect(popover(page)).toBeHidden();
    await expect(zoomButton(page)).toBeFocused();
  });

  test('UI の言語の書式で表示する', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, locale: 'en' });
    const button = page.getByRole('toolbar', { name: 'Toolbar' }).getByRole('button', {
      name: 'Zoom 100%',
    });
    await expect(button).toBeVisible();
    await page.evaluate(() => window.editor.setLocale('ar'));
    const text = await page.evaluate(() =>
      new Intl.NumberFormat('ar', { style: 'percent', maximumFractionDigits: 0 }).format(1),
    );
    await expect(page.getByRole('button', { name: `التكبير ${text}` })).toHaveText(text);
  });

  test('コンパクトレイアウトでは、その他メニューに収める。項目を押すとメニューを閉じる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 200, height: 150 }, COMPACT);
    await expect(zoomButton(page)).toBeHidden();
    const more = toolbar(page).getByRole('button', { name: 'その他' });
    const menu = page.getByRole('menu', { name: 'その他' });
    await more.click();
    await menu.getByRole('menuitem', { name: '拡大' }).click();
    await expect(menu).toBeHidden();
    expect((await view(page)).scale).toBeCloseTo(1.5, 3);
    await more.click();
    await menu.getByRole('menuitem', { name: '縮小' }).click();
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await more.click();
    await menu.getByRole('menuitem', { name: '拡大' }).click();
    await more.click();
    await menu.getByRole('menuitem', { name: '100%' }).click();
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await more.click();
    await menu.getByRole('menuitem', { name: '拡大' }).click();
    await more.click();
    await menu.getByRole('menuitem', { name: '画面に合わせる' }).click();
    const v = await view(page);
    expect(v.scale).toBeCloseTo(Math.min(1, v.areaW / 200, v.areaH / 150), 3);
  });
});

/**
 * 描画エリアの (ax, ay) で、ホイールのイベントを合成して送出する。既定の動作が抑止されたかと、
 * イベントが実際に持っていた位置(描画エリアの座標)を返す。ブラウザによっては、MouseEvent の
 * clientX / clientY の端数が丸められるため
 */
async function wheel(
  page: Page,
  ax: number,
  ay: number,
  init: { deltaX?: number; deltaY?: number } & Partial<
    Pick<WheelEventInit, 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'deltaMode'>
  >,
): Promise<{ prevented: boolean; x: number; y: number }> {
  return page.evaluate(
    ({ ax, ay, init }) => {
      const c = window.paint79.getCanvas();
      const a = c.closest('[aria-label]')!.getBoundingClientRect();
      const e = new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: a.left + ax,
        clientY: a.top + ay,
        ...init,
      });
      c.dispatchEvent(e);
      return { prevented: e.defaultPrevented, x: e.clientX - a.left, y: e.clientY - a.top };
    },
    { ax, ay, init },
  );
}

test.describe('ホイール', () => {
  for (const mod of ['ctrlKey', 'metaKey', 'altKey'] as const) {
    test(`${mod} を押しながらのホイールで、ポインターの位置を中心に拡大・縮小する`, async ({
      page,
    }) => {
      await setupEditor(page, { width: 400, height: 300 });
      const before = await view(page);
      // ポインターの位置に表示されているキャンバス上の点 (100, 80)
      const ax = before.x + 100;
      const ay = before.y + 80;
      // ポインターの位置の点を保ったときに、表示位置の制約(余白が見えない範囲)に収まる倍率まで
      // 拡大する(制約に収まらない場合は、制約が優先される)
      const w = await wheel(page, ax, ay, { deltaY: -600, [mod]: true });
      expect(w.prevented).toBe(true);
      // イベントの位置に表示されていたキャンバス上の点
      const px = (w.x - before.x) / before.scale;
      const py = (w.y - before.y) / before.scale;
      const after = await view(page);
      expect(after.scale).toBeGreaterThan(3);
      expect(after.x + px * after.scale).toBeCloseTo(w.x, 0);
      expect(after.y + py * after.scale).toBeCloseTo(w.y, 0);
      await wheel(page, ax, ay, { deltaY: 600, [mod]: true });
      expect((await view(page)).scale).toBeCloseTo(1, 3);
    });
  }

  test('実際のホイールの入力でも、拡大・縮小と移動ができる', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const box = (await area(page).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -500);
    await page.keyboard.up('Control');
    // 縦にもはみ出す(描画エリアの高さ 547 を超える)倍率まで拡大する
    await expect.poll(async () => (await view(page)).scale).toBeGreaterThan(2.5);
    const before = await view(page);
    await page.mouse.wheel(0, 30);
    await expect.poll(async () => (await view(page)).y).toBeLessThan(before.y - 1);
  });

  test('destroy() の後は、ホイールとジェスチャーのイベントを扱わない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const r = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const el = c.closest('[aria-label]')!;
      window.editor.destroy();
      const results: boolean[] = [];
      for (const e of [
        new WheelEvent('wheel', { cancelable: true, ctrlKey: true, deltaY: -100 }),
        new UIEvent('gesturestart', { cancelable: true }),
      ]) {
        el.dispatchEvent(e);
        results.push(e.defaultPrevented);
      }
      return results;
    });
    expect(r).toEqual([false, false]);
  });

  test('拡縮の範囲を超えない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await wheel(page, 100, 100, { deltaY: -100000, ctrlKey: true });
    expect((await view(page)).scale).toBeCloseTo(16, 3);
    await wheel(page, 100, 100, { deltaY: 100000, ctrlKey: true });
    expect((await view(page)).scale).toBeCloseTo(0.1, 3);
  });

  test('キャンバスがはみ出している方向には、修飾キーのないホイールで移動する', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+=');
    const before = await view(page); // 800 x 600 で、描画エリアからはみ出す
    expect((await wheel(page, 100, 100, { deltaY: 20 })).prevented).toBe(true);
    let after = await view(page);
    expect(after.y).toBeCloseTo(before.y - 20, 0);
    expect(after.x).toBeCloseTo(before.x, 0);
    // Shift を押しながらでは横に移動する
    expect((await wheel(page, 100, 100, { deltaY: 30, shiftKey: true })).prevented).toBe(true);
    after = await view(page);
    expect(after.x).toBeCloseTo(before.x - 30, 0);
  });

  test('画面に合わせた倍率の計算誤差は、はみ出しとみなさない。画面に合わせた表示も保つ', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 });
    // 画面に合わせた倍率(描画エリアの高さ / 2153)で表示すると、計算上わずかに描画エリアを超える
    const areaH = (await view(page)).areaH;
    const height = await page.evaluate((h) => {
      for (let n = 1000; n < 5000; n++) if (n * (h / n) > h) return n;
      return 0;
    }, areaH);
    expect(height).toBeGreaterThan(0);
    await page.evaluate((h) => window.paint79.resize(100, h), height);
    expect((await wheel(page, 100, 100, { deltaY: 40 })).prevented).toBe(false);
    // 画面に合わせた表示のままなので、描画エリアの大きさが変わると計算し直す
    await resizeContainer(page, { width: 700, height: 500 });
    await expect
      .poll(async () => {
        const v = await view(page);
        return Math.abs(v.scale - Math.min(1, v.areaW / 100, v.areaH / height)) < 0.0005;
      })
      .toBe(true);
  });

  test('はみ出していない場合は、ブラウザの既定の動作(ページのスクロール)に任せる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const before = await view(page);
    expect((await wheel(page, 100, 100, { deltaY: 40 })).prevented).toBe(false);
    expect((await wheel(page, 100, 100, { deltaY: 40, shiftKey: true })).prevented).toBe(false);
    expect(await view(page)).toEqual(before);
  });
});

test.describe('ストロークの描画中', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+='); // はみ出すまで拡大しておく
  });

  test('ピンチ以外の拡大・縮小・移動は行わない。既定の動作の抑止は行う', async ({ page }) => {
    const before = await view(page);
    await drawStroke(
      page,
      [
        [100, 100],
        [120, 100],
      ],
      { keepDown: true },
    );
    await page.keyboard.press('ControlOrMeta+=');
    expect((await wheel(page, 100, 100, { deltaY: -200, ctrlKey: true })).prevented).toBe(true);
    expect((await wheel(page, 100, 100, { deltaY: 20 })).prevented).toBe(true);
    await page.getByRole('button', { name: /^表示倍率/ }).click();
    await page
      .getByRole('dialog', { name: '表示倍率' })
      .getByRole('button', { name: '拡大' })
      .click();
    expect(await view(page)).toEqual(before);
  });

  test('ストロークを描き終えた後、取り消された後は、操作できる', async ({ page }) => {
    await drawStroke(page, [
      [100, 100],
      [120, 100],
    ]);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(3, 3);
    await drawStroke(
      page,
      [
        [100, 100],
        [120, 100],
      ],
      { cancel: true },
    );
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(4, 3);
    // 描画中に、API でストロークが取り消された場合も、ポインターを離した後は操作できる
    await drawStroke(page, [[100, 100]], { keepDown: true });
    await page.evaluate(() => window.paint79.undo());
    await sendPointer(page, 'pointerup', [100, 100]);
    await page.keyboard.press('ControlOrMeta+=');
    expect((await view(page)).scale).toBeCloseTo(6, 3);
  });
});

type Kind = 'touch' | 'pen' | 'mouse';

/** 描画エリアの (ax, ay) に、ポインターのイベントを合成して送出する */
async function point(
  page: Page,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  id: number,
  ax: number,
  ay: number,
  pointerType: Kind = 'touch',
) {
  await page.evaluate(
    ({ type, id, ax, ay, pointerType }) => {
      const c = window.paint79.getCanvas();
      const a = c.closest('[aria-label]')!.getBoundingClientRect();
      c.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerId: id,
          pointerType,
          // ID 11 と 14 以降のタッチは、すべての指が離れた後に最初に触れた指(主ポインター)とする
          isPrimary: pointerType !== 'touch' || id === 11 || id >= 14,
          clientX: a.left + ax,
          clientY: a.top + ay,
          pressure: type === 'pointerup' ? 0 : 0.5,
          button: type === 'pointerdown' || type === 'pointerup' ? 0 : -1,
          buttons: type === 'pointerdown' || type === 'pointermove' ? 1 : 0,
        }),
      );
    },
    { type, id, ax, ay, pointerType },
  );
}

/** 描画エリアの座標の点に表示されているキャンバス上の点(ピクセル座標) */
async function canvasAt(page: Page, ax: number, ay: number) {
  const v = await view(page);
  const density = await page.evaluate(() => {
    const c = window.paint79.getCanvas();
    return c.width / parseFloat(c.style.width);
  });
  return { x: ((ax - v.x) / v.scale) * density, y: ((ay - v.y) / v.scale) * density };
}

test.describe('スポイトの操作中', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, background: '#336699', tool: 'eyedropper' });
  });

  /** 描画エリアの座標の点を、マウスで押す(キャンバスの外の余白も押せるよう、描画エリアに送る) */
  async function areaDown(page: Page, ax: number, ay: number, button = 0) {
    await page.evaluate(
      ({ ax, ay, button }) => {
        const c = window.paint79.getCanvas();
        const el = c.closest<HTMLElement>('[aria-label]')!;
        const a = el.getBoundingClientRect();
        const r = c.getBoundingClientRect();
        const x = a.left + ax;
        const y = a.top + ay;
        const onCanvas = x >= r.left && x < r.right && y >= r.top && y < r.bottom;
        const target = onCanvas ? c : el;
        target.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            cancelable: true,
            composed: true,
            pointerId: 1,
            pointerType: 'mouse',
            isPrimary: true,
            clientX: x,
            clientY: y,
            button,
            buttons: button === 0 ? 1 : 2,
          }),
        );
      },
      { ax, ay, button },
    );
  }

  test('キャンバスを押してから離すまでは、ピンチ以外の拡大・縮小を行わない', async ({ page }) => {
    const v0 = await view(page);
    await areaDown(page, v0.areaW / 2, v0.areaH / 2);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#336699');
    await wheel(page, v0.areaW / 2, v0.areaH / 2, { deltaY: -200, ctrlKey: true });
    expect(await view(page)).toEqual(v0);
  });

  test('マウスの pointerup を取りこぼしても、ボタンを離した移動で操作を終え、拡大・縮小できる', async ({
    page,
  }) => {
    const v0 = await view(page);
    await areaDown(page, v0.areaW / 2, v0.areaH / 2);
    // pointerup が届かず、ボタンがすべて離されたマウスの移動を受けた
    await sendPointer(page, 'pointermove', [10, 10], { buttons: 0 });
    await wheel(page, v0.areaW / 2, v0.areaH / 2, { deltaY: -200, ctrlKey: true });
    expect((await view(page)).scale).toBeGreaterThan(1);
  });

  test('色を拾ったときのリスナーでツールを切り替えても、離すまでは操作中として扱う', async ({
    page,
  }) => {
    // 拾った直後にペンへ戻すアプリケーション。リスナーは pointerdown の処理の中で呼ばれる
    await page.evaluate(() =>
      window.paint79.on('toolchange', ({ tool }) => {
        if (tool === 'eyedropper') window.paint79.setTool('pen');
      }),
    );
    const v0 = await view(page);
    await areaDown(page, v0.areaW / 2, v0.areaH / 2);
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('pen');
    await wheel(page, v0.areaW / 2, v0.areaH / 2, { deltaY: -200, ctrlKey: true });
    expect(await view(page)).toEqual(v0);
  });

  test('キャンバスの外の余白を押した場合は、操作中として扱わない', async ({ page }) => {
    const v0 = await view(page);
    expect(v0.x).toBeGreaterThan(10);
    await areaDown(page, 5, 5);
    await wheel(page, v0.areaW / 2, v0.areaH / 2, { deltaY: -200, ctrlKey: true });
    expect((await view(page)).scale).toBeGreaterThan(1);
  });

  test('操作が始まらない押し方(マウスの主ボタン以外)は、操作中として扱わない', async ({ page }) => {
    const v0 = await view(page);
    await areaDown(page, v0.areaW / 2, v0.areaH / 2, 2);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#000000');
    await wheel(page, v0.areaW / 2, v0.areaH / 2, { deltaY: -200, ctrlKey: true });
    expect((await view(page)).scale).toBeGreaterThan(1);
  });
});

test.describe('ピンチ', () => {
  test('2 本目の指で、1 本目の指で描きかけていたストロークを取り消し、ピンチで拡大・移動する', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    // 1 本目の指で線を描きかける
    await point(page, 'pointerdown', 11, cx - 25, cy - 20);
    await point(page, 'pointermove', 11, cx - 25, cy);
    const drawn = await canvasAt(page, cx - 25, cy - 10);
    expectColor(await pixel(page, drawn.x, drawn.y), BLACK);
    // 2 本目の指が触れると、ストロークを取り消す
    await point(page, 'pointerdown', 12, cx + 25, cy);
    expectColor(await pixel(page, drawn.x, drawn.y), WHITE);
    const mid = await canvasAt(page, cx, cy);
    // 間隔を 50 から 200 に広げ、中点を (10, 10) 動かす
    for (const t of [0.5, 1]) {
      const half = 25 + 75 * t;
      await point(page, 'pointermove', 11, cx + 10 * t - half, cy + 10 * t);
      await point(page, 'pointermove', 12, cx + 10 * t + half, cy + 10 * t);
    }
    const v = await view(page);
    expect(v.scale).toBeCloseTo(4, 3);
    // 最初の中点に表示されていたキャンバス上の点が、移動した中点に表示される
    expect(v.x + mid.x * v.scale).toBeCloseTo(cx + 10, 0);
    expect(v.y + mid.y * v.scale).toBeCloseTo(cy + 10, 0);
    await point(page, 'pointerup', 11, cx - 90, cy + 10);
    await point(page, 'pointerup', 12, cx + 110, cy + 10);
    // ピンチの間、2 本の指のどちらでも描画しない
    expect(await page.evaluate(() => [window.paint79.canUndo(), window.paint79.canRedo()])).toEqual(
      [false, false],
    );
    const p = await canvasAt(page, cx + 50, cy + 10);
    expectColor(await pixel(page, p.x, p.y), WHITE);
  });

  test('どちらかの指を離したらピンチを終え、残った指では何もしない。すべて離した後は描ける', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointermove', 12, cx + 75, cy);
    const scale = (await view(page)).scale;
    expect(scale).toBeCloseTo(2, 3);
    await point(page, 'pointerup', 12, cx + 75, cy);
    // 残った指を動かしても、表示も描画も変わらない
    const before = await view(page);
    await point(page, 'pointermove', 11, cx - 25, cy + 40);
    // 新しい指が触れても、すべて離すまではピンチも描画もしない
    await point(page, 'pointerdown', 13, cx, cy - 40);
    await point(page, 'pointermove', 13, cx + 30, cy - 40);
    expect(await view(page)).toEqual(before);
    await point(page, 'pointerup', 11, cx - 25, cy + 40);
    await point(page, 'pointerup', 13, cx + 30, cy - 40);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
    // すべての指を離した後は、通常どおり描ける
    await point(page, 'pointerdown', 14, cx - 20, cy);
    await point(page, 'pointermove', 14, cx + 20, cy);
    await point(page, 'pointerup', 14, cx + 20, cy);
    const p = await canvasAt(page, cx, cy);
    expectColor(await pixel(page, p.x, p.y), BLACK);
  });

  test('指の pointerup を取りこぼしても、次の主ポインターの指から通常どおり扱う', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointerup', 12, cx + 25, cy);
    // 11 の pointerup が届かなかった
    await point(page, 'pointerdown', 21, cx - 20, cy + 40);
    await point(page, 'pointermove', 21, cx + 20, cy + 40);
    await point(page, 'pointerup', 21, cx + 20, cy + 40);
    const p = await canvasAt(page, cx, cy + 40);
    expectColor(await pixel(page, p.x, p.y), BLACK);
  });

  test('2 本目の指で、1 本目の指で操作していたスポイトを取り消し、描画色を元に戻してピンチにする', async ({
    page,
  }) => {
    await setupEditor(page, {
      width: 400,
      height: 300,
      background: '#336699',
      color: '#123456',
      tool: 'eyedropper',
    });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#336699');
    await point(page, 'pointerdown', 12, cx + 25, cy);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#123456');
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await point(page, 'pointerup', 11, cx - 25, cy);
    await point(page, 'pointerup', 12, cx + 75, cy);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#123456');
  });

  test('指でスポイトを操作している途中に、Paint79 が無視するペンが触れても、2 本目の指でピンチにする', async ({
    page,
  }) => {
    // palmRejection が false なので、ペンはタッチの操作を置き換えない
    await setupEditor(page, {
      width: 400,
      height: 300,
      background: '#336699',
      color: '#123456',
      tool: 'eyedropper',
    });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 5, cx, cy - 40, 'pen');
    await point(page, 'pointerdown', 12, cx + 25, cy);
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#123456');
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
  });

  test('ペンでスポイトを操作している途中は、ピンチを始めない', async ({ page }) => {
    await setupEditor(page, {
      width: 400,
      height: 300,
      background: '#336699',
      color: '#123456',
      tool: 'eyedropper',
    });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 5, cx - 40, cy, 'pen');
    await point(page, 'pointerdown', 11, cx - 25, cy + 30);
    await point(page, 'pointerdown', 12, cx + 25, cy + 30);
    await point(page, 'pointermove', 12, cx + 75, cy + 30);
    expect(await view(page)).toEqual(v0);
    await point(page, 'pointerup', 5, cx - 40, cy, 'pen');
    expect(await page.evaluate(() => window.paint79.getColor())).toBe('#336699');
  });

  test('ペンで描いている途中は、ピンチを始めない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 5, cx - 40, cy, 'pen');
    await point(page, 'pointerdown', 11, cx - 25, cy + 30);
    await point(page, 'pointerdown', 12, cx + 25, cy + 30);
    await point(page, 'pointermove', 12, cx + 75, cy + 30);
    expect(await view(page)).toEqual(v0);
    await point(page, 'pointermove', 5, cx + 40, cy, 'pen');
    await point(page, 'pointerup', 5, cx + 40, cy, 'pen');
    const p = await canvasAt(page, cx, cy);
    expectColor(await pixel(page, p.x, p.y), BLACK);
  });

  test('ピンチの途中にペンで描き始めたら、ピンチを終え、表示されている位置に描く', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointerdown', 5, cx - 60, cy + 40, 'pen');
    // 指を動かしても、表示は変わらない
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect(await view(page)).toEqual(v0);
    await point(page, 'pointermove', 5, cx + 60, cy + 40, 'pen');
    await point(page, 'pointerup', 5, cx + 60, cy + 40, 'pen');
    const p = await canvasAt(page, cx, cy + 40);
    expectColor(await pixel(page, p.x, p.y), BLACK);
    // 指は、すべて離すまで使わない
    await point(page, 'pointermove', 12, cx + 100, cy);
    expect(await view(page)).toEqual(v0);
  });

  test('ポップオーバーを開いているときに 1 本目の指で閉じても、2 本目の指でピンチになる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await page.getByRole('button', { name: /^表示倍率/ }).click();
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await expect(page.getByRole('dialog', { name: '表示倍率' })).toBeHidden();
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await point(page, 'pointerup', 12, cx + 75, cy);
    await point(page, 'pointerup', 11, cx - 25, cy);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('pointerTypes・読み取り専用モードによらず使える', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, pointerTypes: ['pen'], readOnly: true });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
  });

  test('palmRejection でペンを検出した後も使える', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, palmRejection: true });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 5, 10, 10, 'pen');
    await point(page, 'pointerup', 5, 10, 10, 'pen');
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
  });

  test('3 本目の指は使わない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await point(page, 'pointerdown', 13, cx, cy + 40);
    await point(page, 'pointermove', 13, cx + 50, cy + 40);
    expect(await view(page)).toEqual(v0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });
});

test.describe('Space を押しながらドラッグ', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, lineWidth: 6 });
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+=');
    await page.keyboard.press('ControlOrMeta+='); // はみ出すまで拡大しておく
    await page.evaluate(() => window.paint79.clearHistory());
  });

  const areaCursor = (page: Page) =>
    page.evaluate(() => getComputedStyle(window.paint79.getCanvas()).cursor);

  test('表示位置を移動し、ストロークは描かない', async ({ page }) => {
    const before = await view(page);
    const box = (await area(page).boundingBox())!;
    const sx = box.x + 200;
    const sy = box.y + 200;
    await page.keyboard.down('Space');
    expect(await areaCursor(page)).toBe('grab');
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    expect(await areaCursor(page)).toBe('grabbing');
    await page.mouse.move(sx - 30, sy - 20, { steps: 3 });
    await page.mouse.up();
    await page.keyboard.up('Space');
    const after = await view(page);
    expect(after.x).toBeCloseTo(before.x - 30, 0);
    expect(after.y).toBeCloseTo(before.y - 20, 0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
    expect(await areaCursor(page)).not.toBe('grab');
    // Space を離した後は、通常どおり描く
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    await page.mouse.move(sx + 30, sy, { steps: 3 });
    await page.mouse.up();
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
    expect(await view(page)).toEqual(after);
  });

  test('pointerup を取りこぼしても、同じポインターの次の pointerdown からドラッグし直す', async ({
    page,
  }) => {
    await page.keyboard.down('Space');
    const before = await view(page);
    await point(page, 'pointerdown', 1, 100, 100, 'mouse');
    await point(page, 'pointermove', 1, 80, 90, 'mouse');
    // pointerup が届かなかった
    await point(page, 'pointerdown', 1, 200, 200, 'mouse');
    await point(page, 'pointermove', 1, 190, 200, 'mouse');
    await point(page, 'pointerup', 1, 190, 200, 'mouse');
    await page.keyboard.up('Space');
    const after = await view(page);
    expect(after.x).toBeCloseTo(before.x - 30, 0);
    expect(after.y).toBeCloseTo(before.y - 10, 0);
  });

  test('ポインターの種類は問わない(タッチ・ペン)', async ({ page }) => {
    await page.keyboard.down('Space');
    const before = await view(page);
    await point(page, 'pointerdown', 11, 100, 100);
    await point(page, 'pointermove', 11, 80, 100);
    await point(page, 'pointerup', 11, 80, 100);
    await point(page, 'pointerdown', 5, 100, 100, 'pen');
    await point(page, 'pointermove', 5, 100, 90, 'pen');
    await point(page, 'pointerup', 5, 100, 90, 'pen');
    await page.keyboard.up('Space');
    const after = await view(page);
    expect(after.x).toBeCloseTo(before.x - 20, 0);
    expect(after.y).toBeCloseTo(before.y - 10, 0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('指でドラッグしている途中に 2 本目の指が触れたら、ドラッグを終えてピンチにする', async ({
    page,
  }) => {
    await page.keyboard.down('Space');
    await point(page, 'pointerdown', 11, 200, 200);
    await point(page, 'pointerdown', 12, 250, 200);
    await point(page, 'pointermove', 12, 300, 200);
    const pinched = await view(page);
    expect(pinched.scale).toBeCloseTo(4, 3);
    await point(page, 'pointerup', 12, 300, 200);
    // 残った指を動かしても、表示は変わらない
    await point(page, 'pointermove', 11, 150, 150);
    // すべての指を離すまでは、新しい指でもドラッグしない
    await point(page, 'pointerdown', 13, 100, 100);
    await point(page, 'pointermove', 13, 50, 50);
    expect(await view(page)).toEqual(pinched);
    await point(page, 'pointerup', 13, 50, 50);
    await point(page, 'pointerup', 11, 150, 150);
    await page.keyboard.up('Space');
  });

  test('ポインターの捕捉を失ったら、ドラッグを終える', async ({ page }) => {
    await page.keyboard.down('Space');
    const before = await view(page);
    await point(page, 'pointerdown', 1, 200, 200, 'mouse');
    await page.evaluate(() =>
      window.paint79
        .getCanvas()
        .closest('[aria-label]')!
        .dispatchEvent(
          new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse' }),
        ),
    );
    await point(page, 'pointermove', 1, 150, 150, 'mouse');
    expect(await view(page)).toEqual(before);
    await page.keyboard.up('Space');
  });

  test('マウスのボタンがすべて離されている pointermove を受けたら、ドラッグを終える', async ({
    page,
  }) => {
    await page.keyboard.down('Space');
    const before = await view(page);
    await point(page, 'pointerdown', 1, 200, 200, 'mouse');
    await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const a = c.closest('[aria-label]')!.getBoundingClientRect();
      c.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          composed: true,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: a.left + 150,
          clientY: a.top + 150,
          buttons: 0,
        }),
      );
    });
    await point(page, 'pointermove', 1, 100, 100, 'mouse');
    expect(await view(page)).toEqual(before);
    await page.keyboard.up('Space');
  });

  test('ウィンドウのフォーカスを失ったら、Space を押していない状態に戻す', async ({ page }) => {
    await page.keyboard.down('Space');
    expect(await areaCursor(page)).toBe('grab');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    expect(await areaCursor(page)).not.toBe('grab');
    await page.keyboard.up('Space');
  });

  test('ドラッグの途中で拡大・縮小しても、その後の移動で表示倍率を戻さない', async ({ page }) => {
    await page.keyboard.down('Space');
    await point(page, 'pointerdown', 1, 200, 200, 'mouse');
    await point(page, 'pointermove', 1, 190, 200, 'mouse');
    await page.keyboard.press('ControlOrMeta+='); // 200% → 300%
    const zoomed = await view(page);
    expect(zoomed.scale).toBeCloseTo(3, 3);
    await point(page, 'pointermove', 1, 180, 195, 'mouse');
    const after = await view(page);
    expect(after.scale).toBeCloseTo(3, 3);
    expect(after.x).toBeCloseTo(zoomed.x - 10, 0);
    expect(after.y).toBeCloseTo(zoomed.y - 5, 0);
    await point(page, 'pointerup', 1, 180, 195, 'mouse');
    await page.keyboard.up('Space');
  });

  test('Space の既定の動作(ページのスクロール)を抑止する', async ({ page }) => {
    await page.evaluate(() => {
      const w = window as unknown as { __prevented: boolean[] };
      w.__prevented = [];
      window.addEventListener('keydown', (e) => {
        if (e.key === ' ') w.__prevented.push(e.defaultPrevented);
      });
    });
    await page.keyboard.press('Space');
    expect(
      await page.evaluate(() => (window as unknown as { __prevented: boolean[] }).__prevented),
    ).toEqual([true]);
  });

  test('ボタンにフォーカスがある場合は、その項目を押す操作になる', async ({ page }) => {
    const eraser = page.getByRole('button', { name: '消しゴム' });
    await eraser.focus();
    await page.keyboard.down('Space');
    expect(await areaCursor(page)).not.toBe('grab');
    await page.keyboard.up('Space');
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('eraser');
  });

  test('描画エリアからフォーカスが離れたら、Space を押していない状態に戻す', async ({ page }) => {
    await page.keyboard.down('Space');
    expect(await areaCursor(page)).toBe('grab');
    await page.getByRole('button', { name: '消しゴム' }).focus();
    expect(await areaCursor(page)).not.toBe('grab');
    await page.keyboard.up('Space');
  });
});

/** Safari のジェスチャーのイベントを合成して送出する(描画エリアの座標)。既定の動作が抑止されたかを返す */
async function gesture(
  page: Page,
  type: 'gesturestart' | 'gesturechange' | 'gestureend',
  scale: number,
  ax: number,
  ay: number,
): Promise<{ prevented: boolean; x: number; y: number }> {
  return page.evaluate(
    ({ type, scale, ax, ay }) => {
      const c = window.paint79.getCanvas();
      const a = c.closest('[aria-label]')!.getBoundingClientRect();
      // GestureEvent は Safari にしかなく、合成もできないため、同じプロパティを持つイベントで代用する
      const e = new UIEvent(type, { bubbles: true, cancelable: true, composed: true });
      const x = Math.round(a.left + ax);
      const y = Math.round(a.top + ay);
      Object.defineProperties(e, {
        scale: { value: scale },
        clientX: { value: x },
        clientY: { value: y },
      });
      c.dispatchEvent(e);
      return { prevented: e.defaultPrevented, x: x - a.left, y: y - a.top };
    },
    { type, scale, ax, ay },
  );
}

test.describe('トラックパッドのピンチ(Safari のジェスチャーのイベント)', () => {
  test('ポインターの位置を中心に拡大・縮小し、既定の動作を抑止する', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const before = await view(page);
    const ax = before.x + 100;
    const ay = before.y + 80;
    expect((await gesture(page, 'gesturestart', 1, ax, ay)).prevented).toBe(true);
    // 途中の倍率で表示位置の制約による補正が入ると、ポインターの位置の点が変わるため、一度に拡大する
    const g = await gesture(page, 'gesturechange', 4, ax, ay);
    expect(g.prevented).toBe(true);
    const px = (g.x - before.x) / before.scale;
    const py = (g.y - before.y) / before.scale;
    const after = await view(page);
    expect(after.scale).toBeCloseTo(4, 3);
    expect(after.x + px * after.scale).toBeCloseTo(g.x, 0);
    expect(after.y + py * after.scale).toBeCloseTo(g.y, 0);
    expect((await gesture(page, 'gestureend', 4, ax, ay)).prevented).toBe(true);
    // 次のジェスチャーは、その時点の表示倍率から拡縮する
    await gesture(page, 'gesturestart', 1, ax, ay);
    await gesture(page, 'gesturechange', 0.5, ax, ay);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
  });

  test('ジェスチャーの間の、修飾キーを押しながらのホイールでは拡縮しない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    await gesture(page, 'gesturestart', 1, 100, 100);
    await gesture(page, 'gesturechange', 2, 100, 100);
    expect((await wheel(page, 100, 100, { deltaY: -200, ctrlKey: true })).prevented).toBe(true);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await gesture(page, 'gestureend', 2, 100, 100);
    await wheel(page, 100, 100, { deltaY: -200, ctrlKey: true });
    expect((await view(page)).scale).toBeGreaterThan(2.2);
  });

  test('タッチのピンチの間は、既定の動作を抑止するだけで拡縮には使わない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    expect((await gesture(page, 'gesturestart', 1, cx, cy)).prevented).toBe(true);
    expect((await gesture(page, 'gesturechange', 3, cx, cy)).prevented).toBe(true);
    expect((await view(page)).scale).toBeCloseTo(1, 3);
    await point(page, 'pointermove', 12, cx + 75, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
  });

  test('タッチのピンチやストロークの間に始まったジェスチャーは、終わるまで拡縮に使わない', async ({
    page,
  }) => {
    await setupEditor(page, { width: 400, height: 300 });
    const v0 = await view(page);
    const cx = v0.areaW / 2;
    const cy = v0.areaH / 2;
    await point(page, 'pointerdown', 11, cx - 25, cy);
    await point(page, 'pointerdown', 12, cx + 25, cy);
    await gesture(page, 'gesturestart', 1, cx, cy);
    await point(page, 'pointermove', 12, cx + 75, cy);
    await point(page, 'pointerup', 12, cx + 75, cy);
    await point(page, 'pointerup', 11, cx - 25, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    // 指が離れた後に届いた gesturechange でも、拡縮しない
    expect((await gesture(page, 'gesturechange', 2, cx, cy)).prevented).toBe(true);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await gesture(page, 'gestureend', 2, cx, cy);
    // ストロークの描画中に始まったジェスチャーも同じ
    await point(page, 'pointerdown', 1, 100, 100, 'mouse');
    await gesture(page, 'gesturestart', 1, cx, cy);
    await point(page, 'pointerup', 1, 100, 100, 'mouse');
    await gesture(page, 'gesturechange', 2, cx, cy);
    expect((await view(page)).scale).toBeCloseTo(2, 3);
    await gesture(page, 'gestureend', 2, cx, cy);
    // 次のジェスチャーは拡縮に使う
    await gesture(page, 'gesturestart', 1, cx, cy);
    await gesture(page, 'gesturechange', 1.5, cx, cy);
    expect((await view(page)).scale).toBeCloseTo(3, 3);
  });
});
