// 鉛筆(docs/specs/brushes.md の「鉛筆」)
import { expect, test, type Page } from '@playwright/test';
import { alphaLine, alphaRect, countOver, pixel, ratioOver, setup } from './helpers/paint';
import { drawStroke, type Point, type StrokeOptions } from './helpers/pointer';

/** 横一直線のストローク(3 ピクセル間隔) */
function line(x0: number, x1: number, y: number, pressure: number): Point[] {
  const pts: Point[] = [];
  for (let x = x0; x <= x1; x += 3) pts.push([x, y, pressure]);
  return pts;
}

async function setupPencil(page: Page, settings: Record<string, number> = {}) {
  await setup(page, {
    width: 300,
    height: 200,
    background: null,
    tool: 'pencil',
    color: '#000000',
    lineWidth: 40,
    brushSettings: { pencil: { smoothing: 0, ...settings } },
  });
}

const PEN: StrokeOptions = { pointerType: 'pen' };

/** 線の中心付近(横 120、縦 8 ピクセル)の不透明度 */
const band = (page: Page, y: number) => alphaRect(page, 90, y - 4, 120, 8);

test('筆圧が弱いほど、紙の山にだけ色が乗る(かすれる)', async ({ page }) => {
  // 筆圧による濃さの変化を除いて、色が乗る範囲だけを比べる
  await setupPencil(page, { opacityPressure: 0 });
  await drawStroke(page, line(20, 280, 50, 0.2), PEN);
  await drawStroke(page, line(20, 280, 150, 1), PEN);
  const light = ratioOver(await band(page, 50));
  const strong = ratioOver(await band(page, 150));
  expect(light).toBeGreaterThan(0.2);
  expect(light).toBeLessThan(0.7);
  expect(strong).toBeGreaterThan(0.9);
});

test('grain が 0 なら、筆圧が弱くてもかすれない', async ({ page }) => {
  await setupPencil(page, { grain: 0, opacityPressure: 0 });
  await drawStroke(page, line(20, 280, 100, 0.2), PEN);
  expect(ratioOver(await band(page, 100))).toBeGreaterThan(0.95);
});

test('ペンを寝かせると、芯の腹で太く描ける', async ({ page }) => {
  await setupPencil(page);
  await drawStroke(page, line(20, 280, 50, 1), PEN);
  // ペンを線と直交する向き(下向き)に寝かせる。altitudeAngle は WebKit で指定できないため、tiltY で指定する
  await drawStroke(page, line(20, 280, 140, 1), { ...PEN, tiltY: 73 });
  const upright = countOver(await alphaLine(page, 150, 0, 150, 95), 10);
  const tilted = countOver(await alphaLine(page, 150, 96, 150, 199), 10);
  expect(upright).toBeGreaterThanOrEqual(30);
  expect(upright).toBeLessThanOrEqual(44);
  expect(tilted).toBeGreaterThan(upright * 1.5);
});

test('1 本のストロークの中で何度なぞっても濃くならず、別のストロークで重ねると濃くなる', async ({
  page,
}) => {
  await setupPencil(page, { grain: 0, opacity: 0.5 });
  const pts = line(20, 280, 100, 1);
  await drawStroke(page, [...pts, ...[...pts].reverse(), ...pts], PEN);
  const once = (await pixel(page, 150, 100))[3];
  expect(Math.abs(once - 128)).toBeLessThanOrEqual(10);
  await drawStroke(page, pts, PEN);
  const twice = (await pixel(page, 150, 100))[3];
  expect(twice).toBeGreaterThan(once + 40);
});

test('描画色で塗り、1 本のストロークが 1 つの履歴になる', async ({ page }) => {
  await setupPencil(page, { grain: 0 });
  await page.evaluate(() => window.paint79.setColor('#0000ff'));
  await drawStroke(page, line(20, 280, 100, 1), PEN);
  const [r, g, b, a] = await pixel(page, 150, 100);
  expect([r, g, b]).toEqual([0, 0, 255]);
  expect(a).toBeGreaterThan(180);
  await page.evaluate(() => window.paint79.undo());
  expect((await pixel(page, 150, 100))[3]).toBe(0);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
});

test('紙の模様はキャンバスの座標に固定され、同じ位置には同じかすれが出る', async ({ page }) => {
  await setupPencil(page);
  await drawStroke(page, line(20, 280, 100, 0.3), PEN);
  const first = await band(page, 100);
  await page.evaluate(() => window.paint79.undo());
  await drawStroke(page, line(20, 280, 100, 0.3), PEN);
  const second = await band(page, 100);
  let diff = 0;
  for (let i = 0; i < first.length; i++) diff += Math.abs(first[i]! - second[i]!);
  expect(diff / first.length).toBeLessThan(2);
});
