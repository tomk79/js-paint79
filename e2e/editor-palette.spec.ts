// Paint79Editor のパレット: 色の選択とライブラリの受け渡し(docs/specs/editor.md の「パレット」)
import { expect, test, type Page } from '@playwright/test';
import type * as PngModule from '../src/format/png';
import { COMPACT, setupEditor } from './helpers/editor';
import {
  chip,
  clickImage,
  colorButton,
  dispatchImagePointer,
  getColor,
  imagePoint,
  installPaletteHelpers,
  openPalette,
  libraryEvents,
  recordLibraryEvents,
} from './helpers/palette';

async function setup(page: Page, size = { width: 800, height: 600 }) {
  await setupEditor(page, {}, size);
  await installPaletteHelpers(page);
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

test.describe('ポップオーバー', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('描画色のボタンを押すとパレットのポップオーバーを開き、カラーコードの欄にフォーカスを移す', async ({
    page,
  }) => {
    await expect(colorButton(page)).toHaveAttribute('aria-expanded', 'false');
    const popover = await openPalette(page);
    await expect(colorButton(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(popover.getByRole('textbox', { name: 'カラーコード' })).toBeFocused();
    await expect(popover.getByRole('img', { name: '標準' })).toBeVisible();
    // パレットが 1 つの場合は、切り替えを表示しない
    await expect(popover.getByRole('combobox', { name: 'パレット' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(colorButton(page)).toBeFocused();
  });

  test('OS 標準の色選択(input type="color")は使わない', async ({ page }) => {
    await openPalette(page);
    const count = await page.evaluate(
      () =>
        document
          .querySelector('paint79-editor')!
          .shadowRoot!.querySelectorAll('input[type="color"]').length,
    );
    expect(count).toBe(0);
  });

  test('標準パレットのチップを押すと、その色を描画色にし、ポップオーバーを閉じる', async ({
    page,
  }) => {
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    await clickImage(page, image, ...chip(0, 2));
    expect(await getColor(page)).toBe('#ff0000');
    await expect(popover).toBeHidden();
    await openPalette(page);
    await clickImage(page, image, ...chip(8, 3));
    expect(await getColor(page)).toBe('#0000b3');
    await openPalette(page);
    await clickImage(page, image, ...chip(1, 5));
    expect(await getColor(page)).toBe('#e8e8e8');
  });

  test('押したまま動かすと、移動した位置の色を続けて描画色にし、離すと閉じる', async ({ page }) => {
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    const a = await imagePoint(image, ...chip(0, 2));
    const b = await imagePoint(image, ...chip(4, 2));
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    expect(await getColor(page)).toBe('#ff0000');
    await page.mouse.move(b.x, b.y, { steps: 4 });
    expect(await getColor(page)).toBe('#00ff00');
    await expect(popover).toBeVisible();
    await page.mouse.up();
    await expect(popover).toBeHidden();
    expect(await getColor(page)).toBe('#00ff00');
  });

  test('透明なピクセル(チップの間)では描画色を変えない', async ({ page }) => {
    await page.evaluate(() => window.paint79.setColor('#123456'));
    const popover = await openPalette(page);
    await clickImage(page, popover.getByRole('img', { name: '標準' }), 1, 1);
    expect(await getColor(page)).toBe('#123456');
  });

  test('pointercancel を受けたら、押す前の描画色に戻し、ポップオーバーは閉じない', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.setColor('#123456'));
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    await dispatchImagePointer(image, 'pointerdown', ...chip(0, 2), { pointerType: 'touch' });
    expect(await getColor(page)).toBe('#ff0000');
    await dispatchImagePointer(image, 'pointercancel', ...chip(0, 2), { pointerType: 'touch' });
    expect(await getColor(page)).toBe('#123456');
    await expect(popover).toBeVisible();
  });

  test('マウスの主ボタン以外では色を取らない', async ({ page }) => {
    await page.evaluate(() => window.paint79.setColor('#123456'));
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    await dispatchImagePointer(image, 'pointerdown', ...chip(0, 2), { button: 2, buttons: 2 });
    expect(await getColor(page)).toBe('#123456');
  });

  test('操作中に押された別のポインターは無視する', async ({ page }) => {
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    await dispatchImagePointer(image, 'pointerdown', ...chip(0, 2), {
      pointerId: 1,
      pointerType: 'touch',
    });
    await dispatchImagePointer(image, 'pointerdown', ...chip(4, 2), {
      pointerId: 2,
      pointerType: 'touch',
    });
    expect(await getColor(page)).toBe('#ff0000');
    await dispatchImagePointer(image, 'pointerup', ...chip(4, 2), {
      pointerId: 2,
      pointerType: 'touch',
    });
    await expect(popover).toBeVisible();
    await dispatchImagePointer(image, 'pointerup', ...chip(0, 2), {
      pointerId: 1,
      pointerType: 'touch',
    });
    await expect(popover).toBeHidden();
  });

  test('ボタンがすべて離されているマウスの移動は、離したものとして扱う', async ({ page }) => {
    const popover = await openPalette(page);
    const image = popover.getByRole('img', { name: '標準' });
    await dispatchImagePointer(image, 'pointerdown', ...chip(0, 2));
    await dispatchImagePointer(image, 'pointermove', ...chip(4, 2), { buttons: 0 });
    await expect(popover).toBeHidden();
    expect(await getColor(page)).toBe('#ff0000');
  });

  test('読み取り専用モードでも、パレットから色を取れる', async ({ page }) => {
    await page.evaluate(() => window.paint79.setReadOnly(true));
    const popover = await openPalette(page);
    await clickImage(page, popover.getByRole('img', { name: '標準' }), ...chip(0, 2));
    expect(await getColor(page)).toBe('#ff0000');
  });
});

test.describe('カラーコード', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('Enter で確定すると、#rrggbb で setColor() し、ポップオーバーを閉じる', async ({ page }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('F80');
    await input.press('Enter');
    expect(await getColor(page)).toBe('#ff8800');
    await expect(popover).toBeHidden();
  });

  test('フォーカスを外したときにも確定する', async ({ page }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('#00FF80');
    await input.blur();
    expect(await getColor(page)).toBe('#00ff80');
  });

  test('確定していない入力のままパレットの色を取った場合は、取った色を描画色にする', async ({
    page,
  }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('#00ff80');
    await clickImage(page, popover.getByRole('img', { name: '標準' }), ...chip(0, 2));
    await expect(popover).toBeHidden();
    expect(await getColor(page)).toBe('#ff0000');
  });

  test('正しくない値は反映せず、エラーを表示し、Enter でも閉じない。入力を変えるとエラーを消す', async ({
    page,
  }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('#ff88');
    await input.press('Enter');
    expect(await getColor(page)).toBe('#000000');
    await expect(popover).toBeVisible();
    await expect(popover.getByText('#rrggbb の形式で入力してください')).toBeVisible();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.press('0');
    await expect(popover.getByText('#rrggbb の形式で入力してください')).toBeHidden();
  });

  test('正しくない値でフォーカスを外した場合も、値とエラーを残し、入力を変えるとエラーを消す', async ({
    page,
  }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('#ff88');
    await input.blur();
    expect(await getColor(page)).toBe('#000000');
    await expect(popover.getByText('#rrggbb の形式で入力してください')).toBeVisible();
    await expect(input).toHaveValue('#ff88');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await input.focus();
    await input.press('0');
    await expect(popover.getByText('#rrggbb の形式で入力してください')).toBeHidden();
  });

  test('欄には現在の描画色を表示し、描画色の変化に追従する。#rrggbb で表せない色は近似色にする', async ({
    page,
  }) => {
    await page.evaluate(() => window.paint79.setColor('rgba(255, 0, 0, 0.5)'));
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await expect(input).toHaveValue('#ff0000');
    // 欄からフォーカスを外すと、描画色の変化に追従する
    await popover.getByRole('button', { name: '編集' }).focus();
    await page.evaluate(() => window.paint79.setColor('#336699'));
    await expect(input).toHaveValue('#336699');
    expect(await getColor(page)).toBe('#336699');
  });

  test('欄にフォーカスがある間は、描画色が変わっても入力中の値を書き換えない', async ({ page }) => {
    const popover = await openPalette(page);
    const input = popover.getByRole('textbox', { name: 'カラーコード' });
    await input.fill('#12');
    await page.evaluate(() => window.paint79.setColor('#abcdef'));
    await expect(input).toHaveValue('#12');
  });
});

test.describe('ライブラリ', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('LibraryInput で渡したパレットを、標準パレットの後に並べ、切り替えて色を取れる', async ({
    page,
  }) => {
    await setRedBlue(page);
    const popover = await openPalette(page);
    const select = popover.getByRole('combobox', { name: 'パレット' });
    await expect(select.getByRole('option')).toHaveText(['標準', '赤青']);
    await expect(select).toHaveValue(/.+/);
    await select.selectOption({ label: '赤青' });
    const image = popover.getByRole('img', { name: '赤青' });
    await expect(image).toBeVisible();
    await clickImage(page, image, 15, 5);
    expect(await getColor(page)).toBe('#0000ff');
    // ポップオーバーを閉じても、選択は保つ
    await openPalette(page);
    await expect(popover.getByRole('img', { name: '赤青' })).toBeVisible();
  });

  test('画像に埋め込まれた色空間の情報(gAMA 等)は、ブラウザの既定の方法で解釈する(編集エリアの open() と同じ)', async ({
    page,
  }) => {
    const expected = await page.evaluate(async () => {
      const png: typeof PngModule = await import('/src/format/png.ts' as string);
      const base = new Uint8Array(
        await (await window.__palettePng(20, 10, [[0, 0, 20, 10, '#808080']])).arrayBuffer(),
      );
      // ガンマ 1.0 の gAMA チャンクを、IHDR の直後(シグネチャ 8 + IHDR 25 バイト)に入れる
      const gama = png.buildChunk('gAMA', new Uint8Array([0, 1, 0x86, 0xa0]));
      const bytes = new Uint8Array(base.length + gama.length);
      bytes.set(base.subarray(0, 33), 0);
      bytes.set(gama, 33);
      bytes.set(base.subarray(33), 33 + gama.length);
      const image = new Blob([bytes], { type: 'image/png' });
      // ブラウザの既定の方法でデコードした色
      const bitmap = await createImageBitmap(image);
      const c = document.createElement('canvas');
      c.width = bitmap.width;
      c.height = bitmap.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const [r, g, b] = ctx.getImageData(5, 5, 1, 1).data;
      await window.editor.setLibrary({ palettes: [{ name: 'ガンマ', image }] });
      return '#' + [r, g, b].map((v) => v!.toString(16).padStart(2, '0')).join('');
    });
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: 'ガンマ' });
    await clickImage(page, popover.getByRole('img', { name: 'ガンマ' }), 5, 5);
    expect(await getColor(page)).toBe(expected);
  });

  test('library オプションに LibraryInput で渡したパレットを表示する', async ({ page }) => {
    await page.evaluate(async () => {
      const image = await window.__palettePng(4, 4, [[0, 0, 4, 4, '#00ff00']]);
      window.editor.destroy();
      window.editor = new window.Paint79Editor(document.getElementById('editor-area')!, {
        pixelRatio: 1,
        locale: 'ja',
        library: { palettes: [{ name: ' 緑 ', image }] },
      });
      window.paint79 = window.editor.getPaint79();
    });
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '緑' });
    await clickImage(page, popover.getByRole('img', { name: '緑' }), 2, 2);
    expect(await getColor(page)).toBe('#00ff00');
  });

  test('URL 文字列(data URL を含む)の画像を受け付ける', async ({ page }) => {
    await page.evaluate(async () => {
      const url = await window.__dataUrl(
        await window.__palettePng(4, 4, [[0, 0, 4, 4, '#336699']]),
      );
      await window.editor.setLibrary({ palettes: [{ name: 'URL', image: url }] });
    });
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: 'URL' });
    await clickImage(page, popover.getByRole('img', { name: 'URL' }), 1, 1);
    expect(await getColor(page)).toBe('#336699');
  });

  test('ライブラリの Blob を受け付ける。編集した標準パレットの画像を使う', async ({ page }) => {
    await page.evaluate(async () => {
      const set = await window.__library([
        {
          id: 'standard',
          standard: true,
          image: { width: 4, height: 4, rects: [[0, 0, 4, 4, '#abcdef']] },
        },
        { id: 'p1', name: '黄', image: { width: 4, height: 4, rects: [[0, 0, 4, 4, '#ffff00']] } },
      ]);
      await window.editor.setLibrary(set);
    });
    const popover = await openPalette(page);
    const select = popover.getByRole('combobox', { name: 'パレット' });
    await expect(select.getByRole('option')).toHaveText(['標準', '黄']);
    await clickImage(page, popover.getByRole('img', { name: '標準' }), 1, 1);
    expect(await getColor(page)).toBe('#abcdef');
  });

  test('setLibrary() とオプションでは librarychange を発生させない', async ({ page }) => {
    await recordLibraryEvents(page);
    await setRedBlue(page);
    expect(await libraryEvents(page)).toEqual([]);
  });

  test('選んでいたパレットは、id が同じであれば差し替え後も選び、なければ先頭を選ぶ', async ({
    page,
  }) => {
    const rects: [number, number, number, number, string][] = [[0, 0, 4, 4, '#ff0000']];
    await page.evaluate(async (rects) => {
      const set = await window.__library([
        { id: 'a', name: 'A', image: { width: 4, height: 4, rects } },
        { id: 'b', name: 'B', image: { width: 4, height: 4, rects } },
      ]);
      await window.editor.setLibrary(set);
    }, rects);
    const popover = await openPalette(page);
    const select = popover.getByRole('combobox', { name: 'パレット' });
    await select.selectOption({ label: 'B' });
    await page.evaluate(async (rects) => {
      const set = await window.__library([
        { id: 'b', name: 'B2', image: { width: 4, height: 4, rects } },
        { id: 'a', name: 'A', image: { width: 4, height: 4, rects } },
      ]);
      await window.editor.setLibrary(set);
    }, rects);
    await expect(popover.getByRole('img', { name: 'B2' })).toBeVisible();
    await page.evaluate(async (rects) => {
      const set = await window.__library([
        { id: 'c', name: 'C', image: { width: 4, height: 4, rects } },
      ]);
      await window.editor.setLibrary(set);
    }, rects);
    await expect(popover.getByRole('img', { name: '標準' })).toBeVisible();
  });

  test('続けて呼び出した場合は、最後に呼び出したものを反映し、前の呼び出しも解決する', async ({
    page,
  }) => {
    await page.route('**/slow.png', async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({ status: 404 });
    });
    const result = await page.evaluate(async () => {
      const image = await window.__palettePng(4, 4, [[0, 0, 4, 4, '#ff0000']]);
      const first = window.editor.setLibrary({ palettes: [{ name: '遅い', image: '/slow.png' }] });
      const second = window.editor.setLibrary({ palettes: [{ name: '速い', image }] });
      await Promise.all([first, second]);
      return 'ok';
    });
    expect(result).toBe('ok');
    const popover = await openPalette(page);
    await expect(
      popover.getByRole('combobox', { name: 'パレット' }).getByRole('option'),
    ).toHaveText(['標準', '速い']);
  });

  test('前の呼び出しは、読めないライブラリであっても、ライブラリを反映せずに解決する', async ({
    page,
  }) => {
    const result = await page.evaluate(async () => {
      const image = await window.__palettePng(4, 4, [[0, 0, 4, 4, '#ff0000']]);
      const first = window.editor.setLibrary(new Blob(['{']));
      const second = window.editor.setLibrary({ palettes: [{ name: '後', image }] });
      return Promise.all([first, second]).then(
        () => 'resolved',
        (e: Error) => `rejected: ${e.message}`,
      );
    });
    expect(result).toBe('resolved');
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeHidden();
    await expect(
      popover.getByRole('combobox', { name: 'パレット' }).getByRole('option'),
    ).toHaveText(['標準', '後']);
    await expect(popover.getByRole('button', { name: '編集' })).toBeEnabled();
  });

  test('読み込み中は、編集・新しいパレットを無効にし、「読み込み中」と表示する', async ({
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
    await page.evaluate(() => {
      window.__pending = window.editor.setLibrary({
        palettes: [{ name: '遅い', image: '/slow.png' }],
      });
    });
    const popover = await openPalette(page);
    await expect(popover.getByText('読み込み中')).toBeVisible();
    await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
    await expect(popover.getByRole('button', { name: '新しいパレット' })).toBeDisabled();
    // 読み込みの間も、それまでのライブラリで色を取れる
    await clickImage(page, popover.getByRole('img', { name: '標準' }), ...chip(0, 2));
    expect(await getColor(page)).toBe('#ff0000');
    release();
    await page.evaluate(() => window.__pending);
    await openPalette(page);
    await expect(popover.getByText('読み込み中')).toBeHidden();
    await expect(popover.getByRole('button', { name: '編集' })).toBeEnabled();
  });
});

test.describe('読めないライブラリ・読み込めないパレット', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('読めないライブラリを setLibrary() に渡すと reject し、標準パレットだけで編集を無効にする', async ({
    page,
  }) => {
    await setRedBlue(page);
    const message = await page.evaluate(async () => {
      try {
        await window.editor.setLibrary(new Blob(['{']));
        return null;
      } catch (e) {
        return e instanceof Error ? e.constructor.name : String(e);
      }
    });
    expect(message).toBe('Error');
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
    await expect(popover.getByRole('combobox', { name: 'パレット' })).toHaveCount(0);
    await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
    await expect(popover.getByRole('button', { name: '新しいパレット' })).toBeDisabled();
    await clickImage(page, popover.getByRole('img', { name: '標準' }), ...chip(0, 2));
    expect(await getColor(page)).toBe('#ff0000');
    // 読めるライブラリを渡すと、元に戻る
    await setRedBlue(page);
    await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeHidden();
    await expect(popover.getByRole('button', { name: '編集' })).toBeEnabled();
  });

  test('UTF-8 として正しくないバイト列を含むライブラリは、読めないライブラリとして扱う', async ({
    page,
  }) => {
    const rejected = await page.evaluate(async () => {
      const image = await window.__palettePng(4, 4, [[0, 0, 4, 4, '#ff0000']]);
      const text = await (
        await window.__library([{ id: 'a', name: '@', image: await window.__dataUrl(image) }])
      ).text();
      const bytes = new TextEncoder().encode(text);
      // 置き換える前のライブラリは読める
      await window.editor.setLibrary(new Blob([bytes]));
      // 名前の「@」を、UTF-8 にならないバイト 0xFF に置き換える
      bytes[bytes.indexOf(0x40)] = 0xff;
      return window.editor.setLibrary(new Blob([bytes])).then(
        () => false,
        () => true,
      );
    });
    expect(rejected).toBe(true);
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
  });

  test('新しい形式バージョンのライブラリも、読めないライブラリとして扱う', async ({ page }) => {
    const rejected = await page.evaluate(async () => {
      const set = await window.__library([{ id: 'standard', standard: true, image: null }], 2);
      return window.editor.setLibrary(set).then(
        () => false,
        () => true,
      );
    });
    expect(rejected).toBe(true);
    const popover = await openPalette(page);
    await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
  });

  test('JSON として書き出せないライブラリ(入れ子が深すぎる未知のプロパティ)は、読めないライブラリとして扱う', async ({
    page,
  }) => {
    // 前のライブラリが残らないことも確かめるため、先にパレットを渡しておく
    await setRedBlue(page);
    const result = await page.evaluate(async () => {
      const depth = 200_000;
      const text = JSON.stringify({
        format: 'paint79-library',
        version: 1,
        palettes: [],
        deep: 0,
      }).replace('0', '['.repeat(depth) + ']'.repeat(depth));
      // 書き出せる入れ子の深さはエンジンによる(Chromium は解析できるものをすべて書き出せる)
      let writable = true;
      try {
        JSON.stringify(JSON.parse(text));
      } catch {
        writable = false;
      }
      const rejected = await window.editor.setLibrary(new Blob([text])).then(
        () => false,
        () => true,
      );
      return { writable, rejected };
    });
    // 書き出せない場合だけ、読めないライブラリとする
    expect(result.rejected).toBe(!result.writable);
    const popover = await openPalette(page);
    if (result.writable) {
      await expect(popover.getByText('パレットを読み込めません')).toBeHidden();
      await expect(popover.getByRole('button', { name: '編集' })).toBeEnabled();
    } else {
      await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
      await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
    }
  });

  test('library オプションで読めないライブラリを渡しても例外を投げず、編集を無効にする', async ({
    page,
  }) => {
    await page.evaluate(() => {
      window.editor.destroy();
      window.editor = new window.Paint79Editor(document.getElementById('editor-area')!, {
        pixelRatio: 1,
        locale: 'ja',
        library: new Blob(['not json']),
      });
      window.paint79 = window.editor.getPaint79();
    });
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
    await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
  });

  test('画像を読み込めないパレットは一覧に残し、「このパレットを読み込めません」と表示する', async ({
    page,
  }) => {
    await page.evaluate(async () => {
      const big = await window.__palettePng(2049, 1, [[0, 0, 2049, 1, '#ff0000']]);
      const set = await window.__library([
        { id: 'broken', name: '壊れた', image: 'data:image/png;base64,AAAA' },
        { id: 'big', name: '大きい', image: await window.__dataUrl(big) },
      ]);
      await window.editor.setLibrary(set);
    });
    const popover = await openPalette(page);
    const select = popover.getByRole('combobox', { name: 'パレット' });
    for (const name of ['壊れた', '大きい']) {
      await select.selectOption({ label: name });
      await expect(popover.getByText('このパレットを読み込めません')).toBeVisible();
      await expect(popover.getByRole('button', { name: '編集' })).toBeDisabled();
      await expect(popover.getByRole('button', { name: '新しいパレット' })).toBeDisabled();
      await expect(popover.getByRole('button', { name: '削除' })).toBeEnabled();
    }
    // 読み込めるパレットでは「削除」を表示しない
    await select.selectOption({ label: '標準' });
    await expect(popover.getByRole('button', { name: '削除' })).toBeHidden();
  });

  test('削除の確認を表示している間に言語を変えると、確認の文言も切り替える', async ({ page }) => {
    await page.evaluate(async () => {
      const set = await window.__library([
        { id: 'broken', name: '壊れた', image: 'data:image/png;base64,AAAA' },
      ]);
      await window.editor.setLibrary(set);
    });
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '壊れた' });
    await popover.getByRole('button', { name: '削除' }).click();
    await expect(popover.getByText('「壊れた」を削除しますか？')).toBeVisible();
    await page.evaluate(() => window.editor.setLocale('en'));
    const en = page.getByRole('dialog', { name: 'Palette' });
    await expect(en.getByText('Delete "壊れた"?')).toBeVisible();
  });

  test('読み込めないパレットを削除すると librarychange が発生し、ほかのパレットは元のデータのまま書き出す', async ({
    page,
  }) => {
    await recordLibraryEvents(page);
    const kept = await page.evaluate(async () => {
      const keep = 'data:image/png;base64,broken-but-kept';
      const set = await window.__library([
        { id: 'broken', name: '壊れた', image: 'data:image/png;base64,AAAA' },
        { id: 'kept', name: '残す', image: keep },
      ]);
      await window.editor.setLibrary(set);
      return keep;
    });
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '壊れた' });
    await popover.getByRole('button', { name: '削除' }).click();
    await expect(popover.getByText('「壊れた」を削除しますか？')).toBeVisible();
    await popover.getByRole('button', { name: '削除' }).last().click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set!.format).toBe('paint79-library');
    expect(set!.palettes).toEqual([
      { id: 'standard', standard: true, image: null },
      { id: 'kept', name: '残す', image: kept },
    ]);
  });

  test('パレットを削除した場合も、トップレベルの未知のプロパティを値のまま書き出す', async ({
    page,
  }) => {
    await recordLibraryEvents(page);
    const extras = { presets: [{ tool: 'gpen', color: '#000000' }], future: 1 };
    await page.evaluate(async (extras) => {
      const set = await window.__library(
        [{ id: 'broken', name: '壊れた', image: 'data:image/png;base64,AAAA' }],
        1,
        extras,
      );
      await window.editor.setLibrary(set);
    }, extras);
    const popover = await openPalette(page);
    await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '壊れた' });
    await popover.getByRole('button', { name: '削除' }).click();
    await popover.getByRole('button', { name: '削除' }).last().click();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
    const [set] = await libraryEvents(page);
    expect(set).toEqual({
      format: 'paint79-library',
      version: 1,
      palettes: [{ id: 'standard', standard: true, image: null }],
      ...extras,
    });
  });
});

test.describe('引数の検証', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('library / setLibrary() の値が不正な場合は、呼び出した時点で例外を投げる', async ({
    page,
  }) => {
    const results = await page.evaluate(() => {
      const name = (fn: () => unknown) => {
        try {
          fn();
          return 'ok';
        } catch (e) {
          return (e as Error).constructor.name;
        }
      };
      const el = document.getElementById('editor-area')!;
      const create = (library: unknown) => () => {
        const editor = new window.Paint79Editor(el, { library } as never);
        editor.destroy();
      };
      return {
        string: name(() => window.editor.setLibrary('x' as never)),
        // 配列を直接渡す形は受け付けない
        array: name(() => window.editor.setLibrary([] as never)),
        nullPalettes: name(() => window.editor.setLibrary({ palettes: null } as never)),
        // await し忘れた Promise 等を、空の LibraryInput として受け付けない
        promise: name(() => window.editor.setLibrary(Promise.resolve(new Blob([])) as never)),
        optionPromise: name(create(Promise.resolve(new Blob([])))),
        optionArray: name(create([{ name: 'A', image: 'a' }])),
        nullName: name(() =>
          window.editor.setLibrary({ palettes: [{ name: null, image: 'a' }] as never }),
        ),
        badImage: name(() =>
          window.editor.setLibrary({ palettes: [{ name: 'A', image: 1 }] as never }),
        ),
        emptyName: name(() => window.editor.setLibrary({ palettes: [{ name: ' ', image: 'a' }] })),
        optionString: name(create('x')),
        optionEmptyName: name(create({ palettes: [{ name: '', image: 'a' }] })),
      };
    });
    expect(results).toEqual({
      string: 'TypeError',
      array: 'TypeError',
      nullPalettes: 'TypeError',
      promise: 'TypeError',
      optionPromise: 'TypeError',
      optionArray: 'TypeError',
      nullName: 'TypeError',
      badImage: 'TypeError',
      emptyName: 'RangeError',
      optionString: 'TypeError',
      optionEmptyName: 'RangeError',
    });
  });

  test('on() / off() は、未知のイベント名と関数でない listener で TypeError を投げる', async ({
    page,
  }) => {
    const results = await page.evaluate(() => {
      const name = (fn: () => unknown) => {
        try {
          fn();
          return 'ok';
        } catch (e) {
          return (e as Error).constructor.name;
        }
      };
      const fn = () => {};
      return [
        name(() => window.editor.on('librarychange', fn)),
        name(() => window.editor.off('librarychange', fn)),
        name(() => window.editor.on('change' as never, fn)),
        name(() => window.editor.off('x' as never, fn)),
        name(() => window.editor.on('librarychange', 1 as never)),
        name(() => window.editor.off('librarychange', 1 as never)),
      ];
    });
    expect(results).toEqual(['ok', 'ok', 'TypeError', 'TypeError', 'TypeError', 'TypeError']);
  });

  test('destroy() の後は setLibrary() / on() / off() が Error を投げる', async ({ page }) => {
    const results = await page.evaluate(() => {
      window.editor.destroy();
      const name = (fn: () => unknown) => {
        try {
          fn();
          return 'ok';
        } catch (e) {
          return (e as Error).constructor.name;
        }
      };
      return [
        name(() => window.editor.setLibrary({ palettes: [] })),
        name(() => window.editor.on('librarychange', () => {})),
        name(() => window.editor.off('librarychange', () => {})),
      ];
    });
    expect(results).toEqual(['Error', 'Error', 'Error']);
  });
});

test('コンパクトレイアウトでも、パレットを開いて色を取れる', async ({ page }) => {
  await setup(page, COMPACT);
  const popover = await openPalette(page);
  const box = await popover.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(COMPACT.width);
  await clickImage(page, popover.getByRole('img', { name: '標準' }), ...chip(4, 2));
  expect(await getColor(page)).toBe('#00ff00');
});

test('高さの低いエディタでは、ポップオーバーをエディタの中に収め、中をスクロールして下の項目を押せる', async ({
  page,
}) => {
  const size = { width: 360, height: 240 };
  await setup(page, size);
  const popover = await openPalette(page);
  const editorBox = (await page.locator('paint79-editor').boundingBox())!;
  const box = (await popover.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(editorBox.y + editorBox.height);
  // 一番下の項目までスクロールすると、エディタの中に表示される
  const button = popover.getByRole('button', { name: '新しいパレット' });
  await button.scrollIntoViewIfNeeded();
  const b = (await button.boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(editorBox.y + editorBox.height);
  expect(b.y).toBeGreaterThanOrEqual(editorBox.y);
});

test('palettes の英語の文言', async ({ page }) => {
  await setupEditor(page, { locale: 'en' });
  await page.getByRole('button', { name: 'Color', exact: true }).click();
  const popover = page.getByRole('dialog', { name: 'Palette' });
  await expect(popover.getByRole('img', { name: 'Standard' })).toBeVisible();
  await expect(popover.getByRole('textbox', { name: 'Color code' })).toBeVisible();
  await expect(popover.getByRole('button', { name: 'Edit' })).toBeVisible();
  await expect(popover.getByRole('button', { name: 'New palette' })).toBeVisible();
});

declare global {
  interface Window {
    __pending: Promise<void>;
  }
}
