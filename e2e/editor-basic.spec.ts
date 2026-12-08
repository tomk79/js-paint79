// Paint79Editor のコンストラクタ、オプション、破棄(docs/specs/editor.md)
import { expect, test } from '@playwright/test';
import { setupEditor } from './helpers/editor';

test.describe('コンストラクタ', () => {
  test('親要素の中に要素を 1 つ生成し、その Shadow DOM の中に Paint79 の canvas を置く', async ({
    page,
  }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      const el = document.getElementById('editor-area')!;
      const host = el.firstElementChild!;
      const canvas = window.paint79.getCanvas();
      return {
        children: el.children.length,
        mode: host.shadowRoot?.mode,
        canvasInShadow: canvas.getRootNode() === host.shadowRoot,
        isPaint79: window.paint79 instanceof window.Paint79,
      };
    });
    expect(r).toEqual({ children: 1, mode: 'open', canvasInShadow: true, isPaint79: true });
  });

  test('親要素自体のスタイル・属性は変更しない', async ({ page }) => {
    await setupEditor(page);
    const attrs = await page.evaluate(() => {
      const el = document.getElementById('editor-area')!;
      return el.getAttributeNames().map((n) => [n, el.getAttribute(n)]);
    });
    // setupEditor が設定した id と style(width / height)だけ
    expect(attrs).toEqual([
      ['id', 'editor-area'],
      ['style', 'width: 800px; height: 600px;'],
    ]);
  });

  test('width / height を省略した場合は、作成した時点の描画エリアの大きさ', async ({ page }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const area = c.closest('[aria-label="描画エリア"]') as HTMLElement;
      return {
        canvas: [c.style.width, c.style.height],
        area: [`${area.clientWidth}px`, `${area.clientHeight}px`],
      };
    });
    expect(r.canvas).toEqual(r.area);
  });

  test('width / height を省略した場合のピクセル数は、描画エリアの大きさ × pixelRatio', async ({
    page,
  }) => {
    await setupEditor(page, { pixelRatio: 2 });
    const r = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const area = c.closest('[aria-label="描画エリア"]') as HTMLElement;
      return {
        canvas: [c.width, c.height, c.style.width, c.style.height],
        area: [
          area.clientWidth * 2,
          area.clientHeight * 2,
          `${area.clientWidth}px`,
          `${area.clientHeight}px`,
        ],
      };
    });
    expect(r.canvas).toEqual(r.area);
  });

  test('pixelRatio が端数の場合は、端数を切り捨て、表示倍率 100% のまま描画エリアに収める', async ({
    page,
  }) => {
    await setupEditor(page, { pixelRatio: 1.5 });
    const r = await page.evaluate(() => {
      const c = window.paint79.getCanvas();
      const area = c.closest('[aria-label="描画エリア"]') as HTMLElement;
      return {
        area: [area.clientWidth, area.clientHeight],
        canvas: [c.width, c.height],
        displayed: c.getBoundingClientRect().width,
      };
    });
    // 前提: 描画エリアの幅か高さが奇数で、× 1.5 に端数が出る
    expect(r.area.some((v) => v % 2 === 1)).toBe(true);
    expect(r.canvas).toEqual(r.area.map((v) => Math.floor(v * 1.5)));
    // 縮小せずに表示する(表示上の大きさ = キャンバスサイズ ÷ pixelRatio)
    expect(r.displayed).toBeCloseTo(r.canvas[0]! / 1.5, 3);
    await expect(page.getByRole('toolbar', { name: 'ツールバー' })).toContainText('100%');
  });

  test('Paint79 のオプションを内部の Paint79 に渡す', async ({ page }) => {
    await setupEditor(page, { width: 120, height: 80, color: '#ff0000', lineWidth: 7 });
    const r = await page.evaluate(() => {
      const p = window.paint79;
      const c = p.getCanvas();
      return [c.style.width, c.style.height, p.getColor(), p.getLineWidth()];
    });
    expect(r).toEqual(['120px', '80px', '#ff0000', 7]);
  });

  test('locale を内部の Paint79 にも渡す', async ({ page }) => {
    await setupEditor(page, { locale: 'ko-KR' });
    const r = await page.evaluate(() => [
      window.editor.getLocale(),
      window.paint79.getLocale(),
      window.paint79.getLayers()[0]!.name,
    ]);
    expect(r).toEqual(['ko', 'ko', '레이어 1']);
  });

  test('不正な引数は TypeError / RangeError。その場合、親要素に要素を残さない', async ({
    page,
  }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      const div = document.createElement('div');
      document.body.appendChild(div);
      const run = (fn: () => void) => {
        try {
          fn();
          return 'no error';
        } catch (e) {
          return (e as Error).name;
        }
      };
      return {
        names: [
          run(() => new window.Paint79Editor({} as never)),
          run(() => new window.Paint79Editor(div, { colorScheme: 1 as never })),
          run(() => new window.Paint79Editor(div, { colorScheme: 'system' as never })),
          run(() => new window.Paint79Editor(div, { locale: '' })),
          run(() => new window.Paint79Editor(div, { lineWidth: 0 })),
          run(() => new window.Paint79Editor(div, 'x' as never)),
          // null は省略として扱わず、Paint79 の検証に従う(docs/specs/api.md の「引数の検証」)
          run(() => new window.Paint79Editor(div, { width: null as never })),
          run(() => new window.Paint79Editor(div, { height: null as never })),
          // キャンバスサイズはピクセル数(正の整数)
          run(() => new window.Paint79Editor(div, { width: 100.5 })),
        ],
        children: div.children.length,
      };
    });
    expect(r).toEqual({
      names: [
        'TypeError',
        'TypeError',
        'RangeError',
        'RangeError',
        'RangeError',
        'TypeError',
        'TypeError',
        'TypeError',
        'RangeError',
      ],
      children: 0,
    });
  });
});

test.describe('locale の既定値', () => {
  test.use({ locale: 'de-DE' });

  test('省略した場合はブラウザの言語設定', async ({ page }) => {
    await setupEditor(page, { locale: undefined });
    const r = await page.evaluate(() => [
      window.editor.getLocale(),
      window.paint79.getLayers()[0]!.name,
    ]);
    expect(r).toEqual(['de', 'Ebene 1']);
  });
});

test.describe('destroy', () => {
  test('内部の Paint79 を破棄し、生成した要素を取り除く', async ({ page }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      window.editor.destroy();
      let paint79Error = '';
      try {
        window.paint79.getTool();
      } catch (e) {
        paint79Error = (e as Error).name;
      }
      return {
        children: document.getElementById('editor-area')!.children.length,
        paint79Error,
      };
    });
    expect(r).toEqual({ children: 0, paint79Error: 'Error' });
  });

  test('破棄した後のメソッドは Error。destroy() を繰り返しても何もしない', async ({ page }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      const e = window.editor;
      e.destroy();
      const run = (fn: () => void) => {
        try {
          fn();
          return 'no error';
        } catch (err) {
          return (err as Error).name;
        }
      };
      return [
        run(() => e.getPaint79()),
        run(() => e.getLocale()),
        run(() => e.setLocale('en')),
        run(() => e.getColorScheme()),
        run(() => e.setColorScheme('dark')),
        run(() => e.destroy()),
      ];
    });
    expect(r).toEqual(['Error', 'Error', 'Error', 'Error', 'Error', 'no error']);
  });

  test('UI の部品に登録したイベントリスナーも解放する', async ({ page }) => {
    await setupEditor(page);
    const errors = await page.evaluate(() => {
      // 開いた Shadow DOM の要素の参照は、破棄した後も利用者の手元に残りうる
      const root = window.paint79.getCanvas().getRootNode() as ShadowRoot;
      const controls = [
        ...root.querySelectorAll<HTMLElement>('button, input, select, form, [role]'),
      ];
      window.editor.destroy();
      const errors: string[] = [];
      const onError = (e: ErrorEvent) => errors.push(String(e.message));
      window.addEventListener('error', onError);
      for (const el of controls) {
        for (const type of ['click', 'input', 'change', 'submit', 'focusin']) {
          el.dispatchEvent(new Event(type, { bubbles: true }));
        }
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      }
      window.removeEventListener('error', onError);
      return errors;
    });
    expect(errors).toEqual([]);
  });

  test('内部の Paint79 を直接破棄した後でも、例外を投げずに破棄する', async ({ page }) => {
    await setupEditor(page);
    const r = await page.evaluate(() => {
      window.paint79.destroy();
      window.editor.destroy();
      return document.getElementById('editor-area')!.children.length;
    });
    expect(r).toBe(0);
  });
});
