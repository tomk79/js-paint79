// Paint79Editor のパレットの編集画面(docs/specs/editor.md の「パレットの編集画面」以降)
import { expect, test, type Locator, type Page } from '@playwright/test';
import { COMPACT, resizeContainer, setupEditor, STANDARD } from './helpers/editor';
import type * as Paint79Chunk from '../src/format/paint79-chunk';
import {
  clickImage,
  colorButton,
  getColor,
  installPaletteHelpers,
  openPalette,
  libraryEvents,
  recordLibraryEvents,
} from './helpers/palette';

declare global {
  interface Window {
    /** 例外を投げる librarychange のリスナー */
    __throwing: () => void;
    /** 止めている画像のデコード。呼ぶと、そのデコードを進める */
    __heldDecodes: (() => void)[];
  }
}

async function setup(page: Page, size = STANDARD) {
  await setupEditor(page, {}, size);
  await installPaletteHelpers(page);
  await recordLibraryEvents(page);
}

/** 左半分が赤、右半分が青の 20 × 10 の画像を持つパレット「赤青」を渡す */
async function setRedBlue(page: Page) {
  await page.evaluate(async () => {
    const image = await window.__palettePng(20, 10, [
      [0, 0, 10, 10, '#ff0000'],
      [10, 0, 10, 10, '#0000ff'],
    ]);
    await window.editor.setLibrary({ palettes: [{ name: '赤青', image }] });
  });
}

function editDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'パレットを編集' });
}

/** パレットを選んで「編集」(または「新しいパレット」)を押す */
async function openEdit(page: Page, name: string, button = '編集'): Promise<Locator> {
  const popover = await openPalette(page);
  const select = popover.getByRole('combobox', { name: 'パレット' });
  if (await select.count()) await select.selectOption({ label: name });
  await popover.getByRole('button', { name: button, exact: true }).click();
  const dialog = editDialog(page);
  await expect(dialog).toBeVisible();
  // 編集エリアに画像を読み込み終えるまで、保存は無効
  await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
  return dialog;
}

/** 編集エリアのキャンバスの、横方向の中央の線を引く */
async function drawAcross(page: Page, dialog: Locator) {
  const canvas = dialog.getByRole('group', { name: '描画エリア' }).locator('canvas').first();
  const box = (await canvas.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 1, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, y, { steps: 4 });
  await page.mouse.move(box.x + box.width - 1, y, { steps: 4 });
  await page.mouse.up();
}

/** 編集エリアのツールを水彩にする(編集エリアのレイアウトによって、ボタンの場所が異なる) */
async function useWatercolor(dialog: Locator) {
  const button = dialog.getByRole('button', { name: '水彩', exact: true });
  if (!(await button.isVisible())) {
    await dialog.getByRole('button', { name: '描画ツール', exact: true }).click();
  }
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
}

/** data URL の画像の大きさ */
async function dataUrlSize(page: Page, url: string) {
  return page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob());
    return [bitmap.width, bitmap.height];
  }, url);
}

/** data URL の画像の (x, y) のピクセル値 */
async function dataUrlPixel(page: Page, url: string, x: number, y: number) {
  return page.evaluate(
    async ({ url, x, y }) => {
      const blob = await (await fetch(url)).blob();
      const bitmap = await createImageBitmap(blob);
      const c = document.createElement('canvas');
      c.width = bitmap.width;
      c.height = bitmap.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      return [...ctx.getImageData(x, y, 1, 1).data];
    },
    { url, x, y },
  );
}

test.describe('編集画面', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
    await setRedBlue(page);
  });

  test('「編集」で編集画面を開き、パレット名の欄にフォーカスを移す。閉じると描画色のボタンに戻す', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const name = dialog.getByRole('textbox', { name: 'パレット名' });
    await expect(name).toHaveValue('赤青');
    await expect(name).toBeFocused();
    await expect(dialog.getByRole('button', { name: '削除', exact: true })).toBeVisible();
    // 編集エリアは、ツールバー等を備えたエディタ
    await expect(dialog.getByRole('toolbar', { name: 'ツールバー' })).toBeVisible();
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    await expect(colorButton(page)).toBeFocused();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('Shift+Tab で最初の項目から戻ると、編集エリアの中の項目にフォーカスを移す', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toBeFocused();
    // フォーカスがある要素の、編集エリアの中か(編集エリアのエディタの Shadow DOM の中にあるか)
    const inNested = () =>
      page.evaluate(() => {
        const outer = document.querySelector('paint79-editor')!.shadowRoot!;
        const nested = outer.querySelector('.palette-dialog paint79-editor')!.shadowRoot!;
        return nested.activeElement !== null;
      });
    await page.keyboard.press('Shift+Tab');
    expect(await inNested()).toBe(true);
    // さらに戻っても、編集画面の外には出ない
    for (let i = 0; i < 30; i++) await page.keyboard.press('Shift+Tab');
    const inDialog = await page.evaluate(() => {
      const outer = document.querySelector('paint79-editor')!.shadowRoot!;
      const active = outer.activeElement;
      return active !== null && outer.querySelector('.palette-dialog')!.contains(active);
    });
    expect(inDialog).toBe(true);
  });

  test('編集エリアの画像サイズは、幅・高さとも 2048 ピクセルまで。超える場合はエラーを表示して閉じない', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    const nestedSize = () =>
      page.evaluate(() => {
        const outer = document.querySelector('paint79-editor')!.shadowRoot!;
        const nested = outer.querySelector('.palette-dialog paint79-editor')!.shadowRoot!;
        const canvas = nested.querySelector('canvas')!;
        return canvas.getAttribute('width') !== null ? [canvas.width, canvas.height] : null;
      });
    const sizeButton = dialog.getByRole('button', { name: '画像サイズ' });
    const openSize = async () => {
      if (await sizeButton.isVisible()) {
        await sizeButton.click();
      } else {
        await dialog.getByRole('button', { name: 'その他' }).click();
        await page.getByRole('menuitem', { name: '画像サイズ' }).click();
      }
      const size = page.getByRole('dialog', { name: '画像サイズ' });
      await expect(size).toBeVisible();
      return size;
    };
    const before = await nestedSize();
    let size = await openSize();
    await size.getByRole('checkbox', { name: '縦横比を保つ' }).uncheck();
    await size.getByRole('spinbutton', { name: '幅' }).fill('2049');
    await size.getByRole('spinbutton', { name: '高さ' }).fill('10');
    await size.getByRole('button', { name: '決定' }).click();
    await expect(size.getByText('画像が大きすぎるため、変更できません')).toBeVisible();
    await expect(size).toBeVisible();
    expect(await nestedSize()).toEqual(before);
    // 2048 ピクセルちょうどは変更できる
    await size.getByRole('spinbutton', { name: '幅' }).fill('2048');
    await size.getByRole('button', { name: '決定' }).click();
    await expect(size).toBeHidden();
    size = await openSize();
    await expect(size.getByText('2048 × 10')).toBeVisible();
  });

  test('標準パレットでは、名前を変更できず、削除を表示しない', async ({ page }) => {
    const dialog = await openEdit(page, '標準');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toHaveValue('標準');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: '削除', exact: true })).toBeHidden();
  });

  test('描画色と線の太さを引き継ぐ。編集エリアで変えた描画色は、外側のエディタに反映しない', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.paint79.setColor('#00ff00');
      window.paint79.setLineWidth(7);
    });
    const dialog = await openEdit(page, '赤青');
    await expect(dialog.getByRole('button', { name: '線の太さ' })).toContainText('7');
    await dialog.getByRole('button', { name: '描画色' }).click();
    const inner = dialog.getByRole('dialog', { name: 'パレット' });
    const code = inner.getByRole('textbox', { name: 'カラーコード' });
    await expect(code).toHaveValue('#00ff00');
    // 編集エリアのポップオーバーには、編集・新しいパレットを表示しない
    await expect(inner.getByRole('button', { name: '編集' })).toBeHidden();
    await expect(inner.getByRole('button', { name: '新しいパレット' })).toBeHidden();
    await code.fill('#123456');
    await code.press('Enter');
    expect(await getColor(page)).toBe('#00ff00');
  });

  test('保存すると librarychange が発生し、受け取ったライブラリを新しいエディタに渡すと、同じパレットが復元される', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.setColor('#00ff00'));
    const dialog = await openEdit(page, '赤青');
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.palettes.map((p) => p.name ?? null)).toEqual([null, '赤青']);
    const image = set!.palettes[1]!.image as string;
    expect(image.startsWith('data:image/png;base64,')).toBe(true);
    expect(await dataUrlPixel(page, image, 10, 5)).toEqual([0, 255, 0, 255]);
    expect(await dataUrlPixel(page, image, 2, 0)).toEqual([255, 0, 0, 255]);
    // 保存したパレットを選び、その画像から色を取れる
    const popover = await openPalette(page);
    await clickImage(page, popover.getByRole('img', { name: '赤青' }), 10, 5);
    expect(await getColor(page)).toBe('#00ff00');
    // 受け取ったライブラリを、新しいエディタに渡す
    await page.evaluate(async () => {
      const blob = window.__libraryEvents[0]!.library;
      window.editor.destroy();
      window.editor = new window.Paint79Editor(document.getElementById('editor-area')!, {
        pixelRatio: 1,
        locale: 'ja',
      });
      window.paint79 = window.editor.getPaint79();
      await window.editor.setLibrary(blob);
    });
    const restored = await openPalette(page);
    await restored.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '赤青' });
    await clickImage(page, restored.getByRole('img', { name: '赤青' }), 10, 5);
    expect(await getColor(page)).toBe('#00ff00');
    await clickImage(page, (await openPalette(page)).getByRole('img', { name: '赤青' }), 2, 0);
    expect(await getColor(page)).toBe('#ff0000');
  });

  test('乾く前の水彩のストロークも、変更として保存する', async ({ page }) => {
    await page.evaluate(() => window.paint79.setColor('#00ff00'));
    const dialog = await openEdit(page, '赤青');
    await useWatercolor(dialog);
    await drawAcross(page, dialog);
    // 乾く(既定で 900 ミリ秒)のを待たずに保存する
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    const image = set!.palettes[1]!.image as string;
    expect(await dataUrlPixel(page, image, 5, 5)).not.toEqual([255, 0, 0, 255]);
  });

  test('変更がないまま保存した場合は、librarychange を発生させずに閉じる', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('librarychange のリスナーが例外を投げても、その後の librarychange を発生させる', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.evaluate(() => {
      window.__throwing = () => {
        throw new Error('listener failed');
      };
      window.editor.on('librarychange', window.__throwing);
    });
    let dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('一回目');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    // リスナーの例外は、握りつぶさずにページのエラーとして報告する
    await expect.poll(() => errors).toContain('listener failed');
    await page.evaluate(() => window.editor.off('librarychange', window.__throwing));
    dialog = await openEdit(page, '一回目');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('二回目');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(2);
  });

  test('名前を変えて保存する。画像は元のデータのまま。空の名前は元の名前にする', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('  原色  ');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const first = (await libraryEvents(page))[0]!.palettes[1]!;
    expect(first.name).toBe('原色');
    const popover = await openPalette(page);
    await expect(
      popover.getByRole('combobox', { name: 'パレット' }).getByRole('option'),
    ).toHaveText(['標準', '原色']);
    await page.keyboard.press('Escape');
    const again = await openEdit(page, '原色');
    await again.getByRole('textbox', { name: 'パレット名' }).fill('  ');
    await again.getByRole('button', { name: '保存' }).click();
    await expect(again).toBeHidden();
    // 名前は変わらないため、ライブラリも変わらない
    expect(await libraryEvents(page)).toHaveLength(1);
  });

  test('「新しいパレット」は、表示中のパレットを複製し「{name} のコピー」として、保存すると末尾に追加して選ぶ', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青', '新しいパレット');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toHaveValue('赤青 のコピー');
    await expect(dialog.getByRole('button', { name: '削除', exact: true })).toBeHidden();
    // 変更していなくても追加する
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.palettes.map((p) => p.name ?? null)).toEqual([null, '赤青', '赤青 のコピー']);
    expect(set!.palettes[2]!.id).toMatch(/^[0-9a-f]{16}$/);
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '赤青 のコピー' });
    await expect(image).toBeVisible();
    await clickImage(page, image, 15, 5);
    expect(await getColor(page)).toBe('#0000ff');
  });

  test('編集エリアは背景色を透明で開き、保存してもパレット画像の透明な部分を保つ', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '標準', '新しいパレット');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const url = (await libraryEvents(page))[0]!.palettes[2]!.image as string;
    // (0, 0) はチップの外(透明)、(12, 12) は先頭のチップの内部
    expect((await dataUrlPixel(page, url, 0, 0))[3]).toBe(0);
    expect((await dataUrlPixel(page, url, 12, 12))[3]).toBe(255);
  });

  test('「標準に戻す」は、背景色も透明にする', async ({ page }) => {
    // 背景色が白の Paint79 PNG のパレット
    await page.evaluate(async () => {
      const div = document.createElement('div');
      document.body.append(div);
      const p = new window.Paint79(div, { width: 20, height: 10 });
      const image = await p.exportPNG();
      p.destroy();
      div.remove();
      await window.editor.setLibrary({ palettes: [{ name: '白', image }] });
    });
    const dialog = await openEdit(page, '白');
    await dialog.getByRole('button', { name: '標準に戻す' }).click();
    await dialog.getByRole('alertdialog').getByRole('button', { name: '標準に戻す' }).click();
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const url = (await libraryEvents(page))[0]!.palettes[1]!.image as string;
    expect((await dataUrlPixel(page, url, 0, 0))[3]).toBe(0);
    expect((await dataUrlPixel(page, url, 12, 12))[3]).toBe(255);
  });

  test('標準パレットの複製の名前は「標準 のコピー」。キャンセルした場合は何も追加しない', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '標準', '新しいパレット');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toHaveValue('標準 のコピー');
    await expect(dialog.getByRole('textbox', { name: 'パレット名' })).toBeEnabled();
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
    const popover = await openPalette(page);
    await expect(
      popover.getByRole('combobox', { name: 'パレット' }).getByRole('option'),
    ).toHaveCount(2);
  });

  test('「削除」は確認の後、パレットを取り除いて librarychange を発生させ、先頭を選ぶ', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('button', { name: '削除', exact: true }).click();
    await expect(dialog.getByText('「赤青」を削除しますか？')).toBeVisible();
    await dialog.getByRole('button', { name: 'キャンセル' }).first().click();
    await expect(dialog.getByText('「赤青」を削除しますか？')).toBeHidden();
    await dialog.getByRole('button', { name: '削除', exact: true }).click();
    await dialog
      .getByRole('alertdialog')
      .getByRole('button', { name: '削除', exact: true })
      .click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    expect((await libraryEvents(page))[0]!.palettes).toEqual([
      { id: 'standard', standard: true, image: null },
    ]);
    const popover = await openPalette(page);
    await expect(popover.getByRole('img', { name: '標準' })).toBeVisible();
    await expect(popover.getByRole('combobox', { name: 'パレット' })).toHaveCount(0);
  });

  test('標準パレットを編集して保存すると画像を持ち、「標準に戻す」で保存すると未編集(image: null)に戻る', async ({
    page,
  }) => {
    let dialog = await openEdit(page, '標準');
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    expect(typeof (await libraryEvents(page))[0]!.palettes[0]!.image).toBe('string');

    dialog = await openEdit(page, '標準');
    await dialog.getByRole('button', { name: '標準に戻す' }).click();
    await expect(
      dialog.getByText('標準パレットに戻しますか？ 元に戻す履歴も消えます。'),
    ).toBeVisible();
    await dialog.getByRole('alertdialog').getByRole('button', { name: '標準に戻す' }).click();
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(2);
    expect((await libraryEvents(page))[1]!.palettes[0]).toEqual({
      id: 'standard',
      standard: true,
      image: null,
    });
  });

  test('「標準に戻す」の後に描いて保存すると、画像を持つ', async ({ page }) => {
    const dialog = await openEdit(page, '標準');
    await dialog.getByRole('button', { name: '標準に戻す' }).click();
    await dialog.getByRole('alertdialog').getByRole('button', { name: '標準に戻す' }).click();
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    expect(typeof (await libraryEvents(page))[0]!.palettes[0]!.image).toBe('string');
  });

  test('変更がある場合のキャンセルと Esc は、破棄の確認を表示する', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('変更');
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog.getByText('変更を破棄しますか？')).toBeVisible();
    await dialog.getByRole('button', { name: '編集を続ける' }).click();
    await expect(dialog.getByText('変更を破棄しますか？')).toBeHidden();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog.getByText('変更を破棄しますか？')).toBeVisible();
    // 確認の表示中の Esc は、確認を閉じる
    await page.keyboard.press('Escape');
    await expect(dialog.getByText('変更を破棄しますか？')).toBeHidden();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await dialog.getByRole('button', { name: '破棄' }).click();
    await expect(dialog).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('描いた後のキャンセルも、破棄の確認を表示する', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog.getByText('変更を破棄しますか？')).toBeVisible();
  });

  test('乾く前の水彩のストロークの後のキャンセルも、破棄の確認を表示する', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await useWatercolor(dialog);
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog.getByText('変更を破棄しますか？')).toBeVisible();
  });

  test('変更がない場合の Esc は、そのまま閉じる。編集エリアのポップオーバーを開いている場合は、それだけを閉じる', async ({
    page,
  }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('button', { name: '線の太さ' }).click();
    const width = dialog.getByRole('dialog', { name: '線の太さ' });
    await expect(width).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(width).toBeHidden();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('開いている間は、外側のエディタのショートカットを受け付けない', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('group', { name: '描画エリア' }).focus();
    await page.keyboard.press('e');
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('pen');
    // 編集エリアのショートカットは使える
    await expect(dialog.getByRole('button', { name: '消しゴム' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('開いている間は、外側のエディタの UI を操作できない', async ({ page }) => {
    await openEdit(page, '赤青');
    const outerPen = page.getByRole('toolbar').first().getByRole('button', { name: '消しゴム' });
    await outerPen.click({ force: true, timeout: 1000 }).catch(() => {});
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('pen');
  });

  test('読み取り専用モードでも、パレットを編集できる', async ({ page }) => {
    await page.evaluate(() => {
      window.paint79.setReadOnly(true);
      window.paint79.setColor('#00ff00');
    });
    const dialog = await openEdit(page, '赤青');
    await expect(dialog.getByRole('button', { name: '元に戻す' })).toBeDisabled();
    await drawAcross(page, dialog);
    await expect(dialog.getByRole('button', { name: '元に戻す' })).toBeEnabled();
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
  });

  test('標準パレットの編集中に言語を変えても、変更があるものとしない', async ({ page }) => {
    const en = page.getByRole('dialog', { name: 'Edit palette' });
    // キャンセルは、破棄の確認を表示せずに閉じる
    await openEdit(page, '標準');
    await page.evaluate(() => window.editor.setLocale('en'));
    await expect(en.getByRole('textbox', { name: 'Palette name' })).toHaveValue('Standard');
    await en.getByRole('button', { name: 'Cancel' }).click();
    await expect(en).toBeHidden();
    // 保存は、librarychange を発生させずに閉じる
    await page.evaluate(() => window.editor.setLocale('ja'));
    await openEdit(page, '標準');
    await page.evaluate(() => window.editor.setLocale('en'));
    await en.getByRole('button', { name: 'Save' }).click();
    await expect(en).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('確認を表示している間に言語を変えると、確認の文言も切り替える', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('変更');
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog.getByText('変更を破棄しますか？')).toBeVisible();
    await page.evaluate(() => window.editor.setLocale('en'));
    const en = page.getByRole('dialog', { name: 'Edit palette' });
    const confirm = en.getByRole('alertdialog');
    await expect(confirm.getByText('Discard your changes?')).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Discard' })).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Keep editing' })).toBeVisible();
    // 名前を含む確認(削除)も切り替える
    await confirm.getByRole('button', { name: 'Keep editing' }).click();
    await page.evaluate(() => window.editor.setLocale('ja'));
    await dialog.getByRole('button', { name: '削除', exact: true }).click();
    await expect(dialog.getByText('「赤青」を削除しますか？')).toBeVisible();
    await page.evaluate(() => window.editor.setLocale('en'));
    await expect(confirm.getByText('Delete "赤青"?')).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Delete' })).toBeVisible();
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeVisible();
  });

  test('言語を変えると、編集画面と編集エリアの文言も切り替える', async ({ page }) => {
    const dialog = await openEdit(page, '赤青');
    await page.evaluate(() => window.editor.setLocale('en'));
    const en = page.getByRole('dialog', { name: 'Edit palette' });
    await expect(en.getByRole('button', { name: 'Save' })).toBeVisible();
    await expect(en.getByRole('button', { name: 'Pen', exact: true })).toBeVisible();
    await expect(dialog).toBeHidden();
  });
});

test.describe('編集エリアに読み込めない画像', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
    // 完成イメージは 2048 × 2048 で表示できるが、レイヤーが 65 枚あり、編集エリアの open() が
    // ピクセル数の合計の上限(16384 × 16384)を超えて失敗する Paint79 PNG のパレット
    await page.evaluate(async () => {
      const chunk: typeof Paint79Chunk = await import('/src/format/paint79-chunk.ts' as string);
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 2048;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, 20, 20);
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
      const png = new Uint8Array(await blob.arrayBuffer());
      const layers = Array.from({ length: 65 }, (_, i) => ({
        id: `l${i}`,
        name: `L${i}`,
        visible: true,
        opacity: 1,
        locked: false,
        blendMode: 'normal' as const,
        image: png,
      }));
      const bytes = chunk.embedPaint79Data(png, {
        width: 2048,
        height: 2048,
        pixelRatio: 1,
        background: null,
        activeLayerId: 'l0',
        layers,
      });
      await window.editor.setLibrary({
        palettes: [{ name: '多層', image: new Blob([bytes], { type: 'image/png' }) }],
      });
    });
  });

  /** 編集画面を開き、画像の読み込みが終わるまで待つ */
  async function openFailing(page: Page, button: string): Promise<Locator> {
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '多層' });
    await popover.getByRole('button', { name: button, exact: true }).click();
    const dialog = editDialog(page);
    await expect(dialog).toBeVisible();
    return dialog;
  }

  test('「このパレットの画像を編集できません」と表示し、保存を無効にする', async ({ page }) => {
    const dialog = await openFailing(page, '編集');
    await expect(dialog.getByText('このパレットの画像を編集できません')).toBeVisible();
    await expect(dialog.getByRole('button', { name: '保存' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    // 複製しても同じ
    const copy = await openFailing(page, '新しいパレット');
    await expect(copy.getByText('このパレットの画像を編集できません')).toBeVisible();
    await expect(copy.getByRole('button', { name: '保存' })).toBeDisabled();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('「標準に戻す」の後は、表示を消して保存できる', async ({ page }) => {
    const dialog = await openFailing(page, '編集');
    await expect(dialog.getByText('このパレットの画像を編集できません')).toBeVisible();
    await dialog.getByRole('button', { name: '標準に戻す' }).click();
    await dialog.getByRole('alertdialog').getByRole('button', { name: '標準に戻す' }).click();
    await expect(dialog.getByText('このパレットの画像を編集できません')).toBeHidden();
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const url = (await libraryEvents(page))[0]!.palettes[1]!.image as string;
    // 標準パレットの画像(288 × 144)に置き換わる
    expect(await dataUrlSize(page, url)).toEqual([288, 144]);
  });
});

test.describe('編集エリアへの画像の読み込み中', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
    await setRedBlue(page);
    // 画像のデコード(createImageBitmap)を、テストが進めるまで止める
    await page.evaluate(() => {
      const original = window.createImageBitmap.bind(window) as (
        ...args: unknown[]
      ) => Promise<ImageBitmap>;
      window.__heldDecodes = [];
      window.createImageBitmap = ((...args: unknown[]) =>
        new Promise<ImageBitmap>((resolve, reject) => {
          window.__heldDecodes.push(() => original(...args).then(resolve, reject));
        })) as typeof window.createImageBitmap;
    });
  });

  /** 止めているデコードを、古い順に 1 つ進める */
  async function releaseDecode(page: Page) {
    await expect.poll(() => page.evaluate(() => window.__heldDecodes.length)).toBeGreaterThan(0);
    await page.evaluate(() => window.__heldDecodes.shift()!());
  }

  async function startEdit(page: Page): Promise<Locator> {
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '赤青' });
    await popover.getByRole('button', { name: '編集', exact: true }).click();
    const dialog = editDialog(page);
    await expect(dialog).toBeVisible();
    return dialog;
  }

  test('読み込みの間は、編集エリアを操作できない', async ({ page }) => {
    const dialog = await startEdit(page);
    const pen = dialog.getByRole('button', { name: 'ペン', exact: true });
    await expect(pen.click({ trial: true, timeout: 500 })).rejects.toThrow();
    await releaseDecode(page);
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await pen.click({ trial: true });
  });

  test('「標準に戻す」の読み込み中に閉じても、ページのエラーにならない', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const dialog = await startEdit(page);
    await releaseDecode(page);
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await dialog.getByRole('button', { name: '標準に戻す' }).click();
    await dialog.getByRole('alertdialog').getByRole('button', { name: '標準に戻す' }).click();
    await expect.poll(() => page.evaluate(() => window.__heldDecodes.length)).toBe(1);
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    await releaseDecode(page);
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test('読み込み中に閉じて開き直しても、変更がないパレットは変更があるものとしない', async ({
    page,
  }) => {
    let dialog = await startEdit(page);
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    dialog = await startEdit(page);
    // 1 回目の読み込みを終わらせてから、2 回目の読み込みを終わらせる
    await releaseDecode(page);
    await releaseDecode(page);
    await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    // 変更がないため、破棄の確認を表示せずに閉じる
    await expect(dialog).toBeHidden();
  });
});

test.describe('ライブラリの差し替えと編集画面', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page);
  });

  test('編集中のパレットが残っていれば編集を続け、保存すると新しいライブラリのそのパレットを置き換える', async ({
    page,
  }) => {
    const rects: [number, number, number, number, string][] = [[0, 0, 4, 4, '#ff0000']];
    await page.evaluate(async (rects) => {
      await window.editor.setLibrary(
        await window.__library([{ id: 'a', name: 'A', image: { width: 4, height: 4, rects } }]),
      );
    }, rects);
    const dialog = await openEdit(page, 'A');
    await page.evaluate(async (rects) => {
      await window.editor.setLibrary(
        await window.__library([
          { id: 'b', name: 'B', image: { width: 4, height: 4, rects } },
          { id: 'a', name: 'A2', image: { width: 4, height: 4, rects } },
        ]),
      );
    }, rects);
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('A3');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.palettes.map((p) => [p.id, p.name ?? null])).toEqual([
      ['standard', null],
      ['b', 'B'],
      ['a', 'A3'],
    ]);
  });

  test('編集中のパレットが新しいライブラリにない場合は、確認なしで閉じる', async ({ page }) => {
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('変更');
    await setRedBlue(page);
    await expect(dialog).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('id が同じでも、標準パレットかどうかが変わった場合は、確認なしで閉じる', async ({
    page,
  }) => {
    const rects: [number, number, number, number, string][] = [[0, 0, 4, 4, '#ff0000']];
    await page.evaluate(async () => {
      await window.editor.setLibrary(
        await window.__library([{ id: 's', standard: true, image: null }]),
      );
    });
    const dialog = await openEdit(page, '標準');
    await drawAcross(page, dialog);
    await page.evaluate(async (rects) => {
      await window.editor.setLibrary(
        await window.__library([
          { id: 'x', standard: true, image: null },
          { id: 's', name: 'S', image: { width: 4, height: 4, rects } },
        ]),
      );
    }, rects);
    await expect(dialog).toBeHidden();
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('読めないライブラリを渡された場合は、確認なしで閉じる', async ({ page }) => {
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青');
    await page.evaluate(() => window.editor.setLibrary(new Blob(['{'])).catch(() => {}));
    await expect(dialog).toBeHidden();
  });

  test('保存の処理中に setLibrary() が始まった場合は、読み込み前のライブラリで librarychange を発生させず、読み込み後のライブラリに保存する', async ({
    page,
  }) => {
    let release: () => void = () => {};
    const released = new Promise<void>((r) => (release = r));
    await page.route('**/slow.png', async (route) => {
      await released;
      const body = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
      );
      await route.fulfill({ status: 200, contentType: 'image/png', body });
    });
    const dialog = await openEdit(page, '標準');
    await drawAcross(page, dialog);
    // 保存を押した直後(書き出しの処理中)に、ライブラリの読み込みを始める
    await page.evaluate(() => {
      const outer = document.querySelector('paint79-editor')!.shadowRoot!;
      outer.querySelector<HTMLButtonElement>('.palette-dialog-buttons .primary')!.click();
      window.__pending = window.editor.setLibrary({
        palettes: [{ name: '遅い', image: '/slow.png' }],
      });
    });
    // 読み込みの間は、librarychange を発生させない
    await page.waitForTimeout(500);
    expect(await libraryEvents(page)).toEqual([]);
    release();
    await page.evaluate(() => window.__pending);
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.palettes.map((p) => p.name ?? null)).toEqual([null, '遅い']);
    expect(set!.palettes[0]!.image).not.toBeNull();
    await expect(dialog).toBeHidden();
  });

  test('削除の直後に setLibrary() が始まった場合は、削除前の操作による librarychange を発生させない', async ({
    page,
  }) => {
    await setRedBlue(page);
    await openEdit(page, '赤青');
    // 削除を確定し、librarychange を発生させる前に、ライブラリの読み込みを始める
    await page.evaluate(async () => {
      const image = await window.__palettePng(4, 4, [[0, 0, 4, 4, '#00ff00']]);
      const outer = document.querySelector('paint79-editor')!.shadowRoot!;
      outer.querySelector<HTMLButtonElement>('.palette-dialog-buttons .danger')!.click();
      outer.querySelector<HTMLButtonElement>('.palette-confirm .primary')!.click();
      await window.editor.setLibrary({ palettes: [{ name: '新しい', image }] });
    });
    await page.waitForTimeout(300);
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('保存の処理中は、名前の欄と編集エリアを操作できない', async ({ page }) => {
    let release: () => void = () => {};
    const released = new Promise<void>((r) => (release = r));
    await page.route('**/slow.png', async (route) => {
      await released;
      await route.fulfill({ status: 404 });
    });
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青');
    const name = dialog.getByRole('textbox', { name: 'パレット名' });
    await name.fill('変更');
    // 保存を押した直後にライブラリの読み込みを始め、保存が読み込みの終わりを待つようにする
    await page.evaluate(() => {
      const outer = document.querySelector('paint79-editor')!.shadowRoot!;
      outer.querySelector<HTMLButtonElement>('.palette-dialog-buttons .primary')!.click();
      window.__pending = window.editor.setLibrary({
        palettes: [{ name: '遅い', image: '/slow.png' }],
      });
    });
    await expect(name).toBeDisabled();
    const pen = dialog.getByRole('button', { name: 'ペン', exact: true });
    await expect(pen.click({ trial: true, timeout: 500 })).rejects.toThrow();
    release();
    await page.evaluate(() => window.__pending);
    // 編集中のパレットは新しいライブラリにないため、閉じる
    await expect(dialog).toBeHidden();
  });

  test('保存が読み込みの終わりを待っている間にキャンセルした場合は、保存しない', async ({
    page,
  }) => {
    let release: () => void = () => {};
    const released = new Promise<void>((r) => (release = r));
    await page.route('**/slow.png', async (route) => {
      await released;
      const body = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
      );
      await route.fulfill({ status: 200, contentType: 'image/png', body });
    });
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青', '新しいパレット');
    await page.evaluate(() => {
      const outer = document.querySelector('paint79-editor')!.shadowRoot!;
      outer.querySelector<HTMLButtonElement>('.palette-dialog-buttons .primary')!.click();
      window.__pending = window.editor.setLibrary({
        palettes: [{ name: '遅い', image: '/slow.png' }],
      });
    });
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toBeHidden();
    release();
    await page.evaluate(() => window.__pending);
    // 保存の処理が続いていれば、読み込みの後に librarychange が発生する
    await page.waitForTimeout(500);
    expect(await libraryEvents(page)).toEqual([]);
    const popover = await openPalette(page);
    await expect(
      popover.getByRole('combobox', { name: 'パレット' }).getByRole('option'),
    ).toHaveText(['標準', '遅い']);
  });

  test('新しいパレットの編集中に差し替えられた場合は、編集を続け、保存すると新しいライブラリの末尾に追加する', async ({
    page,
  }) => {
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青', '新しいパレット');
    await setRedBlue(page);
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.palettes.map((p) => p.name ?? null)).toEqual([null, '赤青', '赤青 のコピー']);
  });
});

test.describe('レイアウト', () => {
  test('コンパクトレイアウトでも編集でき、レイアウトが切り替わっても編集画面を閉じない', async ({
    page,
  }) => {
    await setup(page, COMPACT);
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青');
    const box = (await dialog.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(COMPACT.width);
    await resizeContainer(page, STANDARD);
    await page.waitForTimeout(100);
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('コンパクト');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
  });
});

test('destroy() は、開いている編集画面ごと破棄する', async ({ page }) => {
  await setup(page);
  await openEdit(page, '標準');
  await page.evaluate(() => window.editor.destroy());
  expect(await page.locator('paint79-editor').count()).toBe(0);
});

// docs/specs/library-format.md の「未知のプロパティ」
test.describe('ライブラリのトップレベルの未知のプロパティ', () => {
  test.beforeEach(async ({ page }) => setup(page));

  const extras = {
    presets: [{ tool: 'pencil', color: '#ff0000', lineWidth: 3, settings: { grain: 0.5 } }],
    future: { nested: [1, 'two', null, true] },
  };

  /** 未知のプロパティを含むライブラリ(パレット「A」を持つ)を渡す */
  async function setWithExtras(page: Page) {
    await page.evaluate(async (extras) => {
      const rects: [number, number, number, number, string][] = [[0, 0, 4, 4, '#00ff00']];
      await window.editor.setLibrary(
        await window.__library(
          [{ id: 'a', name: 'A', image: { width: 4, height: 4, rects } }],
          1,
          extras,
        ),
      );
    }, extras);
  }

  test('パレットを編集して保存すると、librarychange のライブラリに、値のまま含める', async ({
    page,
  }) => {
    await setWithExtras(page);
    const dialog = await openEdit(page, 'A');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('B');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [library] = await libraryEvents(page);
    expect(library!.palettes.map((p) => p.name ?? null)).toEqual([null, 'B']);
    expect(library).toMatchObject(extras);
  });

  test('新しいパレットを追加した場合も、値のまま含める', async ({ page }) => {
    await setWithExtras(page);
    const dialog = await openEdit(page, 'A', '新しいパレット');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [library] = await libraryEvents(page);
    expect(library!.palettes).toHaveLength(3);
    expect(library).toMatchObject(extras);
  });

  test('LibraryInput で差し替えた後は、含めない', async ({ page }) => {
    await setWithExtras(page);
    await setRedBlue(page);
    const dialog = await openEdit(page, '赤青');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('C');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [library] = await libraryEvents(page);
    expect(Object.keys(library!)).toEqual(['format', 'version', 'palettes']);
  });

  test('未知のプロパティを含まないライブラリで差し替えた後は、前のものを含めない', async ({
    page,
  }) => {
    await setWithExtras(page);
    await page.evaluate(async () => {
      const rects: [number, number, number, number, string][] = [[0, 0, 4, 4, '#0000ff']];
      await window.editor.setLibrary(
        await window.__library([{ id: 'd', name: 'D', image: { width: 4, height: 4, rects } }]),
      );
    });
    const dialog = await openEdit(page, 'D');
    await dialog.getByRole('textbox', { name: 'パレット名' }).fill('E');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [library] = await libraryEvents(page);
    expect(Object.keys(library!)).toEqual(['format', 'version', 'palettes']);
  });
});
