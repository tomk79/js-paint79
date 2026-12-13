// スポイト(docs/specs/api.md の「スポイト」)
import { expect, test, type Page } from '@playwright/test';
import { events, expectColor, pixel, recordEvents, setup } from './helpers/paint';
import { drawStroke, sendPointer } from './helpers/pointer';

// タッチ入力を含むテストがあるため、タッチ対応のコンテキストで実行する(AGENTS.md)
test.use({ hasTouch: true });

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

/**
 * 矩形を塗った画像を、新しいレイヤーとして読み込む(アンチエイリアスのない、正確な色の領域を作るため)。
 * 追加したレイヤーの ID を返す
 */
async function addFilledLayer(page: Page, rects: Rect[]): Promise<string> {
  return page.evaluate(async (rects) => {
    const { width, height } = window.paint79.getSize();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    for (const r of rects) {
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x, r.y, r.width, r.height);
    }
    return window.paint79.loadImage(await createImageBitmap(canvas));
  }, rects);
}

const color = (page: Page) => page.evaluate(() => window.paint79.getColor());

test.describe('スポイト', () => {
  test('押した位置の完成イメージの色を、#rrggbb 形式で描画色にする', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699' });
    // 色はアクティブレイヤーではなく、すべてのレイヤーと背景色を合成した完成イメージから読み取る
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: 'rgb(200, 100, 50)' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));

    await drawStroke(page, [[25, 50]]);
    expect(await color(page)).toBe('#c86432');

    await drawStroke(page, [[75, 50]]);
    expect(await color(page)).toBe('#336699');
  });

  test('実際のマウス操作(page.mouse)でも読み取れる', async ({ page }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    const box = (await page.locator('#paint-area canvas').boundingBox())!;
    await page.mouse.move(box.x + 25, box.y + 50);
    await page.mouse.down();
    expect(await color(page)).toBe('#ff0000');
    await page.mouse.move(box.x + 75, box.y + 50, { steps: 5 });
    await page.mouse.up();
    expect(await color(page)).toBe('#0000ff');
  });

  test('描画色が変わると toolchange が発生する。ストロークは描かず、履歴にも記録しない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100, background: '#336699' });
    await page.evaluate(() => {
      window.paint79.setTool('eyedropper');
      window.paint79.clearHistory();
    });
    await recordEvents(page, ['toolchange', 'strokestart', 'strokeend', 'change', 'historychange']);
    await drawStroke(page, [
      [20, 50],
      [80, 50],
    ]);
    expect(await events(page)).toEqual([
      { name: 'toolchange', event: { tool: 'eyedropper', color: '#336699', lineWidth: 4 } },
    ]);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
    // 線は描かれていない
    expectColor(await pixel(page, 50, 50), [0x33, 0x66, 0x99, 255]);
  });

  test('色を拾った後も、ツールはスポイトのまま', async ({ page }) => {
    await setup(page, { width: 100, height: 100 });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]]);
    expect(await page.evaluate(() => window.paint79.getTool())).toBe('eyedropper');
  });

  test('ドラッグすると、移動した位置の色を続けて読み取る。離した時点の色が残る', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 50]], { keepDown: true });
    expect(await color(page)).toBe('#ff0000');
    await sendPointer(page, 'pointermove', [75, 50]);
    expect(await color(page)).toBe('#0000ff');
    await sendPointer(page, 'pointerup', [75, 50]);
    expect(await color(page)).toBe('#0000ff');
    // 離した後のホバーでは読み取らない
    await sendPointer(page, 'pointermove', [25, 50], { buttons: 0 });
    expect(await color(page)).toBe('#0000ff');
  });

  test('完全に透明なピクセルと、キャンバスの外の位置では描画色を変更しない', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: null, color: '#123456' });
    await addFilledLayer(page, [{ x: 0, y: 0, width: 50, height: 100, color: '#ff0000' }]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[75, 50]]);
    expect(await color(page)).toBe('#123456');

    await drawStroke(page, [[25, 50]], { keepDown: true });
    expect(await color(page)).toBe('#ff0000');
    await sendPointer(page, 'pointermove', [-10, 50]);
    expect(await color(page)).toBe('#ff0000');
    await sendPointer(page, 'pointerup', [-10, 50]);
  });

  test('半透明のピクセルでは、透明度を除いた色にする', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: null });
    const id = await addFilledLayer(page, [
      { x: 0, y: 0, width: 100, height: 100, color: '#ff0000' },
    ]);
    await page.evaluate((id) => {
      window.paint79.setLayerProperties(id, { opacity: 0.5 });
      window.paint79.setTool('eyedropper');
    }, id);
    await drawStroke(page, [[50, 50]]);
    expect(await color(page)).toBe('#ff0000');
  });

  test('読み取り専用モードや、ロック・非表示のアクティブレイヤーでも使える', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699', readOnly: true });
    await page.evaluate(() => {
      const p = window.paint79;
      p.setLayerProperties(p.getActiveLayerId(), { locked: true, visible: false });
      p.setTool('eyedropper');
    });
    await drawStroke(page, [[50, 50]]);
    expect(await color(page)).toBe('#336699');
  });

  test('pointerTypes に含まれないポインターでは読み取らない', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699', pointerTypes: ['pen'] });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { pointerType: 'touch' });
    expect(await color(page)).toBe('#000000');
    await drawStroke(page, [[50, 50]], { pointerType: 'pen' });
    expect(await color(page)).toBe('#336699');
  });

  test('マウスは主ボタンでのみ読み取る', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699' });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { button: 2 });
    expect(await color(page)).toBe('#000000');
  });

  test('pointercancel を受けたら、描画色を操作を始める前の色に戻す', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699', color: 'red' });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await recordEvents(page, ['toolchange']);
    await drawStroke(page, [[50, 50]], { cancel: true });
    expect(await color(page)).toBe('red');
    expect(await events(page)).toEqual([
      { name: 'toolchange', event: { tool: 'eyedropper', color: '#336699', lineWidth: 4 } },
      { name: 'toolchange', event: { tool: 'eyedropper', color: 'red', lineWidth: 4 } },
    ]);
  });

  test('cancelStroke() はスポイトの操作を取り消して true を返す', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699', color: 'red' });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { keepDown: true });
    expect(await color(page)).toBe('#336699');
    expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(true);
    expect(await color(page)).toBe('red');
    // 取り消した後のポインターの移動では読み取らない
    await sendPointer(page, 'pointermove', [60, 50]);
    expect(await color(page)).toBe('red');
    expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(false);
  });

  test('操作中は、ほかのポインターを無視する', async ({ page }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 50]], { pointerType: 'touch', pointerId: 5, keepDown: true });
    await drawStroke(page, [[75, 50]], { pointerType: 'touch', pointerId: 6 });
    expect(await color(page)).toBe('#ff0000');
  });

  test('パームリジェクション: タッチの操作中にペンが押されたら、タッチを取り消してペンで読み取る', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100, palmRejection: true, color: '#123456' });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await recordEvents(page, ['toolchange']);
    await drawStroke(page, [[25, 50]], { pointerType: 'touch', pointerId: 5, keepDown: true });
    await drawStroke(page, [[75, 50]], { pointerType: 'pen', pointerId: 6, keepDown: true });
    expect(await color(page)).toBe('#0000ff');
    // タッチの操作は取り消され、描画色はいったん元の色に戻ってから、ペンで読み取った色になる
    expect((await events(page)).map((e) => (e.event as { color: string }).color)).toEqual([
      '#ff0000',
      '#123456',
      '#0000ff',
    ]);
    // 取り消したタッチのその後の移動は無視する
    await sendPointer(page, 'pointermove', [25, 50], { pointerType: 'touch', pointerId: 5 });
    expect(await color(page)).toBe('#0000ff');
  });

  test('操作中に setTool() でツールを変えても、離すまではスポイトの操作が続く', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 50]], { keepDown: true });
    await page.evaluate(() => window.paint79.setTool('pen'));
    await sendPointer(page, 'pointermove', [75, 50]);
    await sendPointer(page, 'pointerup', [75, 50]);
    expect(await color(page)).toBe('#0000ff');
    // 線は描かれていない
    expectColor(await pixel(page, 60, 50), [0, 0, 255, 255]);
  });

  test('pointerup の取りこぼし(同じ ID の pointerdown)は、離したものとして扱う', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100 });
    // ペンのストロークは、この下のアクティブレイヤーに描かれるため、上半分は塗らない
    await addFilledLayer(page, [{ x: 0, y: 50, width: 100, height: 50, color: '#ff0000' }]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 75]], { keepDown: true });
    await page.evaluate(() => window.paint79.setTool('pen'));
    // 同じ ID の pointerdown で操作を終え、新しい操作(ペンのストローク)を始める
    await drawStroke(page, [
      [60, 20],
      [90, 20],
    ]);
    expect(await color(page)).toBe('#ff0000');
    expectColor(await pixel(page, 75, 20), [255, 0, 0, 255]);
  });

  test('pointerup の取りこぼし(ボタンがすべて離されているマウスの移動)は、離したものとして扱い、その位置は読み取らない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 50]], { keepDown: true });
    await sendPointer(page, 'pointermove', [75, 50], { buttons: 0 });
    expect(await color(page)).toBe('#ff0000');
    await sendPointer(page, 'pointermove', [75, 50], { buttons: 1 });
    expect(await color(page)).toBe('#ff0000');
  });

  test('lostpointercapture を受けたら、離したものとして扱う', async ({ page }) => {
    await setup(page, { width: 100, height: 100 });
    await addFilledLayer(page, [
      { x: 0, y: 0, width: 50, height: 100, color: '#ff0000' },
      { x: 50, y: 0, width: 50, height: 100, color: '#0000ff' },
    ]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[25, 50]], { keepDown: true });
    await page.evaluate(() =>
      window.paint79
        .getCanvas()
        .dispatchEvent(
          new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse' }),
        ),
    );
    await sendPointer(page, 'pointermove', [75, 50]);
    expect(await color(page)).toBe('#ff0000');
  });

  test('ストロークの描画中にスポイトへ切り替えても、別のポインターでは読み取らない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100, background: '#336699' });
    await drawStroke(page, [[10, 10]], { pointerType: 'touch', pointerId: 5, keepDown: true });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { pointerType: 'touch', pointerId: 6 });
    expect(await color(page)).toBe('#000000');
  });

  test('スポイトの操作中にペンへ切り替えても、別のポインターではストロークを描かない', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100, lineWidth: 6 });
    // 拾う色(赤)を、ストロークを描く位置の背景(白)と異なる色にする
    await addFilledLayer(page, [{ x: 0, y: 0, width: 50, height: 50, color: '#ff0000' }]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[10, 10]], { pointerType: 'touch', pointerId: 5, keepDown: true });
    expect(await color(page)).toBe('#ff0000');
    await page.evaluate(() => window.paint79.setTool('pen'));
    await drawStroke(
      page,
      [
        [60, 80],
        [95, 80],
      ],
      { pointerType: 'touch', pointerId: 6 },
    );
    expectColor(await pixel(page, 80, 80), [255, 255, 255, 255]);
  });

  test('open() で読み込んだ後は、読み込んだ画像から色を読み取る', async ({ page }) => {
    await setup(page, { width: 100, height: 100 });
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { keepDown: true });
    expect(await color(page)).toBe('#ffffff');
    await page.evaluate(async () => {
      const c = document.createElement('canvas');
      c.width = 100;
      c.height = 100;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(0, 0, 100, 100);
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!)));
      await window.paint79.open(blob);
    });
    await sendPointer(page, 'pointermove', [60, 50]);
    expect(await color(page)).toBe('#00ff00');
  });

  test('undo() 等の API の呼び出しでは取り消されない', async ({ page }) => {
    await setup(page, { width: 100, height: 100, background: '#336699' });
    await addFilledLayer(page, [{ x: 0, y: 0, width: 100, height: 100, color: '#ff0000' }]);
    await page.evaluate(() => window.paint79.setTool('eyedropper'));
    await drawStroke(page, [[50, 50]], { keepDown: true });
    expect(await color(page)).toBe('#ff0000');
    // レイヤーの追加を取り消すと、背景色が見える
    await page.evaluate(() => window.paint79.undo());
    await sendPointer(page, 'pointermove', [60, 50]);
    expect(await color(page)).toBe('#336699');
    await sendPointer(page, 'pointerup', [60, 50]);
  });
});
