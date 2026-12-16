// 選択範囲の中の画素の移動(docs/specs/selection.md の「移動」「浮いた状態」)
import { expect, test, type Page } from '@playwright/test';
import {
  BLACK,
  blobPixel,
  events,
  expectColor,
  pixel,
  recordEvents,
  setup,
  TRANSPARENT,
} from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';
import { bounds, hasSelection } from './helpers/region';

// タッチ入力を含むテストがあるため、タッチ対応のコンテキストで実行する(AGENTS.md)
test.use({ hasTouch: true });

const RED: [number, number, number, number] = [255, 0, 0, 255];
const BLUE: [number, number, number, number] = [0, 0, 255, 255];

/** アクティブレイヤーの矩形を塗る(アンチエイリアスのない領域を作るため) */
async function fillRects(page: Page, rects: [number, number, number, number, string][]) {
  await page.evaluate(async (rects) => {
    const p = window.paint79;
    const { width, height } = p.getSize();
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d')!;
    for (const [x, y, w, h, color] of rects) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
    p.clearHistory();
  }, rects);
}

/** 移動ツールで (x0, y0) から (x1, y1) までドラッグする */
async function drag(page: Page, from: [number, number], to: [number, number], options = {}) {
  await drawStroke(page, [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], to], options);
}

const canUndo = (page: Page) => page.evaluate(() => window.paint79.canUndo());

test.describe('移動ツール', () => {
  test('選択範囲の中の画素と選択範囲を動かし、元の場所は透明にする', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await recordEvents(page, ['change', 'selectionchange', 'strokestart', 'strokeend']);
    await drag(page, [15, 15], [45.4, 24.6]);
    expectColor(await pixel(page, 40, 20), RED, 0);
    expectColor(await pixel(page, 49, 29), RED, 0);
    expectColor(await pixel(page, 15, 15), TRANSPARENT, 0);
    expect(await bounds(page)).toEqual({ x: 40, y: 20, width: 10, height: 10 });
    // 離したときに change と selectionchange が 1 回ずつ
    expect((await events(page)).map((e) => e.name).sort()).toEqual(['change', 'selectionchange']);
    expect(await canUndo(page)).toBe(true);
    await page.evaluate(() => window.paint79.undo());
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 25), TRANSPARENT, 0);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 10 });
  });

  test('選択範囲がない場合は、レイヤー全体を動かす', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [
      [0, 0, 10, 10, '#ff0000'],
      [90, 70, 10, 10, '#0000ff'],
    ]);
    await drag(page, [50, 50], [55, 53]);
    expectColor(await pixel(page, 5, 3), RED, 0);
    expectColor(await pixel(page, 2, 1), TRANSPARENT, 0);
    expect(await hasSelection(page)).toBe(false);
  });

  test('Alt を押して始めると、元の場所に画素を残す(複製)', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { altKey: true });
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), RED, 0);
  });

  test('Shift を押している間は、移動量が大きい方向だけに動かす', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 22], { shiftKey: true });
    expect(await bounds(page)).toEqual({ x: 40, y: 10, width: 10, height: 10 });
  });

  test('動かさずに離した場合は、何も変更せず、履歴にも記録しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await recordEvents(page, ['change', 'selectionchange']);
    await drag(page, [15, 15], [15.3, 14.8]);
    expect(await events(page)).toEqual([]);
    expect(await canUndo(page)).toBe(false);
  });

  test('読み取り専用モード、ロック・非表示のレイヤーでは移動しない', async ({ page }) => {
    for (const props of [{ readOnly: true }, { locked: true }, { visible: false }]) {
      await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
      await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
      await page.evaluate((props) => {
        const p = window.paint79;
        if ('readOnly' in props) p.setReadOnly(true);
        else p.setLayerProperties(p.getActiveLayerId(), props);
        p.selectRect(10, 10, 10, 10);
      }, props);
      await drag(page, [15, 15], [45, 15]);
      expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 10 });
      // レイヤーの属性の変更は履歴に残るが、移動は記録されない
      expect(await canUndo(page)).toBe(!('readOnly' in props));
    }
  });

  test('pointercancel・cancelStroke() で取り消すと、動かす前に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { pointerType: 'touch', cancel: true });
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
    await drag(page, [15, 15], [45, 15], { keepDown: true });
    expectColor(await pixel(page, 45, 15), RED, 0);
    expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(true);
    await sendPointer(page, 'pointerup', [45, 15]);
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 10 });
    expect(await canUndo(page)).toBe(false);
  });

  test('書き出しとコピーには、移動中の(まだ離していない)操作の結果を含めない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { keepDown: true });
    expectColor(await blobPixel(page, 'window.paint79.toBlob()', 15, 15), RED, 0);
    expectColor(await blobPixel(page, 'window.paint79.copy({ merged: true })', 5, 5), RED, 0);
    // 画面には移動中の結果を表示する
    expectColor(await pixel(page, 45, 15), RED, 0);
  });

  test('移動中に別のレイヤーをアクティブにすると、移動を取り消す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { keepDown: true });
    await page.evaluate(() => window.paint79.setActiveLayer(window.paint79.addLayer()));
    await sendPointer(page, 'pointerup', [45, 15]);
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
  });
});

test.describe('浮いた状態', () => {
  test('キャンバスの外に出た画素は、動かし直すと元に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [0, 15]);
    // x が -5〜4 に動き、半分がキャンバスの外
    expect(await bounds(page)).toEqual({ x: 0, y: 10, width: 5, height: 10 });
    await drag(page, [2, 15], [52, 15]);
    expectColor(await pixel(page, 45, 15), RED, 0);
    expectColor(await pixel(page, 54, 15), RED, 0);
  });

  test('重なって隠れた下の画素は、動かした画素をどかすと元に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [
      [10, 10, 10, 10, '#ff0000'],
      [40, 10, 10, 10, '#0000ff'],
    ]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15]);
    expectColor(await pixel(page, 45, 15), RED, 0);
    await drag(page, [45, 15], [45, 45]);
    expectColor(await pixel(page, 45, 15), BLUE, 0);
    expectColor(await pixel(page, 45, 45), RED, 0);
  });

  test('選択範囲を変更すると浮いた状態は終わり、外に出た画素は失われる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [0, 15]);
    await page.evaluate(() => window.paint79.selectRect(0, 10, 5, 10));
    await drag(page, [2, 15], [52, 15]);
    expectColor(await pixel(page, 50, 15), RED, 0);
    expectColor(await pixel(page, 56, 15), TRANSPARENT, 0);
  });

  test('ストロークを描くと浮いた状態は終わる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [
      [10, 10, 10, 10, '#ff0000'],
      [40, 10, 10, 10, '#0000ff'],
    ]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15]);
    await page.evaluate(() => window.paint79.setTool('pen'));
    await drawStroke(page, [
      [45, 60],
      [46, 60],
    ]);
    await page.evaluate(() => window.paint79.setTool('move'));
    await drag(page, [45, 15], [45, 45]);
    // 下の青は失われている
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
  });

  test('アンドゥ・リドゥで、浮いた状態だった時点に戻る', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [0, 15]);
    await drag(page, [2, 15], [52, 15]);
    await page.evaluate(() => window.paint79.undo());
    expect(await bounds(page)).toEqual({ x: 0, y: 10, width: 5, height: 10 });
    // 浮いた状態に戻ったため、もう一度動かすと外に出ていた画素も戻る
    await drag(page, [2, 15], [52, 15]);
    expectColor(await pixel(page, 54, 15), RED, 0);
    await page.evaluate(() => {
      window.paint79.undo();
      window.paint79.undo();
    });
    expectColor(await pixel(page, 15, 15), RED, 0);
    await page.evaluate(() => {
      window.paint79.redo();
      window.paint79.redo();
    });
    expectColor(await pixel(page, 54, 15), RED, 0);
  });

  test('選択範囲がすべてキャンバスの外にある場合', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    const r = await page.evaluate(async () => {
      const p = window.paint79;
      p.selectRect(10, 10, 10, 10);
      p.moveSelectedPixels(200, 0);
      const error = await p.copy().then(
        () => 'none',
        (e: Error) => e.name,
      );
      const cutError = await p.cut().then(
        () => 'none',
        (e: Error) => e.name,
      );
      return {
        has: p.hasSelection(),
        bounds: p.getSelectionBounds(),
        error,
        cutError,
        erased: p.eraseSelection(),
      };
    });
    expect(r).toEqual({
      has: true,
      bounds: null,
      error: 'Error',
      cutError: 'Error',
      erased: false,
    });
    await page.evaluate(() => window.paint79.moveSelectedPixels(-200, 0));
    expectColor(await pixel(page, 15, 15), RED, 0);
  });

  test('paste() で貼り付けた画像は、キャンバスの外の部分も、移動すると表示される', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 10;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, 40, 10);
      await window.paint79.paste(await createImageBitmap(c), { x: -30, y: 0 });
      window.paint79.moveSelectedPixels(30, 0);
    });
    expectColor(await pixel(page, 0, 5), RED, 0);
    expectColor(await pixel(page, 39, 5), RED, 0);
  });
});

test.describe('moveSelectedPixels()', () => {
  test('ポインター操作と同じ規則で動かし、1 回の呼び出しが 1 つの履歴になる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await recordEvents(page, ['change']);
    await page.evaluate(() => {
      const p = window.paint79;
      p.selectRect(10, 10, 10, 10);
      p.moveSelectedPixels(5, 0);
      p.moveSelectedPixels(5, 0);
      p.undo();
    });
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 25, 15), TRANSPARENT, 0);
    expect(await bounds(page)).toEqual({ x: 15, y: 10, width: 10, height: 10 });
    expect((await events(page)).length).toBe(3);
  });

  test('dx と dy がどちらも 0 の場合は何もしない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await recordEvents(page, ['change', 'selectionchange']);
    await page.evaluate(() => window.paint79.moveSelectedPixels(0, 0));
    expect(await events(page)).toEqual([]);
    expect(await canUndo(page)).toBe(false);
  });

  test('ロックされたレイヤーにも適用する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { locked: true });
      p.moveSelectedPixels(30, 0);
    });
    expectColor(await pixel(page, 45, 15), RED, 0);
  });

  test('引数の検証', async ({ page }) => {
    await setup(page, { width: 100, height: 80 });
    const names = await page.evaluate(() => {
      const name = (fn: () => void) => {
        try {
          fn();
          return 'none';
        } catch (e) {
          return (e as Error).name;
        }
      };
      return [
        name(() => window.paint79.moveSelectedPixels('1' as never, 0)),
        name(() => window.paint79.moveSelectedPixels(0.5, 0)),
        name(() => window.paint79.moveSelectedPixels(0, NaN)),
      ];
    });
    expect(names).toEqual(['TypeError', 'RangeError', 'RangeError']);
  });

  test('選択範囲の移動の後のストロークは、動かした選択範囲で制限する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null });
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLineWidth(10);
      p.selectRect(0, 0, 20, 80);
      p.moveSelectedPixels(50, 0);
    });
    await drawStroke(page, [
      [5, 40],
      [95, 40],
    ]);
    expectColor(await pixel(page, 10, 40), TRANSPARENT, 0);
    expectColor(await pixel(page, 60, 40), BLACK);
    expectColor(await pixel(page, 75, 40), TRANSPARENT, 0);
  });
});

test.describe('移動の操作中の API と浮いた状態(レビューで見つかった抜け)', () => {
  /** 黒で塗った w × h の画像の Blob */
  const image = (page: Page) =>
    page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      c.getContext('2d')!.fillRect(0, 0, 4, 4);
      return URL.createObjectURL(await new Promise<Blob>((r) => c.toBlob((b) => r(b!))));
    });

  test('移動の操作中に paste() を呼ぶと、画像を読み込む前に移動を取り消す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    const url = await image(page);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { keepDown: true });
    // paste() を呼んだ時点(画像を読み込む前)で、移動は取り消されている
    const alpha = await page.evaluate((url) => {
      (window as unknown as { __p: Promise<string> }).__p = window.paint79.paste(url, {
        x: 80,
        y: 60,
      });
      const ctx = window.paint79.getCanvas().getContext('2d')!;
      return ctx.getImageData(45, 15, 1, 1).data[3];
    }, url);
    expect(alpha).toBe(0);
    await sendPointer(page, 'pointerup', [45, 15]);
    await page.evaluate(() => (window as unknown as { __p: Promise<string> }).__p);
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
    await page.evaluate(() => window.paint79.undo());
    expect(await canUndo(page)).toBe(false);
  });

  test('移動の操作中に undo() を呼ぶと、移動を取り消す', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15], { keepDown: true });
    await page.evaluate(() => window.paint79.undo());
    await sendPointer(page, 'pointerup', [45, 15]);
    expectColor(await pixel(page, 15, 15), RED, 0);
    expectColor(await pixel(page, 45, 15), TRANSPARENT, 0);
    expect(await canUndo(page)).toBe(false);
  });

  test('アクティブレイヤーを切り替えると浮いた状態は終わる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [0, 15]);
    await page.evaluate(() => {
      const p = window.paint79;
      const id = p.getActiveLayerId();
      p.setActiveLayer(p.addLayer());
      p.setActiveLayer(id);
    });
    await drag(page, [2, 15], [52, 15]);
    // キャンバスの外に出ていた画素は失われている
    expectColor(await pixel(page, 50, 15), RED, 0);
    expectColor(await pixel(page, 56, 15), TRANSPARENT, 0);
  });

  test('浮いた状態から Alt を押して動かすと、今の位置に画素を残して複製する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'move' });
    await fillRects(page, [[10, 10, 10, 10, '#ff0000']]);
    await page.evaluate(() => window.paint79.selectRect(10, 10, 10, 10));
    await drag(page, [15, 15], [45, 15]);
    await drag(page, [45, 15], [45, 45], { altKey: true });
    expectColor(await pixel(page, 15, 15), TRANSPARENT, 0);
    expectColor(await pixel(page, 45, 15), RED, 0);
    expectColor(await pixel(page, 45, 45), RED, 0);
  });

  test('ストロークの描画中に paste() が終わった場合、ストロークのアンドゥでは選択範囲を変えない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'pen' });
    const url = await image(page);
    await drawStroke(
      page,
      [
        [10, 60],
        [30, 60],
      ],
      { keepDown: true },
    );
    const pasted = await page.evaluate((url) => window.paint79.paste(url, { x: 50, y: 10 }), url);
    await sendPointer(page, 'pointerup', [30, 60]);
    await page.evaluate(() => window.paint79.undo());
    // ストロークは選択範囲を変えないため、貼り付けた画像の選択範囲のまま
    expect(await bounds(page)).toEqual({ x: 50, y: 10, width: 4, height: 4 });
    expect(await page.evaluate(() => window.paint79.getActiveLayerId())).toBe(pasted);
  });

  test('ストロークの描画中に選択範囲だけを変えた場合、ストロークのアンドゥでは描き始める前の選択範囲に戻す', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, background: null, tool: 'pen' });
    await page.evaluate(() => window.paint79.selectRect(0, 40, 60, 40));
    await drawStroke(
      page,
      [
        [10, 60],
        [30, 60],
      ],
      { keepDown: true },
    );
    // 選択範囲の変更は履歴に記録されないため、ストロークの「操作の前」は描き始めた時点の選択範囲
    await page.evaluate(() => window.paint79.deselect());
    await sendPointer(page, 'pointerup', [30, 60]);
    await page.evaluate(() => window.paint79.undo());
    expect(await bounds(page)).toEqual({ x: 0, y: 40, width: 60, height: 40 });
  });
});
