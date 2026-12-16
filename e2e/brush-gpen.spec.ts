// Gペン(docs/specs/brushes.md の「Gペン」)
import { expect, test, type Page } from '@playwright/test';
import {
  alphaLine,
  countOver,
  events,
  expectColor,
  pixel,
  recordEvents,
  setup,
} from './helpers/paint';
import { drawStroke, sendPointer, type Point, type StrokeOptions } from './helpers/pointer';

/** 横一直線のストローク(4 ピクセル間隔) */
function line(x0: number, x1: number, y: number, pressure?: number): Point[] {
  const pts: Point[] = [];
  for (let x = x0; x <= x1; x += 4) pts.push(pressure === undefined ? [x, y] : [x, y, pressure]);
  return pts;
}

/** x の位置で、線を縦に横切って測った太さ */
async function widthAt(page: Page, x: number, y = 100): Promise<number> {
  return countOver(await alphaLine(page, x, y - 40, x, y + 40));
}

async function setupGPen(page: Page, settings: Record<string, number> = {}) {
  await setup(page, {
    width: 300,
    height: 200,
    background: null,
    tool: 'gpen',
    lineWidth: 20,
    // 合成したイベントはほぼ同じ時刻に送出されるため、手ブレ補正は使わない
    brushSettings: { gpen: { smoothing: 0, ...settings } },
  });
}

const PEN: StrokeOptions = { pointerType: 'pen' };

test('書き始め(入り)と書き終わり(抜き)は、中ほどより細い', async ({ page }) => {
  await setupGPen(page);
  await drawStroke(page, line(20, 280, 100, 1), PEN);
  // 輪郭は各点の円の外接線なので、端から少し離れると後の点の円が張り出す。端の近くで測る
  const start = await widthAt(page, 22);
  const middle = await widthAt(page, 150);
  const end = await widthAt(page, 278);
  expect(middle).toBeGreaterThanOrEqual(18);
  expect(middle).toBeLessThanOrEqual(22);
  expect(start).toBeLessThan(10);
  expect(end).toBeLessThan(10);
});

test('点がまばらな線(2 点だけ)でも、中ほどは入り・抜きの影響を受けない太さで描く', async ({
  page,
}) => {
  await setupGPen(page);
  await drawStroke(
    page,
    [
      [20, 100, 1],
      [280, 100, 1],
    ],
    PEN,
  );
  const middle = await widthAt(page, 150);
  expect(middle).toBeGreaterThanOrEqual(18);
  expect(middle).toBeLessThanOrEqual(22);
  expect(await widthAt(page, 22)).toBeLessThan(10);
  expect(await widthAt(page, 278)).toBeLessThan(10);
});

test('入り・抜きより少し長いだけの短い線でも、中ほどを描く', async ({ page }) => {
  await setupGPen(page, { taperStart: 1, taperEnd: 1 });
  await drawStroke(
    page,
    [
      [50, 100, 1],
      [52, 100, 1],
    ],
    PEN,
  );
  expect(await widthAt(page, 51)).toBeGreaterThanOrEqual(16);
});

test('点を補う間隔より短い線でも、消えない', async ({ page }) => {
  await setupGPen(page, { taperStart: 1, taperEnd: 1 });
  await drawStroke(
    page,
    [
      [100, 100, 1],
      [100.5, 100, 1],
    ],
    PEN,
  );
  // 中点の太さは 20 × sin(π/8)^2 ≒ 2.9
  expect(await widthAt(page, 100)).toBeGreaterThanOrEqual(2);
});

test('離した位置の太さは、直前の点(動かさずに筆圧だけ変えた点を含む)の筆圧で決める', async ({
  page,
}) => {
  await setupGPen(page, { taperStart: 0, taperEnd: 0 });
  await drawStroke(
    page,
    [
      [20, 100, 0.2],
      [20, 100, 1],
    ],
    { ...PEN, keepDown: true },
  );
  await sendPointer(page, 'pointerup', [120, 100], PEN);
  expect(await widthAt(page, 118)).toBeGreaterThanOrEqual(17);
});

test('抜きは、ポインターを離したときに適用する', async ({ page }) => {
  await setupGPen(page);
  const pts = line(20, 280, 100, 1);
  await drawStroke(page, pts, { ...PEN, keepDown: true });
  expect(await widthAt(page, 278)).toBeGreaterThanOrEqual(18);
  await sendPointer(page, 'pointerup', pts[pts.length - 1]!, PEN);
  expect(await widthAt(page, 278)).toBeLessThan(10);
});

test('入り・抜きの長さが 0 なら、端まで同じ太さ', async ({ page }) => {
  await setupGPen(page, { taperStart: 0, taperEnd: 0 });
  await drawStroke(page, line(20, 280, 100, 1), PEN);
  expect(await widthAt(page, 22)).toBeGreaterThanOrEqual(18);
  expect(await widthAt(page, 278)).toBeGreaterThanOrEqual(18);
});

test('ペンの筆圧が強いほど太い(太さ = lineWidth × P^1.4)', async ({ page }) => {
  await setupGPen(page, { taperStart: 0, taperEnd: 0 });
  await drawStroke(page, line(20, 280, 50, 0.3), PEN);
  await drawStroke(page, line(20, 280, 150, 1), PEN);
  const thin = await widthAt(page, 150, 50);
  const thick = await widthAt(page, 150, 150);
  // 20 × 0.3^1.4 ≒ 3.7
  expect(thin).toBeGreaterThanOrEqual(2);
  expect(thin).toBeLessThanOrEqual(6);
  expect(thick).toBeGreaterThanOrEqual(18);
});

test('pressure が false の場合は、ペンでも速さから筆圧を推定する', async ({ page }) => {
  await setup(page, {
    width: 300,
    height: 200,
    background: null,
    tool: 'gpen',
    lineWidth: 20,
    pressure: false,
    brushSettings: { gpen: { smoothing: 0, taperStart: 0, taperEnd: 0 } },
  });
  // 筆圧 0.3 を渡しても、使わない(止まった状態に近い遅い動きなので太くなる)
  const slow: Point[] = [];
  for (let x = 20; x <= 200; x += 2) slow.push([x, 100, 0.3]);
  await drawStroke(page, slow, { ...PEN, interval: 16 });
  expect(await widthAt(page, 150)).toBeGreaterThanOrEqual(15);
});

test('マウスでは、速く動かすほど細い', async ({ page }) => {
  await setupGPen(page, { taperStart: 0, taperEnd: 0 });
  const slow: Point[] = [];
  for (let x = 20; x <= 200; x += 2) slow.push([x, 50]);
  const fast: Point[] = [];
  for (let x = 20; x <= 280; x += 30) fast.push([x, 150]);
  await drawStroke(page, slow, { interval: 16 });
  await drawStroke(page, fast, { interval: 16 });
  const slowWidth = await widthAt(page, 150, 50);
  const fastWidth = await widthAt(page, 170, 150);
  expect(slowWidth).toBeGreaterThanOrEqual(15);
  expect(fastWidth).toBeLessThan(slowWidth - 5);
});

test('1 本のストロークの中で線が重なっても、濃くならない', async ({ page }) => {
  await setupGPen(page, { opacity: 0.5 });
  await drawStroke(page, [...line(20, 200, 100, 1), ...line(20, 200, 100, 1).reverse()], PEN);
  const a = (await pixel(page, 120, 100))[3];
  expect(Math.abs(a - 128)).toBeLessThanOrEqual(8);
});

test('描画色が半透明でも、描いている途中に線が重なった所が濃くならない', async ({ page }) => {
  await setupGPen(page);
  await page.evaluate(() => window.paint79.setColor('rgba(255, 0, 0, 0.5)'));
  const pts = [...line(20, 200, 100, 1), ...line(20, 200, 100, 1).reverse()];
  await drawStroke(page, pts, { ...PEN, keepDown: true });
  const a = (await pixel(page, 120, 100))[3];
  expect(Math.abs(a - 128)).toBeLessThanOrEqual(8);
  await sendPointer(page, 'pointerup', pts[pts.length - 1]!, PEN);
  expect(Math.abs((await pixel(page, 120, 100))[3] - 128)).toBeLessThanOrEqual(8);
});

test('描画色で塗る', async ({ page }) => {
  await setupGPen(page);
  await page.evaluate(() => window.paint79.setColor('#ff0000'));
  await drawStroke(page, line(20, 280, 100, 1), PEN);
  expectColor(await pixel(page, 150, 100), [255, 0, 0, 255]);
});

test('動かさずに離した場合は、その位置の太さの円を描く', async ({ page }) => {
  await setupGPen(page);
  await drawStroke(page, [[150, 100, 1]], PEN);
  const w = countOver(await alphaLine(page, 110, 100, 190, 100));
  expect(w).toBeGreaterThanOrEqual(18);
  expect(w).toBeLessThanOrEqual(22);
});

test('1 本のストロークが 1 つの履歴になり、離したときに strokeend と change が発生する', async ({
  page,
}) => {
  await setupGPen(page);
  await recordEvents(page, ['strokeend', 'change']);
  await drawStroke(page, line(20, 280, 100, 1), PEN);
  expect((await events(page)).map((e) => e.name)).toEqual(['strokeend', 'change']);
  expect((await pixel(page, 150, 100))[3]).toBe(255);
  await page.evaluate(() => window.paint79.undo());
  expect((await pixel(page, 150, 100))[3]).toBe(0);
  await page.evaluate(() => window.paint79.redo());
  expect((await pixel(page, 150, 100))[3]).toBe(255);
});

test('pointercancel で中断したストロークは、描画を取り消す', async ({ page }) => {
  await setupGPen(page);
  await drawStroke(page, line(20, 280, 100, 1), { ...PEN, cancel: true });
  expect((await pixel(page, 150, 100))[3]).toBe(0);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
});
