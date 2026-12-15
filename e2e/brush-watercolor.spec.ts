// 水彩(docs/specs/brushes.md の「水彩」「乾燥」)
import { expect, test, type Page } from '@playwright/test';
import {
  alphaLine,
  blobPixel,
  countOver,
  events,
  expectColor,
  pixel,
  recordEvents,
  setup,
} from './helpers/paint';
import { drawStroke, type Point, type StrokeOptions } from './helpers/pointer';

/** 横一直線のストローク(4 ピクセル間隔) */
function line(x0: number, x1: number, y: number, pressure = 1): Point[] {
  const pts: Point[] = [];
  for (let x = x0; x <= x1; x += 4) pts.push([x, y, pressure]);
  return pts;
}

const PEN: StrokeOptions = { pointerType: 'pen' };

async function setupWatercolor(page: Page, settings: Record<string, number> = {}) {
  await setup(page, {
    width: 300,
    height: 200,
    background: null,
    tool: 'watercolor',
    lineWidth: 30,
    brushSettings: { watercolor: { smoothing: 0, granulation: 0, ...settings } },
  });
}

/** 描画ツールを一時的に切り替えて、一色で塗りつぶした帯を描く */
async function fillBand(page: Page, color: string, y: number) {
  await page.evaluate(
    ({ color }) => {
      window.paint79.setTool('pen');
      window.paint79.setColor(color);
      window.paint79.setLineWidth(60);
    },
    { color },
  );
  await drawStroke(page, line(10, 290, y));
  await page.evaluate(() => {
    window.paint79.setTool('watercolor');
    window.paint79.setLineWidth(30);
  });
}

const names = async (page: Page) => (await events(page)).map((e) => e.name);

test('アクティブレイヤーの色と、絵の具のように混ざる(青の上に黄色を塗ると緑)', async ({ page }) => {
  await setupWatercolor(page, { water: 0, opacity: 0.8 });
  await fillBand(page, '#1e5aa0', 100);
  await page.evaluate(() => window.paint79.setColor('#f0d020'));
  await drawStroke(page, line(40, 260, 100), PEN);
  const [r, g, b, a] = await pixel(page, 150, 100);
  expect(a).toBe(255);
  expect(g).toBeGreaterThan(r + 20);
  expect(g).toBeGreaterThan(b + 20);
});

test('混色に使うのはアクティブレイヤーの色だけ', async ({ page }) => {
  await setupWatercolor(page, { water: 0, opacity: 1 });
  await fillBand(page, '#1e5aa0', 100);
  // 青い帯のあるレイヤーの上に、透明なレイヤーを作って描く
  await page.evaluate(() => window.paint79.setActiveLayer(window.paint79.addLayer()));
  await page.evaluate(() => window.paint79.setColor('#f0d020'));
  await drawStroke(page, line(40, 260, 100), PEN);
  const [r, g, b] = await pixel(page, 150, 100);
  expect(r).toBeGreaterThan(220);
  expect(g).toBeGreaterThan(190);
  expect(b).toBeLessThan(60);
});

test('water が大きいほど、乾くまでに広く広がる', async ({ page }) => {
  await setupWatercolor(page, { water: 0 });
  await drawStroke(page, line(40, 260, 50), PEN);
  await page.evaluate(() => window.paint79.setBrushSettings('watercolor', { water: 1 }));
  await drawStroke(page, line(40, 260, 150), PEN);
  await page.evaluate(() => window.paint79.toDataURL()); // 乾かす
  const dry = countOver(await alphaLine(page, 150, 0, 150, 99), 0);
  const wet = countOver(await alphaLine(page, 150, 100, 150, 199), 0);
  expect(dry).toBeLessThanOrEqual(32);
  expect(wet).toBeGreaterThan(dry + 6);
});

test('water が 0 なら、離したときに strokeend と change が発生し、履歴に記録される', async ({
  page,
}) => {
  await setupWatercolor(page, { water: 0 });
  await recordEvents(page, ['strokeend', 'change']);
  await drawStroke(page, line(40, 260, 100), PEN);
  expect(await names(page)).toEqual(['strokeend', 'change']);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
});

test('乾燥: 離したときに strokeend が、乾いたときに change が発生し、履歴に記録される', async ({
  page,
}) => {
  await setupWatercolor(page, { water: 0.4 });
  await recordEvents(page, ['strokeend', 'change', 'historychange']);
  await drawStroke(page, line(40, 260, 100), PEN);
  expect(await names(page)).toEqual(['strokeend']);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  // 乾くまで(water × 1500 ミリ秒)待つ
  await expect
    .poll(() => names(page), { timeout: 5000 })
    .toEqual(['strokeend', 'historychange', 'change']);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
  expect((await pixel(page, 150, 100))[3]).toBeGreaterThan(50);
});

test('乾燥中に undo() を呼ぶと、一気に乾かして履歴に記録してから取り消す', async ({ page }) => {
  await setupWatercolor(page, { water: 1 });
  await recordEvents(page, ['change']);
  await drawStroke(page, line(40, 260, 100), PEN);
  // まだ乾いていない
  expect(await names(page)).toEqual([]);
  expect(await page.evaluate(() => window.paint79.canUndo())).toBe(false);
  expect(await page.evaluate(() => window.paint79.undo())).toBe(true);
  expect(await names(page)).toEqual(['change', 'change']);
  expect((await pixel(page, 150, 100))[3]).toBe(0);
  expect(await page.evaluate(() => window.paint79.canRedo())).toBe(true);
});

test('乾燥中に書き出すと、一気に乾かした結果を書き出す', async ({ page }) => {
  await setupWatercolor(page, { water: 1 });
  await recordEvents(page, ['change']);
  await drawStroke(page, line(40, 260, 100), PEN);
  expect(await names(page)).toEqual([]);
  await page.evaluate(async () => {
    (window as unknown as { __blob: Blob }).__blob = await window.paint79.exportPNG();
  });
  expect(await names(page)).toEqual(['change']);
  // 乾いた後の表示と、書き出した画像が一致する
  for (const [x, y] of [
    [150, 100],
    [150, 84],
    [150, 70],
  ] as const) {
    const shown = await pixel(page, x, y);
    expectColor(await blobPixel(page, 'window.__blob', x, y), shown, 2);
  }
});

test('乾燥中に次のストロークを始めると、前のストロークを乾かして履歴に記録する', async ({
  page,
}) => {
  await setupWatercolor(page, { water: 1 });
  await recordEvents(page, ['strokeend', 'change']);
  await drawStroke(page, line(40, 260, 60), PEN);
  await drawStroke(page, line(40, 260, 140), PEN);
  expect(await names(page)).toEqual(['strokeend', 'change', 'strokeend']);
  await page.evaluate(() => window.paint79.clearHistory());
  expect(await names(page)).toEqual(['strokeend', 'change', 'strokeend', 'change']);
});

test('乾燥中のストロークは cancelStroke() で取り消されず、乾燥も続く', async ({ page }) => {
  await setupWatercolor(page, { water: 0.3 });
  await recordEvents(page, ['change']);
  await drawStroke(page, line(40, 260, 100), PEN);
  expect(await names(page)).toEqual([]);
  expect(await page.evaluate(() => window.paint79.cancelStroke())).toBe(false);
  await expect.poll(() => names(page), { timeout: 5000 }).toEqual(['change']);
  expect((await pixel(page, 150, 100))[3]).toBeGreaterThan(50);
});

test('乾燥中に destroy() を呼ぶと、乾燥を中止し、change は発生しない', async ({ page }) => {
  await setupWatercolor(page, { water: 0.3 });
  const errors: Error[] = [];
  page.on('pageerror', (e) => errors.push(e));
  await page.evaluate(() => {
    window.__events = [];
    window.paint79.on('change', () => window.__events.push({ name: 'change', event: {} }));
  });
  await drawStroke(page, line(40, 260, 100), PEN);
  await page.evaluate(() => window.paint79.destroy());
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__events)).toEqual([]);
  expect(errors).toEqual([]);
});

test('ツール・描画色・ブラシの設定を変えても、乾燥中のストロークは変わらない', async ({ page }) => {
  await setupWatercolor(page, { water: 0.3 });
  await page.evaluate(() => window.paint79.setColor('#c02020'));
  await drawStroke(page, line(40, 260, 100), PEN);
  await page.evaluate(() => {
    window.paint79.setTool('pen');
    window.paint79.setColor('#20c020');
    window.paint79.setBrushSettings('watercolor', { water: 1, opacity: 0.1 });
  });
  await page.evaluate(() => window.paint79.toDataURL());
  const [r, g, b] = await pixel(page, 150, 100);
  expect(r).toBeGreaterThan(g + 60);
  expect(r).toBeGreaterThan(b + 60);
});

// 乾燥中に行うと、先に一気に乾かす操作(docs/specs/brushes.md の「乾燥」)。
// 乾燥中でない場合と比べて、change がちょうど 1 回(乾いたときの分)多く発生することで確かめる
const SETTLING_OPERATIONS = [
  'p.undo()',
  'p.redo()',
  'p.clearHistory()',
  'p.exportPNG()',
  'p.exportPSD()',
  'p.toBlob()',
  'p.toDataURL()',
  'p.open(window.__image)',
  'p.addLayer()',
  'p.removeLayer(p.addLayer())',
  'p.duplicateLayer(p.getActiveLayerId())',
  'p.moveLayer(p.getActiveLayerId(), 0)',
  'p.mergeDown(p.getActiveLayerId())',
  'p.setLayerProperties(p.getActiveLayerId(), { opacity: 0.5 })',
  'p.clearLayer()',
  'p.clear()',
  'p.resize(320, 200)',
  "p.setBackground('#ff0000')",
  'p.loadImage(window.__image)',
];

for (const op of SETTLING_OPERATIONS) {
  test(`乾燥中に ${op} を行うと、先に乾かす`, async ({ page }) => {
    const changesAfter = async (water: number) => {
      await setupWatercolor(page, { water });
      // moveLayer・mergeDown のために、下にレイヤーを 1 つ置く
      await page.evaluate(() => {
        const p = window.paint79;
        const base = p.getActiveLayerId();
        p.setActiveLayer(p.addLayer());
        p.moveLayer(base, 0);
      });
      // open・loadImage に渡す画像は、描く前に用意する(書き出し自体が乾かすため)
      await page.evaluate(async () => {
        (window as unknown as { __image: Blob }).__image = await window.paint79.exportPNG();
      });
      await drawStroke(page, line(40, 260, 100), PEN);
      return page.evaluate(async (code) => {
        let n = 0;
        window.paint79.on('change', () => n++);
        const run = new Function('p', `return ${code}`) as (p: unknown) => unknown;
        await run(window.paint79);
        return n;
      }, op);
    };
    const baseline = await changesAfter(0);
    expect(await changesAfter(1)).toBe(baseline + 1);
  });
}
