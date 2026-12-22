// Paint79Editor のパレット: ライブラリの上限(docs/specs/editor.md の「ライブラリ」、
// docs/specs/library-format.md の「読み込み時の検証」)
import { expect, test, type Locator, type Page } from '@playwright/test';
import { setupEditor } from './helpers/editor';
import {
  installPaletteHelpers,
  openPalette,
  libraryEvents,
  recordLibraryEvents,
} from './helpers/palette';

/** ライブラリの大きさの上限(16 MiB) */
const MAX_BYTES = 16 * 1024 * 1024;

declare global {
  interface Window {
    /** 標準パレットと、読み込めないパレット(data URL でない文字列)からなる、bytes バイトのライブラリ */
    __sizedLibrary: (bytes: number) => Blob;
    /** 1 × 1 の PNG を画像にした、n 個のパレットの配列 */
    __manyPalettes: (n: number) => Promise<{ name: string; image: Blob }[]>;
  }
}

async function setup(page: Page) {
  await setupEditor(page, {}, { width: 800, height: 600 });
  await installPaletteHelpers(page);
  await page.evaluate(() => {
    window.__sizedLibrary = (bytes) => {
      const make = (fill: number) =>
        JSON.stringify({
          format: 'paint79-library',
          version: 1,
          palettes: [
            { id: 'standard', standard: true, image: null },
            { id: 'big', name: 'big', image: 'x'.repeat(fill) },
          ],
        });
      // ASCII だけの JSON なので、文字数がバイト数になる
      return new Blob([make(bytes - make(0).length)], { type: 'application/json' });
    };
    window.__manyPalettes = async (n) => {
      const image = await window.__palettePng(1, 1, [[0, 0, 1, 1, '#ff0000']]);
      return Array.from({ length: n }, (_, i) => ({ name: `p${i + 1}`, image }));
    };
  });
  await recordLibraryEvents(page);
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
  await expect(dialog.getByRole('button', { name: '保存' })).toBeEnabled();
  return dialog;
}

/** 編集エリアの中央を横切る線を引く */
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

test.describe('ライブラリの上限', () => {
  test.beforeEach(async ({ page }) => setup(page));

  test('palettes の要素が 31 個を超える場合は、呼び出した時点で RangeError を投げる', async ({
    page,
  }) => {
    const results = await page.evaluate(async () => {
      const name = (fn: () => unknown) => {
        try {
          fn();
          return 'ok';
        } catch (e) {
          return (e as Error).constructor.name;
        }
      };
      const el = document.getElementById('editor-area')!;
      const list31 = await window.__manyPalettes(31);
      const list32 = await window.__manyPalettes(32);
      return {
        set31: name(() => void window.editor.setLibrary({ palettes: list31 })),
        set32: name(() => void window.editor.setLibrary({ palettes: list32 })),
        option32: name(() =>
          new window.Paint79Editor(el, { library: { palettes: list32 } }).destroy(),
        ),
      };
    });
    expect(results).toEqual({ set31: 'ok', set32: 'RangeError', option32: 'RangeError' });
  });

  test('パレットが 32 個ある場合は「新しいパレット」を無効にし、「パレットは 32 個までです」と表示する', async ({
    page,
  }) => {
    await page.evaluate(async () =>
      window.editor.setLibrary({ palettes: await window.__manyPalettes(31) }),
    );
    const popover = await openPalette(page);
    await expect(popover.getByRole('combobox', { name: 'パレット' }).locator('option')).toHaveCount(
      32,
    );
    await expect(popover.getByText('パレットは 32 個までです')).toBeVisible();
    await expect(popover.getByRole('button', { name: '新しいパレット' })).toBeDisabled();
    await expect(popover.getByRole('button', { name: '編集', exact: true })).toBeEnabled();
    // 31 個に減ると、作れるようになる
    await page.evaluate(async () =>
      window.editor.setLibrary({ palettes: await window.__manyPalettes(30) }),
    );
    await expect(popover.getByText('パレットは 32 個までです')).toBeHidden();
    await expect(popover.getByRole('button', { name: '新しいパレット' })).toBeEnabled();
  });

  test('パレットが 32 個を超えるライブラリは、読めないライブラリとして扱う', async ({ page }) => {
    const rejected = await page.evaluate(async () => {
      const list: { id: string; standard?: boolean; name?: string; image: string | null }[] = [
        { id: 'standard', standard: true, image: null },
      ];
      for (let i = 0; i < 32; i++) list.push({ id: `p${i}`, name: `p${i}`, image: 'a' });
      return window.editor.setLibrary(await window.__library(list)).then(
        () => false,
        () => true,
      );
    });
    expect(rejected).toBe(true);
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
    await expect(popover.getByRole('button', { name: '編集', exact: true })).toBeDisabled();
  });

  test('大きさが 16 MiB のライブラリは読み込み、超えるライブラリは読めないライブラリとして扱う', async ({
    page,
  }) => {
    const atLimit = await page.evaluate(async (max) => {
      const blob = window.__sizedLibrary(max);
      await window.editor.setLibrary(blob);
      return blob.size;
    }, MAX_BYTES);
    expect(atLimit).toBe(MAX_BYTES);
    const popover = await openPalette(page);
    await expect(popover.getByRole('combobox', { name: 'パレット' }).locator('option')).toHaveCount(
      2,
    );
    await page.keyboard.press('Escape');

    const rejected = await page.evaluate(
      (max) =>
        window.editor.setLibrary(window.__sizedLibrary(max + 1)).then(
          () => false,
          () => true,
        ),
      MAX_BYTES,
    );
    expect(rejected).toBe(true);
    await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
    await expect(popover.getByRole('button', { name: '編集', exact: true })).toBeDisabled();
  });

  test('Blob が 16 MiB 以下でも、読み込んだライブラリ(標準パレットを補ったもの)を書き出すと超える場合は、読めないライブラリとして扱う', async ({
    page,
  }) => {
    const result = await page.evaluate(async (max) => {
      // 標準パレットを含まない、ちょうど 16 MiB のライブラリ。読み込むと先頭に標準パレットを補うため、
      // そのまま小さなパレットを削除すると、16 MiB を超えるライブラリを書き出すことになる
      const make = (fill: number) =>
        JSON.stringify({
          format: 'paint79-library',
          version: 1,
          palettes: [
            { id: 'big', name: 'big', image: 'x'.repeat(fill) },
            { id: 's', name: 's', image: 'y' },
          ],
        });
      const blob = new Blob([make(max - make(0).length)], { type: 'application/json' });
      const loaded = await window.editor.setLibrary(blob).then(
        () => 'resolved',
        () => 'rejected',
      );
      return { size: blob.size, loaded };
    }, MAX_BYTES);
    expect(result).toEqual({ size: MAX_BYTES, loaded: 'rejected' });
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
  });

  test('書き出したときの大きさには、トップレベルの未知のプロパティも含める', async ({ page }) => {
    const result = await page.evaluate(async (max) => {
      // 大部分を未知のプロパティが占める、標準パレットを含まないちょうど 16 MiB のライブラリ。
      // 未知のプロパティも書き出すため、標準パレットを補うと上限を超える
      const make = (fill: number) =>
        JSON.stringify({
          format: 'paint79-library',
          version: 1,
          palettes: [],
          future: 'x'.repeat(fill),
        });
      const blob = new Blob([make(max - make(0).length)], { type: 'application/json' });
      const loaded = await window.editor.setLibrary(blob).then(
        () => 'resolved',
        () => 'rejected',
      );
      return { size: blob.size, loaded };
    }, MAX_BYTES);
    expect(result).toEqual({ size: MAX_BYTES, loaded: 'rejected' });
  });

  test('LibraryInput で渡したパレットを書き出すと 16 MiB を超える場合は、読めないライブラリとして扱う', async ({
    page,
  }) => {
    // 画像は base64 にすると 4/3 倍になる。11 MiB は約 14.7 MiB、13 MiB は約 17.3 MiB
    const result = await page.evaluate(async () => {
      const MiB = 1024 * 1024;
      const big = (n: number) => new Blob([new Uint8Array(n * MiB)], { type: 'image/png' });
      const under = await window.editor
        .setLibrary({ palettes: [{ name: 'under', image: big(11) }] })
        .then(
          () => 'resolved',
          () => 'rejected',
        );
      const over = await window.editor
        .setLibrary({ palettes: [{ name: 'over', image: big(13) }] })
        .then(
          () => 'resolved',
          () => 'rejected',
        );
      return { under, over };
    });
    expect(result).toEqual({ under: 'resolved', over: 'rejected' });
    const popover = await openPalette(page);
    await expect(popover.getByText('パレットを読み込めません')).toBeVisible();
    await expect(popover.getByRole('combobox', { name: 'パレット' })).toHaveCount(0);
  });

  test('保存すると 16 MiB を超える場合は、保存せずにエラーを表示し、編集画面を閉じない', async ({
    page,
  }) => {
    // 上限の少し手前のライブラリ。標準パレットに線を描いて保存すると、画像の分だけ上限を超える
    await page.evaluate(
      (max) => window.editor.setLibrary(window.__sizedLibrary(max - 50)),
      MAX_BYTES,
    );
    const dialog = await openEdit(page, '標準');
    await drawAcross(page, dialog);
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog.getByText('パレットが大きすぎるため保存できません')).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await libraryEvents(page)).toEqual([]);

    // 小さなライブラリに差し替えると、編集を続けて保存でき、エラーを消す
    await page.evaluate(() =>
      window.editor.setLibrary(
        new Blob(
          [
            JSON.stringify({
              format: 'paint79-library',
              version: 1,
              palettes: [{ id: 'standard', standard: true, image: null }],
            }),
          ],
          { type: 'application/json' },
        ),
      ),
    );
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await libraryEvents(page)).length).toBe(1);
  });

  test('新しいパレットを保存すると 32 個を超える場合は、保存せずに「パレットは 32 個までです」と表示する', async ({
    page,
  }) => {
    await page.evaluate(async () =>
      window.editor.setLibrary({ palettes: await window.__manyPalettes(1) }),
    );
    const dialog = await openEdit(page, 'p1', '新しいパレット');
    // 編集中に、32 個のパレットを持つライブラリに差し替える
    await page.evaluate(async () =>
      window.editor.setLibrary({ palettes: await window.__manyPalettes(31) }),
    );
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog.getByText('パレットは 32 個までです')).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await libraryEvents(page)).toEqual([]);

    // 31 個に戻すと保存でき、エラーを消す
    await page.evaluate(async () =>
      window.editor.setLibrary({ palettes: await window.__manyPalettes(30) }),
    );
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();
    const [set] = await libraryEvents(page);
    expect(set!.palettes).toHaveLength(32);
  });
});
