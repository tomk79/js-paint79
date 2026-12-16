// 選択範囲の API、selectionchange、選択範囲の表示(docs/specs/selection.md、docs/specs/api.md の「選択範囲」)
import { expect, test } from '@playwright/test';
import { events, recordEvents, setup } from './helpers/paint';
import { bounds, hasSelection, overlay } from './helpers/region';

test.describe('選択範囲の API', () => {
  test('初期状態は選択範囲なし', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    expect(await hasSelection(page)).toBe(false);
    expect(await bounds(page)).toBeNull();
  });

  test('selectRect: 画素の中心が矩形の内側にある画素を選択する', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(10.2, 20, 30, 10.4));
    expect(await hasSelection(page)).toBe(true);
    // 中心 10.5〜39.5、20.5〜29.5 の画素
    expect(await bounds(page)).toEqual({ x: 10, y: 20, width: 30, height: 10 });
  });

  test('selectLasso: 点の列を閉じた多角形を選択する', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() =>
      window.paint79.selectLasso([
        { x: 10, y: 10 },
        { x: 50, y: 10 },
        { x: 10, y: 40 },
      ]),
    );
    // 右端は、斜辺が中心 48.5 の右(49.33)を通る列 48 まで
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 39, height: 30 });
  });

  test('selectAll・deselect・invertSelection', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectAll());
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 100, 30));
    await page.evaluate(() => window.paint79.invertSelection());
    expect(await bounds(page)).toEqual({ x: 0, y: 30, width: 100, height: 50 });
    await page.evaluate(() => window.paint79.deselect());
    expect(await hasSelection(page)).toBe(false);
    // 選択範囲がない場合、反転は何もしない
    await page.evaluate(() => window.paint79.invertSelection());
    expect(await hasSelection(page)).toBe(false);
  });

  test('合成モード', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    const result = await page.evaluate(() => {
      const p = window.paint79;
      const out: unknown[] = [];
      p.selectRect(0, 0, 20, 20);
      p.selectRect(40, 40, 10, 10, { mode: 'add' });
      out.push(p.getSelectionBounds());
      p.selectRect(0, 0, 20, 20);
      p.selectRect(10, 0, 20, 20, { mode: 'subtract' });
      out.push(p.getSelectionBounds());
      p.selectRect(0, 0, 20, 20);
      p.selectRect(10, 10, 20, 20, { mode: 'intersect' });
      out.push(p.getSelectionBounds());
      p.selectRect(0, 0, 20, 20);
      p.selectRect(50, 50, 10, 10, { mode: 'intersect' });
      out.push(p.hasSelection());
      p.selectRect(0, 0, 20, 20);
      p.selectRect(60, 60, 0, 0, { mode: 'replace' });
      out.push(p.hasSelection());
      return out;
    });
    expect(result).toEqual([
      { x: 0, y: 0, width: 50, height: 50 },
      { x: 0, y: 0, width: 10, height: 20 },
      { x: 10, y: 10, width: 10, height: 10 },
      false,
      false,
    ]);
  });

  test('キャンバスの外の部分は選択しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(-50, 70, 100, 100));
    expect(await bounds(page)).toEqual({ x: 0, y: 70, width: 50, height: 10 });
  });

  test('読み取り専用モードでも使える', async ({ page }) => {
    await setup(page, { width: 100, height: 80, readOnly: true });
    await page.evaluate(() => window.paint79.selectAll());
    expect(await hasSelection(page)).toBe(true);
  });

  test('引数の検証', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    const errors = await page.evaluate(() => {
      const p = window.paint79 as unknown as Record<string, (...args: unknown[]) => unknown>;
      const name = (fn: () => unknown) => {
        try {
          fn();
          return 'none';
        } catch (e) {
          return (e as Error).name;
        }
      };
      return [
        name(() => p.selectRect!('0', 0, 1, 1)),
        name(() => p.selectRect!(0, 0, NaN, 1)),
        name(() => p.selectRect!(0, 0, -1, 1)),
        name(() => p.selectRect!(0, 0, 1, 1, 'add')),
        name(() => p.selectRect!(0, 0, 1, 1, { mode: 'xor' })),
        name(() => p.selectLasso!('x')),
        name(() => p.selectLasso!([{ x: 1 }])),
        name(() => p.selectLasso!([{ x: 1, y: Infinity }])),
        name(() => p.selectLasso!([], { mode: 1 })),
      ];
    });
    expect(errors).toEqual([
      'TypeError',
      'RangeError',
      'RangeError',
      'TypeError',
      'RangeError',
      'TypeError',
      'TypeError',
      'RangeError',
      'TypeError',
    ]);
  });
});

test.describe('selectionchange', () => {
  test('選択範囲が変化したときに、hasSelection と bounds を通知する', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await recordEvents(page, ['selectionchange']);
    await page.evaluate(() => {
      window.paint79.selectRect(0, 0, 10, 10);
      // 結果が同じ選択範囲でも発生する
      window.paint79.selectRect(0, 0, 10, 10);
      window.paint79.deselect();
      // 選択範囲なしの状態で選択範囲なしにする操作では発生しない
      window.paint79.deselect();
      window.paint79.invertSelection();
    });
    expect(await events(page)).toEqual([
      {
        name: 'selectionchange',
        event: { hasSelection: true, bounds: { x: 0, y: 0, width: 10, height: 10 } },
      },
      {
        name: 'selectionchange',
        event: { hasSelection: true, bounds: { x: 0, y: 0, width: 10, height: 10 } },
      },
      { name: 'selectionchange', event: { hasSelection: false, bounds: null } },
    ]);
  });

  test('選択範囲の変更は、履歴にも change にも影響しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await recordEvents(page, ['change', 'historychange']);
    await page.evaluate(() => {
      window.paint79.selectAll();
      window.paint79.invertSelection();
    });
    expect(await events(page)).toEqual([]);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });
});

test.describe('履歴・保存との関係', () => {
  test('履歴に記録される操作をアンドゥ・リドゥすると、その時点の選択範囲に戻る', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80 });
    const result = await page.evaluate(() => {
      const p = window.paint79;
      p.selectRect(0, 0, 10, 10);
      p.addLayer();
      p.selectRect(20, 20, 10, 10);
      p.undo();
      const afterUndo = p.getSelectionBounds();
      p.selectRect(50, 50, 5, 5);
      p.redo();
      return [afterUndo, p.getSelectionBounds()];
    });
    expect(result).toEqual([
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 0, y: 0, width: 10, height: 10 },
    ]);
  });

  test('resize() は選択を解除し、アンドゥすると元の選択範囲に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 10, 10));
    await recordEvents(page, ['selectionchange']);
    await page.evaluate(() => window.paint79.resize(50, 50));
    expect(await hasSelection(page)).toBe(false);
    await page.evaluate(() => window.paint79.undo());
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 10, height: 10 });
    expect((await events(page)).map((e) => e.event)).toEqual([
      { hasSelection: false, bounds: null },
      { hasSelection: true, bounds: { x: 0, y: 0, width: 10, height: 10 } },
    ]);
  });

  test('open() は選択を解除する(選択範囲はファイルに保存しない)', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 10, 10));
    await recordEvents(page, ['selectionchange']);
    await page.evaluate(async () => {
      const blob = await window.paint79.exportPNG();
      await window.paint79.open(blob);
    });
    expect(await hasSelection(page)).toBe(false);
    expect((await events(page)).map((e) => e.event)).toEqual([
      { hasSelection: false, bounds: null },
    ]);
  });
});

test.describe('選択範囲の表示', () => {
  test('canvas 要素の直後に、canvas 要素と同じ位置・大きさで重なる要素を生成する', async ({
    page,
  }) => {
    await setup(page, { width: 200, height: 100 });
    const o = await overlay(page);
    expect(o).not.toBeNull();
    expect(o!.tag).toBe('svg');
    expect(o!.rect).toEqual(o!.canvas);
    expect(o!.pointerEvents).toBe('none');
    expect(o!.visible).toBe(false);
  });

  test('選択範囲がある間だけ、枠を表示する', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    await page.evaluate(() => window.paint79.selectRect(10, 10, 50, 50));
    expect((await overlay(page))!.visible).toBe(true);
    await page.evaluate(() => window.paint79.deselect());
    expect((await overlay(page))!.visible).toBe(false);
  });

  test('キャンバスサイズを変えても canvas 要素に重なる', async ({ page }) => {
    await setup(page, { width: 200, height: 100 });
    await page.evaluate(() => window.paint79.resize(120, 160));
    const o = await overlay(page);
    expect(o!.rect).toEqual(o!.canvas);
  });

  test('pixelRatio で縮小表示しても canvas 要素に重なる', async ({ page }) => {
    await setup(page, { width: 200, height: 100, pixelRatio: 2 });
    const o = await overlay(page);
    expect(o!.rect).toEqual(o!.canvas);
  });

  test('枠は完成イメージに含まれない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: '#ffffff' });
    await page.evaluate(() => window.paint79.selectRect(10, 10, 20, 20));
    const px = await page.evaluate(() => {
      const d = window.paint79.getCanvas().getContext('2d')!.getImageData(10, 10, 1, 1).data;
      return Array.from(d);
    });
    expect(px).toEqual([255, 255, 255, 255]);
  });

  test('destroy() で枠の要素も取り除く', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    const count = await page.evaluate(() => {
      window.paint79.destroy();
      return document.getElementById('paint-area')!.children.length;
    });
    expect(count).toBe(0);
  });
});
