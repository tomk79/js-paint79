// Paint79Editor の選択範囲の UI(docs/specs/editor.md の「ツールバー」「選択範囲のメニュー」「ショートカット」)
import { expect, test, type Page } from '@playwright/test';
import { COMPACT, screenColors, setupEditor } from './helpers/editor';
import { drawStroke, sendPointer } from './helpers/pointer';

const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });
const area = (page: Page) => page.getByRole('group', { name: '描画エリア' });
const tool = (page: Page) => page.evaluate(() => window.paint79.getTool());
const bounds = (page: Page) => page.evaluate(() => window.paint79.getSelectionBounds());
const hasSelection = (page: Page) => page.evaluate(() => window.paint79.hasSelection());
const menu = (page: Page) => page.getByRole('menu', { name: '選択範囲' });
const item = (page: Page, name: string) => menu(page).getByRole('menuitem', { name, exact: true });

/** 描画エリアを押してフォーカスを移す(選択ツールで押すと選択を解除するため、スポイトで押す) */
async function focusArea(page: Page) {
  const before = await tool(page);
  await page.evaluate(() => window.paint79.setTool('eyedropper'));
  await drawStroke(page, [[1, 1]]);
  await page.evaluate((t) => window.paint79.setTool(t as 'pen'), before);
  await expect(area(page)).toBeFocused();
}

async function openMenu(page: Page) {
  await toolbar(page).getByRole('button', { name: '選択範囲' }).click();
  await expect(menu(page)).toBeVisible();
}

/** 選択範囲のメニューの項目の有効・無効(メニューの順) */
async function enabledItems(page: Page): Promise<Record<string, boolean>> {
  await openMenu(page);
  const names = [
    'すべてを選択',
    '選択を解除',
    '選択範囲を反転',
    'カット',
    'コピー',
    '結合部分をコピー',
    'ペースト',
    '同じ位置にペースト',
    '消去',
  ];
  const result: Record<string, boolean> = {};
  for (const name of names) result[name] = await item(page, name).isEnabled();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toBeHidden();
  return result;
}

test.describe('ツールバー', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
  });

  test('矩形選択・投げ縄・移動でツールを切り替え、選択中のツールを押された状態にする', async ({
    page,
  }) => {
    for (const [name, value] of [
      ['矩形選択', 'marquee'],
      ['投げ縄', 'lasso'],
      ['移動', 'move'],
    ] as const) {
      const button = toolbar(page).getByRole('button', { name, exact: true });
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await button.click();
      expect(await tool(page)).toBe(value);
      await expect(button).toHaveAttribute('aria-pressed', 'true');
    }
  });

  test('矩形選択でドラッグすると選択範囲を作る', async ({ page }) => {
    await toolbar(page).getByRole('button', { name: '矩形選択' }).click();
    await drawStroke(page, [
      [10, 10],
      [50, 40],
    ]);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 40, height: 30 });
  });

  test('選択範囲のメニューの項目を押すと、操作してメニューを閉じる', async ({ page }) => {
    await openMenu(page);
    await item(page, 'すべてを選択').click();
    await expect(menu(page)).toBeHidden();
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 200, height: 150 });
    await openMenu(page);
    await item(page, '選択範囲を反転').click();
    expect(await hasSelection(page)).toBe(false);
    await page.evaluate(() => window.paint79.selectRect(0, 0, 10, 10));
    await openMenu(page);
    await item(page, '選択を解除').click();
    expect(await hasSelection(page)).toBe(false);
  });

  test('消去は、選択範囲の中を透明にする', async ({ page }) => {
    await drawStroke(page, [
      [0, 20],
      [200, 20],
    ]);
    await page.evaluate(() => window.paint79.selectRect(0, 0, 100, 150));
    await openMenu(page);
    await item(page, '消去').click();
    const alpha = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const ctx = c.getContext('2d')!;
      return [ctx.getImageData(50, 20, 1, 1).data[3], ctx.getImageData(150, 20, 1, 1).data[3]];
    });
    // 背景色は白。消した側は白、残した側は黒
    expect(alpha).toEqual([255, 255]);
    const colors = await page.evaluate(() => {
      const ctx = window.paint79.getCanvas().getContext('2d')!;
      return [ctx.getImageData(50, 20, 1, 1).data[0], ctx.getImageData(150, 20, 1, 1).data[0]];
    });
    expect(colors).toEqual([255, 0]);
  });
});

test.describe('項目の有効・無効', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
  });

  test('選択範囲がない場合は、選択を解除・反転・消去を無効にする', async ({ page }) => {
    expect(await enabledItems(page)).toEqual({
      すべてを選択: true,
      選択を解除: false,
      選択範囲を反転: false,
      カット: true,
      コピー: true,
      結合部分をコピー: true,
      ペースト: true,
      同じ位置にペースト: true,
      消去: false,
    });
    await page.evaluate(() => window.paint79.selectAll());
    expect(Object.values(await enabledItems(page)).every(Boolean)).toBe(true);
  });

  test('読み取り専用モードでは、カット・ペースト・同じ位置にペースト・消去を無効にする', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.paint79.selectAll();
      window.paint79.setReadOnly(true);
    });
    expect(await enabledItems(page)).toEqual({
      すべてを選択: true,
      選択を解除: true,
      選択範囲を反転: true,
      カット: false,
      コピー: true,
      結合部分をコピー: true,
      ペースト: false,
      同じ位置にペースト: false,
      消去: false,
    });
  });

  test('アクティブレイヤーがロック・非表示の場合は、カット・消去を無効にする', async ({ page }) => {
    for (const props of [{ locked: true }, { visible: false }]) {
      await page.evaluate((props) => {
        const p = window.paint79;
        p.setLayerProperties(p.getActiveLayerId(), { locked: false, visible: true });
        p.selectAll();
        p.setLayerProperties(p.getActiveLayerId(), props);
      }, props);
      expect(await enabledItems(page)).toMatchObject({ カット: false, 消去: false, コピー: true });
    }
  });

  test('選択範囲がすべてキャンバスの外にある場合は、カット・コピー・消去を無効にする', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.paint79.selectRect(0, 0, 10, 10);
      window.paint79.moveSelectedPixels(500, 0);
    });
    expect(await enabledItems(page)).toMatchObject({
      選択を解除: true,
      カット: false,
      コピー: false,
      結合部分をコピー: false,
      消去: false,
      ペースト: true,
    });
  });
});

test.describe('ショートカット', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await focusArea(page);
  });

  test('M で矩形選択、L で投げ縄、V で移動', async ({ page }) => {
    await page.keyboard.press('m');
    expect(await tool(page)).toBe('marquee');
    await page.keyboard.press('l');
    expect(await tool(page)).toBe('lasso');
    await page.keyboard.press('v');
    expect(await tool(page)).toBe('move');
  });

  test('Mod + A ですべてを選択、Mod + Shift + I で反転、Mod + D で選択を解除', async ({ page }) => {
    await page.keyboard.press('ControlOrMeta+a');
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 200, height: 150 });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 100, 150));
    await page.keyboard.press('ControlOrMeta+Shift+I');
    expect(await bounds(page)).toEqual({ x: 100, y: 0, width: 100, height: 150 });
    await page.keyboard.press('ControlOrMeta+d');
    expect(await hasSelection(page)).toBe(false);
  });

  test('Delete / Backspace で消去する。無効の条件では何もしない', async ({ page }) => {
    await page.evaluate(() => window.paint79.clearHistory());
    await page.keyboard.press('Delete');
    // 選択範囲がないため、何もしない
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
    await page.evaluate(() => window.paint79.selectRect(0, 0, 10, 10));
    await page.keyboard.press('Backspace');
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
    await page.evaluate(() => {
      window.paint79.clearHistory();
      window.paint79.setReadOnly(true);
    });
    await page.keyboard.press('Delete');
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('Esc は、開いているメニューがあれば閉じ、なければ選択を解除する', async ({ page }) => {
    await page.evaluate(() => window.paint79.selectAll());
    await openMenu(page);
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    expect(await hasSelection(page)).toBe(true);
    await focusArea(page);
    await page.keyboard.press('Escape');
    expect(await hasSelection(page)).toBe(false);
  });

  test('移動ツールでは、矢印キーで 1 ピクセル、Shift を押すと 10 ピクセル動かす', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.paint79.setTool('move');
      window.paint79.selectRect(20, 20, 10, 10);
    });
    await page.keyboard.press('ArrowRight');
    expect(await bounds(page)).toEqual({ x: 21, y: 20, width: 10, height: 10 });
    await page.keyboard.press('Shift+ArrowDown');
    expect(await bounds(page)).toEqual({ x: 21, y: 30, width: 10, height: 10 });
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    expect(await bounds(page)).toEqual({ x: 20, y: 29, width: 10, height: 10 });
  });

  test('矢印キーは、移動ツール以外、読み取り専用モード、ロック中のレイヤーでは動かさない', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.selectRect(20, 20, 10, 10));
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => {
      window.paint79.setTool('move');
      window.paint79.setReadOnly(true);
    });
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => {
      const p = window.paint79;
      p.setReadOnly(false);
      p.setLayerProperties(p.getActiveLayerId(), { locked: true });
    });
    await page.keyboard.press('ArrowRight');
    expect(await bounds(page)).toEqual({ x: 20, y: 20, width: 10, height: 10 });
  });

  test('矢印キーは、描画エリア以外(ツールバー)では動かさない', async ({ page }) => {
    await page.evaluate(() => {
      window.paint79.setTool('move');
      window.paint79.selectRect(20, 20, 10, 10);
    });
    await toolbar(page).getByRole('button', { name: '移動' }).focus();
    await page.keyboard.press('ArrowRight');
    expect(await bounds(page)).toEqual({ x: 20, y: 20, width: 10, height: 10 });
  });
});

test.describe('カーソル', () => {
  test('矩形選択・投げ縄では十字、移動では移動のカーソルを表示する', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    const cursor = () => page.evaluate(() => getComputedStyle(window.paint79.getCanvas()).cursor);
    for (const [value, expected] of [
      ['marquee', 'crosshair'],
      ['lasso', 'crosshair'],
      ['move', 'move'],
    ] as const) {
      await page.evaluate((t) => window.paint79.setTool(t), value);
      expect(await cursor()).toBe(expected);
    }
    await page.evaluate(() => window.paint79.setTool('pen'));
    expect(await cursor()).not.toBe('move');
  });
});

test.describe('操作中の扱い', () => {
  /** 描画エリアの中央でホイールを Ctrl を押しながら回す(拡大) */
  async function zoomByWheel(page: Page) {
    await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const r = c.getBoundingClientRect();
      c.dispatchEvent(
        new WheelEvent('wheel', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: r.left + r.width / 2,
          clientY: r.top + r.height / 2,
          deltaY: -200,
          ctrlKey: true,
        }),
      );
    });
  }
  const scale = (page: Page) =>
    page.evaluate(() => {
      const c = window.paint79.getCanvas();
      return c.getBoundingClientRect().width / parseFloat(c.style.width);
    });

  test('選択・移動の操作中は、ピンチ以外の拡大・縮小を行わない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300 });
    for (const t of ['marquee', 'lasso', 'move'] as const) {
      await page.evaluate((t) => window.paint79.setTool(t), t);
      const before = await scale(page);
      await sendPointer(page, 'pointerdown', [50, 50]);
      await zoomByWheel(page);
      expect(await scale(page)).toBe(before);
      await sendPointer(page, 'pointerup', [50, 50]);
    }
  });

  test('移動が始まらない場合(読み取り専用モード)は、操作中として扱わない', async ({ page }) => {
    await setupEditor(page, { width: 400, height: 300, tool: 'move' });
    await page.evaluate(() => window.paint79.setReadOnly(true));
    const before = await scale(page);
    await sendPointer(page, 'pointerdown', [50, 50]);
    await zoomByWheel(page);
    expect(await scale(page)).toBeGreaterThan(before);
  });
});

test.describe('コンパクトレイアウト', () => {
  test.beforeEach(async ({ page }) => {
    await setupEditor(page, {}, COMPACT);
  });

  test('「選択ツール」のポップオーバーでツールを選び、ボタンにそのツールのアイコンを表示する', async ({
    page,
  }) => {
    const button = toolbar(page).getByRole('button', { name: '選択ツール' });
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    // 標準レイアウトの個別のボタンは表示しない
    await expect(toolbar(page).getByRole('button', { name: '投げ縄' })).toBeHidden();
    await button.click();
    const popover = page.getByRole('dialog', { name: '選択ツール' });
    const lasso = popover.getByRole('button', { name: '投げ縄' });
    const lassoIcon = await lasso.locator('path').getAttribute('d');
    await lasso.click();
    await expect(popover).toBeHidden();
    expect(await tool(page)).toBe('lasso');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(await button.locator('path').getAttribute('d')).toBe(lassoIcon);
    // ほかのツールに切り替えても、最後に選んだ選択ツールのアイコンを表示する
    await page.evaluate(() => window.paint79.setTool('pen'));
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(await button.locator('path').getAttribute('d')).toBe(lassoIcon);
  });

  test('「その他」メニューに、選択範囲のメニューの項目を置く', async ({ page }) => {
    await toolbar(page).getByRole('button', { name: 'その他' }).click();
    const more = page.getByRole('menu', { name: 'その他' });
    await expect(more.getByRole('menuitem', { name: '選択を解除' })).toBeDisabled();
    await more.getByRole('menuitem', { name: 'すべてを選択' }).click();
    await expect(more).toBeHidden();
    expect(await hasSelection(page)).toBe(true);
    await expect(toolbar(page).getByRole('button', { name: '選択範囲' })).toBeHidden();
  });

  test('「その他」メニューがエディタの高さに収まらない場合も、最後の項目まで操作できる', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.selectRect(10, 10, 20, 20));
    await toolbar(page).getByRole('button', { name: 'その他' }).click();
    const more = page.getByRole('menu', { name: 'その他' });
    // 利用者の操作(ホイール)でメニューをスクロールし、最後の項目(消去)を押す。locator.click() は、
    // overflow: hidden の祖先の要素もスクリプトでスクロールして押してしまうため、座標で押す
    const box = (await more.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 1000);
    const last = more.getByRole('menuitem', { name: '消去' });
    await expect
      .poll(async () => {
        const r = (await last.boundingBox())!;
        return r.y + r.height <= COMPACT.height;
      })
      .toBe(true);
    const r = (await last.boundingBox())!;
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await expect(more).toBeHidden();
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
  });
});

test.describe('選択範囲の枠の表示', () => {
  /** 表示倍率(キャンバスの CSS の大きさに対する、画面上の大きさの比) */
  const scale = (page: Page) =>
    page.evaluate(() => {
      const c = window.paint79.getCanvas();
      return c.getBoundingClientRect().width / parseFloat(c.style.width);
    });

  /**
   * 選択範囲の左の辺(キャンバスの x = 50。上下の辺から離れた y = 75 の付近)を横切って、画面に表示されている色を調べ、
   * 白い線がおよそ何 CSS ピクセルの幅で表示されているかを返す(背景は黒)。白い線の上に黒の破線が
   * 重なるため、縦に並んだ 24 行(破線の 3 周期分)を調べ、破線の隙間の行(白い線が見える行)の幅を返す
   */
  async function outlineWidth(page: Page): Promise<number> {
    const { left, top } = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const r = c.getBoundingClientRect();
      const s = r.width / parseFloat(c.style.width);
      return { left: r.left + 50 * s - 8, top: r.top + 75 * s - 12 };
    });
    const points: (readonly [number, number])[] = [];
    for (let y = 0; y < 24; y++) for (let x = 0; x < 17; x++) points.push([x, y]);
    const colors = await screenColors(page, left, top, points);
    let widest = 0;
    for (let y = 0; y < 24; y++) {
      const row = colors.slice(y * 17, (y + 1) * 17);
      // 線が画素の境界をまたぐと、隣り合う 2 つの画素に半分ずつの明るさで表示されるため、
      // 明るさの合計で幅を測る
      widest = Math.max(
        widest,
        row.reduce((sum, [r]) => sum + r! / 255, 0),
      );
    }
    return widest;
  }

  /**
   * 枠が 1 CSS ピクセルの線で表示されるのを待つ(アンチエイリアスの分の誤差を許す)。
   * 表示倍率の変化は、次のフレームで線の太さに反映されるため、待ってから調べる
   */
  async function expectHairline(page: Page) {
    await expect
      .poll(async () => {
        const width = await outlineWidth(page);
        return width > 0.6 && width < 1.5 ? 'hairline' : width;
      })
      .toBe('hairline');
  }

  test('表示倍率によらず、枠の線の太さは 1 CSS ピクセル(docs/specs/selection.md)', async ({
    page,
  }) => {
    // 破線を動かさない(調べる行の間で、破線の位置が変わらないようにする)
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setupEditor(page, { width: 200, height: 150, background: '#000000' });
    await page.evaluate(() => window.paint79.selectRect(50, 10, 100, 130));
    await focusArea(page);
    await page.keyboard.press('ControlOrMeta+1');
    expect(await scale(page)).toBeCloseTo(1, 3);
    await expectHairline(page);
    // 拡大
    for (let i = 0; i < 8 && (await scale(page)) < 4; i++) {
      await page.keyboard.press('ControlOrMeta+=');
    }
    expect(await scale(page)).toBeGreaterThanOrEqual(4);
    await expectHairline(page);
    // 縮小しても、線は消えずに 1 CSS ピクセルで表示する
    await page.keyboard.press('ControlOrMeta+1');
    await page.keyboard.press('ControlOrMeta+-');
    await page.keyboard.press('ControlOrMeta+-');
    expect(await scale(page)).toBeLessThan(0.6);
    await expectHairline(page);
  });
});

test.describe('メニューを開いている間の選択範囲の変更', () => {
  test('フォーカスのある項目が無効になっても、フォーカスはメニューに残り、Esc で閉じられる', async ({
    page,
  }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await page.evaluate(() => window.paint79.selectRect(10, 10, 20, 20));
    await openMenu(page);
    await item(page, '選択を解除').focus();
    await page.keyboard.press('ControlOrMeta+d');
    expect(await hasSelection(page)).toBe(false);
    await expect(item(page, '選択を解除')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
  });
});
