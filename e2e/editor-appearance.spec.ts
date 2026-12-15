// Paint79Editor の読み取り専用モード・言語・配色・表示の独立性
// (docs/specs/editor.md の「読み取り専用モード」「言語」「配色」「表示の独立性」)
import { expect, test, type Page } from '@playwright/test';
import { resizeContainer, setupEditor, STANDARD } from './helpers/editor';
import { BLACK, expectColor, pixel, TRANSPARENT, WHITE } from './helpers/paint';
import { drawStroke } from './helpers/pointer';

const panel = (page: Page) => page.getByRole('region', { name: 'レイヤー' });
const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'ツールバー' });

test.describe('読み取り専用モード', () => {
  test('ドキュメントを変更する操作を無効にし、それ以外は操作できる', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150 });
    await page.evaluate(() => {
      const p = window.paint79;
      p.addLayer({ name: '上' });
      p.addLayer({ name: '下', index: 0 });
      p.addLayer({ name: '上 2' });
      p.setActiveLayer(p.getLayers()[1]!.id); // 中間のレイヤー
      p.undo(); // 元に戻す・やり直すの両方を可能にする
      p.setReadOnly(true);
    });
    const disabled = [
      toolbar(page).getByRole('button', { name: '元に戻す' }),
      toolbar(page).getByRole('button', { name: 'やり直す' }),
      ...[
        'レイヤーを追加',
        'レイヤーを複製',
        'レイヤーを削除',
        '下のレイヤーと統合',
        '上へ移動',
        '下へ移動',
        '名前を変更',
        'ロック',
      ].map((name) => panel(page).getByRole('button', { name, exact: true })),
      panel(page).getByRole('slider', { name: '不透明度' }),
      panel(page).getByRole('combobox', { name: '合成モード' }),
      panel(page).getByRole('checkbox', { name: 'レイヤー 1 を表示' }),
    ];
    for (const el of disabled) await expect(el).toBeDisabled();
    const enabled = [
      toolbar(page).getByRole('button', { name: 'ペン', exact: true }),
      toolbar(page).getByRole('button', { name: '消しゴム' }),
      toolbar(page).getByRole('button', { name: '線の太さ' }),
      toolbar(page).getByLabel('描画色'),
      panel(page).getByRole('button', { name: '上', exact: true }),
    ];
    for (const el of enabled) await expect(el).toBeEnabled();
    await panel(page).getByRole('button', { name: '上', exact: true }).click();
    expect(
      await page.evaluate(() => window.paint79.getLayer(window.paint79.getActiveLayerId())!.name),
    ).toBe('上');
    // 読み取り専用モードを解除すると、再び操作できる
    await page.evaluate(() => window.paint79.setReadOnly(false));
    for (const el of disabled.slice(0, 1)) await expect(el).toBeEnabled();
    await expect(panel(page).getByRole('button', { name: 'レイヤーを追加' })).toBeEnabled();
  });
});

test.describe('言語', () => {
  test('setLocale() で UI の文言をすぐに切り替える。既存のレイヤー名は変えない', async ({
    page,
  }) => {
    await setupEditor(page);
    await page.evaluate(() => window.editor.setLocale('en-US'));
    const t = page.getByRole('toolbar', { name: 'Toolbar' });
    await expect(t.getByRole('button', { name: 'Pen', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Drawing area' })).toBeVisible();
    const p = page.getByRole('region', { name: 'Layers' });
    await expect(p.getByRole('button', { name: 'レイヤー 1' })).toBeVisible();
    await expect(p.getByRole('checkbox', { name: 'Show レイヤー 1' })).toBeVisible();
    await p.getByRole('button', { name: 'Add layer' }).click();
    await expect(p.getByRole('button', { name: 'Layer 2' })).toBeVisible();
    expect(
      await page.evaluate(() => [window.editor.getLocale(), window.paint79.getLocale()]),
    ).toEqual(['en', 'en']);
  });

  test('UI に言語を示す lang 属性を付ける', async ({ page }) => {
    await setupEditor(page, { locale: 'zh-Hant' });
    const lang = await page.evaluate(() =>
      (window.paint79.getCanvas().getRootNode() as ShadowRoot)
        .querySelector('[lang]')!
        .getAttribute('lang'),
    );
    expect(lang).toBe('zh-TW');
    await expect(page.getByRole('toolbar', { name: '工具列' })).toBeVisible();
  });

  test('右から左の言語では UI を左右反転する。キャンバスの内容は反転しない', async ({ page }) => {
    await setupEditor(page, { width: 200, height: 150, locale: 'ar' }, STANDARD);
    const r = await page.evaluate(() => {
      const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
      const rect = (sel: string) => root.querySelector(sel)!.getBoundingClientRect();
      const area = window.paint79.getCanvas().closest('[aria-label]')!.getBoundingClientRect();
      const panel = root.querySelector('section')!.getBoundingClientRect();
      return {
        dir: root.querySelector('[dir]')!.getAttribute('dir'),
        panelLeftOfArea: panel.right <= area.left + 1,
        penRightOfEraser: rect('[aria-label="قلم"]').left > rect('[aria-label="ممحاة"]').left,
      };
    });
    expect(r).toEqual({ dir: 'rtl', panelLeftOfArea: true, penRightOfEraser: true });
    // キャンバスの左側に描いた線は、左側に描かれる
    await drawStroke(page, [
      [10, 20],
      [60, 20],
    ]);
    expectColor(await pixel(page, 35, 20), BLACK);
    expectColor(await pixel(page, 165, 20), WHITE);
  });

  test('setLocale() で文字の方向も切り替える', async ({ page }) => {
    await setupEditor(page, { locale: 'ur' });
    const dir = () =>
      page.evaluate(() =>
        (window.paint79.getCanvas().getRootNode() as ShadowRoot)
          .querySelector('[dir]')!
          .getAttribute('dir'),
      );
    expect(await dir()).toBe('rtl');
    await page.evaluate(() => window.editor.setLocale('ja'));
    expect(await dir()).toBe('ltr');
  });

  test('ポップオーバーを開いたまま文字の方向を切り替えても、ボタンの位置に合わせて配置し直す', async ({
    page,
  }) => {
    await setupEditor(page, {}, STANDARD);
    await toolbar(page).getByRole('button', { name: '線の太さ' }).click();
    const edges = () =>
      page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        const trigger = root
          .querySelector('[aria-haspopup="dialog"][aria-expanded="true"]')!
          .getBoundingClientRect();
        const popup = root.querySelector('.popup:not([hidden])')!.getBoundingClientRect();
        return { left: popup.left - trigger.left, right: popup.right - trigger.right };
      });
    // 左から右に書く言語では、ボタンの左端に揃える
    expect(Math.abs((await edges()).left)).toBeLessThanOrEqual(1);
    await page.evaluate(() => window.editor.setLocale('ar'));
    // 右から左に書く言語では、ボタンの右端に揃える
    expect(Math.abs((await edges()).right)).toBeLessThanOrEqual(1);
  });

  test('ポップオーバーを開いたまま大きさが変わっても、ボタンの位置に合わせて配置し直す', async ({
    page,
  }) => {
    // 右から左に書く言語では、親要素の幅が変わるとボタンの位置が変わる
    await setupEditor(page, { locale: 'ar' }, STANDARD);
    await page.getByRole('button', { name: 'سُمك الخط' }).click();
    const right = () =>
      page.evaluate(() => {
        const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
        const trigger = root
          .querySelector('[aria-haspopup="dialog"][aria-expanded="true"]')!
          .getBoundingClientRect();
        const popup = root.querySelector('.popup:not([hidden])')!.getBoundingClientRect();
        return popup.right - trigger.right;
      });
    expect(Math.abs(await right())).toBeLessThanOrEqual(1);
    await resizeContainer(page, { width: STANDARD.width + 100, height: STANDARD.height });
    await expect.poll(async () => Math.abs(await right())).toBeLessThanOrEqual(1);
  });

  test('setLocale() の不正な引数は TypeError / RangeError', async ({ page }) => {
    await setupEditor(page);
    const names = await page.evaluate(() =>
      [1, ''].map((v) => {
        try {
          window.editor.setLocale(v as never);
          return 'no error';
        } catch (e) {
          return (e as Error).name;
        }
      }),
    );
    expect(names).toEqual(['TypeError', 'RangeError']);
  });
});

test.describe('配色', () => {
  /** ツールバーの背景色 */
  const toolbarBackground = (page: Page) =>
    toolbar(page).evaluate((el) => getComputedStyle(el).backgroundColor);
  const LIGHT = 'rgb(255, 255, 255)';
  const DARK = 'rgb(42, 43, 49)';

  test('auto は OS の設定に従い、変わるとすぐに追従する', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await setupEditor(page);
    expect(await page.evaluate(() => window.editor.getColorScheme())).toBe('auto');
    expect(await toolbarBackground(page)).toBe(LIGHT);
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await toolbarBackground(page)).toBe(DARK);
  });

  test('light / dark は OS の設定によらず強制する', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await setupEditor(page, { colorScheme: 'light' });
    expect(await toolbarBackground(page)).toBe(LIGHT);
    await page.evaluate(() => window.editor.setColorScheme('dark'));
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await toolbarBackground(page)).toBe(DARK);
    expect(await page.evaluate(() => window.editor.getColorScheme())).toBe('dark');
  });

  test('キャンバスの内容(背景色を含む)は変わらない', async ({ page }) => {
    await setupEditor(page, { width: 100, height: 100, colorScheme: 'dark' });
    expectColor(await pixel(page, 50, 50), WHITE);
    await page.evaluate(() => window.paint79.setBackground(null));
    expectColor(await pixel(page, 50, 50), TRANSPARENT);
  });
});

test.describe('表示の独立性', () => {
  test('書体は親要素から継承し、それ以外の継承されるプロパティは継承しない', async ({ page }) => {
    await setupEditor(page);
    await page.evaluate(() => {
      const el = document.getElementById('editor-area')!;
      el.style.color = 'rgb(255, 0, 0)';
      el.style.fontSize = '40px';
    });
    const style = await toolbar(page)
      .getByRole('button', { name: '線の太さ' })
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return { fontFamily: s.fontFamily, color: s.color, fontSize: s.fontSize };
      });
    expect(style.fontFamily).toBe('serif');
    expect(style.color).not.toBe('rgb(255, 0, 0)');
    expect(style.fontSize).not.toBe('40px');
  });

  test('利用者のページの CSS は UI に影響しない', async ({ page }) => {
    await setupEditor(page);
    await page.addStyleTag({ content: 'button { background: rgb(255, 0, 0) !important; }' });
    const bg = await toolbar(page)
      .getByRole('button', { name: 'ペン', exact: true })
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('rgb(255, 0, 0)');
  });

  test('親要素の子を対象にする利用者のページの CSS も、エディタの大きさ・継承される値に影響しない', async ({
    page,
  }) => {
    await setupEditor(page);
    await page.addStyleTag({
      content: `#editor-area > * {
        display: inline; width: 50%; height: 50%; margin: 10px;
        font-size: 40px; color: rgb(255, 0, 0); font-family: monospace;
      }`,
    });
    const r = await page.evaluate(() => {
      const host = document.getElementById('editor-area')!.firstElementChild!;
      const rect = host.getBoundingClientRect();
      const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
      const s = getComputedStyle(root.querySelector('button')!);
      return {
        rect: [rect.x, rect.y, rect.width, rect.height],
        fontSize: s.fontSize === '40px',
        color: s.color === 'rgb(255, 0, 0)',
        fontFamily: s.fontFamily,
      };
    });
    expect(r).toEqual({
      rect: [0, 0, 800, 600],
      fontSize: false,
      color: false,
      // 書体は、親要素(テスト用ページでは serif)から継承する
      fontFamily: 'serif',
    });
  });
});
