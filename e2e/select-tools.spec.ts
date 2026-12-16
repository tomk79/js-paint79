// 選択ツール(矩形選択・投げ縄)のポインター操作(docs/specs/selection.md の「選択ツール」「操作中の扱い」)
import { expect, test } from '@playwright/test';
import { events, expectColor, pixel, recordEvents, setup, TRANSPARENT } from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';
import { bounds, hasSelection, overlay } from './helpers/region';

// タッチ入力を含むテストがあるため、タッチ対応のコンテキストで実行する(AGENTS.md)
test.use({ hasTouch: true });

test.describe('矩形選択', () => {
  test('押した位置と離した位置を対角とする矩形を選択する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(page, [
      [30, 25],
      [20, 22],
      [10, 15],
    ]);
    expect(await bounds(page)).toEqual({ x: 10, y: 15, width: 20, height: 10 });
  });

  test('動かさずに離すと、選択を解除する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await page.evaluate(() => window.paint79.selectAll());
    await drawStroke(page, [[40, 40]]);
    expect(await hasSelection(page)).toBe(false);
  });

  test('Shift で追加、Alt で削除、Shift + Alt で共通部分', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    const select = async (from: [number, number], to: [number, number], mods = {}) =>
      drawStroke(page, [from, to], mods);
    await select([0, 0], [20, 20]);
    await select([40, 40], [50, 50], { shiftKey: true });
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 50, height: 50 });
    await select([0, 0], [20, 20]);
    await select([10, 0], [30, 20], { altKey: true });
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 10, height: 20 });
    await select([0, 0], [20, 20]);
    await select([10, 10], [30, 30], { shiftKey: true, altKey: true });
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 10 });
  });

  test('合成モードは、押した時点の修飾キーで決まる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(page, [
      [0, 0],
      [20, 20],
    ]);
    // 押した時点では修飾キーなし(置き換え)、離す時点で Shift
    await sendPointer(page, 'pointerdown', [40, 40]);
    await sendPointer(page, 'pointermove', [50, 50], { shiftKey: true });
    await sendPointer(page, 'pointerup', [50, 50], { shiftKey: true });
    expect(await bounds(page)).toEqual({ x: 40, y: 40, width: 10, height: 10 });
  });

  test('操作中は作っている矩形の線を表示し、離すまで選択範囲を変更しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await recordEvents(page, ['selectionchange']);
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    expect((await overlay(page))!.visible).toBe(true);
    expect(await hasSelection(page)).toBe(false);
    expect(await events(page)).toEqual([]);
    await sendPointer(page, 'pointerup', [40, 40]);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 30, height: 30 });
    expect((await events(page)).length).toBe(1);
  });

  test('実際のマウス操作で選択できる', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    const box = (await page.locator('#paint-area canvas').boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + 30, box.y + 20, { steps: 3 });
    await page.mouse.up();
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 20, height: 10 });
  });
});

test.describe('投げ縄', () => {
  test('動かした軌跡を閉じた多角形を選択する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'lasso' });
    await drawStroke(page, [
      [10, 10],
      [50, 10],
      [50, 40],
      [10, 40],
    ]);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 40, height: 30 });
  });

  test('点が 3 つ未満なら、選択を解除する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'lasso' });
    await page.evaluate(() => window.paint79.selectAll());
    await drawStroke(page, [
      [10, 10],
      [50, 10],
    ]);
    expect(await hasSelection(page)).toBe(false);
  });
});

test.describe('選択ツールの共通の振る舞い', () => {
  test('ストロークを描かず、strokestart・strokeend・change は発生しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee', background: null });
    await recordEvents(page, ['strokestart', 'strokeend', 'change']);
    await drawStroke(page, [
      [10, 10],
      [40, 40],
    ]);
    expect(await events(page)).toEqual([]);
    expectColor(await pixel(page, 25, 25), TRANSPARENT, 0);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  });

  test('読み取り専用モード、ロック・非表示のレイヤーでも使える', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'lasso', readOnly: true });
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { locked: true, visible: false });
    });
    await drawStroke(page, [
      [10, 10],
      [50, 10],
      [50, 40],
    ]);
    expect(await hasSelection(page)).toBe(true);
  });

  test('pointerTypes に含まれないポインターでは操作しない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee', pointerTypes: ['pen'] });
    await drawStroke(page, [
      [10, 10],
      [40, 40],
    ]);
    expect(await hasSelection(page)).toBe(false);
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { pointerType: 'pen' },
    );
    expect(await hasSelection(page)).toBe(true);
  });

  test('pointercancel で取り消すと、選択範囲は変わらない', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await page.evaluate(() => window.paint79.selectRect(0, 0, 5, 5));
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { pointerType: 'touch', cancel: true },
    );
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 5, height: 5 });
    expect((await overlay(page))!.visible).toBe(true);
  });

  test('cancelStroke() で取り消せる。その後の移動・離す操作は無視する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(true);
    expect((await overlay(page))!.visible).toBe(false);
    await sendPointer(page, 'pointermove', [60, 60]);
    await sendPointer(page, 'pointerup', [60, 60]);
    expect(await hasSelection(page)).toBe(false);
    expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(false);
  });

  test('操作中に選択範囲の API を呼び出すと、操作を取り消してから処理する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    await page.evaluate(() => window.paint79.selectRect(0, 0, 5, 5));
    await sendPointer(page, 'pointerup', [40, 40]);
    expect(await bounds(page)).toEqual({ x: 0, y: 0, width: 5, height: 5 });
  });

  test('ボタンが離されたマウスの移動は、離したものとして確定する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    await sendPointer(page, 'pointermove', [60, 60], { buttons: 0 });
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 30, height: 30 });
  });

  test('操作中に別のポインターが押されても無視する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    await drawStroke(
      page,
      [
        [50, 50],
        [60, 60],
      ],
      { pointerType: 'touch' },
    );
    await sendPointer(page, 'pointerup', [40, 40]);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 30, height: 30 });
  });

  test('操作中のアンドゥは、操作を取り消してからアンドゥする', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [40, 40],
      ],
      { keepDown: true },
    );
    await page.evaluate(() => window.paint79.undo());
    await sendPointer(page, 'pointerup', [40, 40]);
    expect(await hasSelection(page)).toBe(false);
  });
});

test.describe('レビューで見つかった抜け', () => {
  test('画素の中心ちょうどを押して動かさずに離しても、選択を解除する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await page.evaluate(() => window.paint79.selectAll());
    await drawStroke(page, [[40.5, 40.5]]);
    expect(await hasSelection(page)).toBe(false);
  });

  test('lostpointercapture を受けたら、離したものとして選択を確定する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee' });
    await drawStroke(
      page,
      [
        [10, 10],
        [30, 20],
      ],
      { keepDown: true },
    );
    await page.evaluate(() =>
      window.paint79
        .getCanvas()
        .dispatchEvent(
          new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse' }),
        ),
    );
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 20, height: 10 });
    // 確定した後の移動は、選択範囲を変えない
    await sendPointer(page, 'pointermove', [60, 60]);
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 20, height: 10 });
  });

  test('パームリジェクション: タッチの選択の操作中にペンが押されたら、タッチを取り消してペンで選択する', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 80, tool: 'marquee', palmRejection: true });
    await drawStroke(
      page,
      [
        [5, 5],
        [90, 70],
      ],
      { pointerType: 'touch', pointerId: 5, keepDown: true },
    );
    await drawStroke(
      page,
      [
        [10, 10],
        [20, 30],
      ],
      { pointerType: 'pen', pointerId: 6 },
    );
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 20 });
    // 取り消したタッチのその後の操作は無視する
    await sendPointer(page, 'pointerup', [90, 70], { pointerType: 'touch', pointerId: 5 });
    expect(await bounds(page)).toEqual({ x: 10, y: 10, width: 10, height: 20 });
  });

  test('乾燥中の水彩は、選択範囲を変更する前に乾かして履歴に記録する', async ({ page }) => {
    await setup(page, { width: 100, height: 80, tool: 'watercolor', lineWidth: 10 });
    await drawStroke(page, [
      [10, 40],
      [90, 40],
    ]);
    expect(
      await page.evaluate(() => {
        window.paint79.selectRect(0, 0, 10, 10);
        return window.paint79.canUndo();
      }),
    ).toBe(true);
  });
});
