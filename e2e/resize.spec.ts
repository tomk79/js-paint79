// キャンバスサイズの変更(docs/specs/api.md の「キャンバスサイズの変更(resize())」)
import { expect, test, type Page } from '@playwright/test';
import {
  BLACK,
  events,
  expectColor,
  pixel,
  recordEvents,
  setup,
  TRANSPARENT,
  WHITE,
  type RGBA,
} from './helpers/paint';
import { sendPointer } from './helpers/pointer';

const RED: RGBA = [255, 0, 0, 255];
const BLUE: RGBA = [0, 0, 255, 255];

/** 元の画像の (x, y) の色。列ごと・行ごとに異なる色にして、どの画素が写されたかを判別できるようにする */
const patternAt = (x: number, y: number): RGBA => [x * 20, y * 20, 0, 255];

/** アクティブレイヤーに、patternAt() の模様を w x h で描く */
async function fillPattern(page: Page, w: number, h: number) {
  await page.evaluate(
    async ({ w, h }) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const image = new ImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) image.data.set([x * 20, y * 20, 0, 255], (y * w + x) * 4);
      }
      c.getContext('2d')!.putImageData(image, 0, 0);
      const p = window.paint79;
      await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
    },
    { w, h },
  );
}

/** アクティブレイヤーの左半分を赤、右半分を青で塗る */
async function fillHalves(page: Page, w: number, h: number) {
  await page.evaluate(
    async ({ w, h }) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, w / 2, h);
      ctx.fillStyle = '#0000ff';
      ctx.fillRect(w / 2, 0, w / 2, h);
      const p = window.paint79;
      await p.loadImage(await createImageBitmap(c), { layerId: p.getActiveLayerId() });
    },
    { w, h },
  );
}

const size = (page: Page) => page.evaluate(() => window.paint79.getSize());

test.describe('余白を足す・端を切る(mode: canvas)', () => {
  test('既定では中央を基準にし、足した部分は透明(背景色が見える)', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() => window.paint79.resize(20, 16));
    expect(await size(page)).toEqual({ width: 20, height: 16 });
    // ずらす量は (floor(10 × 0.5), floor(6 × 0.5)) = (5, 3)
    expectColor(await pixel(page, 5, 3), patternAt(0, 0), 0);
    expectColor(await pixel(page, 14, 12), patternAt(9, 9), 0);
    expectColor(await pixel(page, 4, 3), WHITE, 0);
    expectColor(await pixel(page, 15, 12), WHITE, 0);
    expectColor(await pixel(page, 5, 2), WHITE, 0);
    expectColor(await pixel(page, 5, 13), WHITE, 0);
    // 足した部分のレイヤーは透明(背景色を透明にすると、透明のまま見える)
    await page.evaluate(() => window.paint79.setBackground(null));
    expectColor(await pixel(page, 4, 3), TRANSPARENT, 0);
  });

  test('左上を基準にする', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() => window.paint79.resize(20, 16, { anchor: 'top-left' }));
    expectColor(await pixel(page, 0, 0), patternAt(0, 0), 0);
    expectColor(await pixel(page, 9, 9), patternAt(9, 9), 0);
    expectColor(await pixel(page, 10, 9), WHITE, 0);
  });

  test('右下を基準にする', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() => window.paint79.resize(20, 16, { anchor: 'bottom-right' }));
    expectColor(await pixel(page, 10, 6), patternAt(0, 0), 0);
    expectColor(await pixel(page, 19, 15), patternAt(9, 9), 0);
    expectColor(await pixel(page, 9, 6), WHITE, 0);
  });

  test('辺の中央を基準にする(上・右)', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() => window.paint79.resize(20, 16, { anchor: 'top' }));
    expectColor(await pixel(page, 5, 0), patternAt(0, 0), 0);
    await page.evaluate(() => window.paint79.undo());
    await page.evaluate(() => window.paint79.resize(20, 16, { anchor: 'right' }));
    expectColor(await pixel(page, 10, 3), patternAt(0, 0), 0);
  });

  test('中央基準で、差が奇数の場合は切り捨てる(縮小では左上側を 1 ピクセル多く切る)', async ({
    page,
  }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() => window.paint79.resize(7, 7));
    // ずらす量は floor(-3 × 0.5) = -2
    expectColor(await pixel(page, 0, 0), patternAt(2, 2), 0);
    expectColor(await pixel(page, 6, 6), patternAt(8, 8), 0);
  });
});

test.describe('拡大・縮小(mode: scale)', () => {
  test('nearest: 2 倍に拡大すると、各画素が 2 x 2 のブロックになる', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() =>
      window.paint79.resize(20, 20, { mode: 'scale', interpolation: 'nearest' }),
    );
    expect(await size(page)).toEqual({ width: 20, height: 20 });
    for (const [x, y] of [
      [0, 0],
      [3, 7],
      [9, 9],
    ] as const) {
      expectColor(await pixel(page, 2 * x, 2 * y), patternAt(x, y), 0);
      expectColor(await pixel(page, 2 * x + 1, 2 * y + 1), patternAt(x, y), 0);
    }
  });

  test('nearest: 縮小すると、元の画素の色をそのまま使う', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() =>
      window.paint79.resize(5, 5, { mode: 'scale', interpolation: 'nearest' }),
    );
    // 列 x には元の列 floor((x + 0.5) × 2) = 2x + 1 を使う
    expectColor(await pixel(page, 0, 0), patternAt(1, 1), 0);
    expectColor(await pixel(page, 4, 2), patternAt(9, 5), 0);
  });

  test('smooth(既定): 塗りつぶした領域の内部の色を保って、指定したサイズに合わせる', async ({
    page,
  }) => {
    await setup(page, { width: 100, height: 100 });
    await fillHalves(page, 100, 100);
    await page.evaluate(() => window.paint79.resize(200, 50, { mode: 'scale' }));
    expect(await size(page)).toEqual({ width: 200, height: 50 });
    expectColor(await pixel(page, 20, 25), RED);
    expectColor(await pixel(page, 90, 10), RED);
    expectColor(await pixel(page, 110, 40), BLUE);
    expectColor(await pixel(page, 180, 25), BLUE);
  });

  test('すべてのレイヤー(非表示のレイヤーを含む)を拡大・縮小する', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(async () => {
      const p = window.paint79;
      const id = p.addLayer({ visible: false });
      p.setActiveLayer(id);
    });
    await fillPattern(page, 10, 10);
    const hidden = await page.evaluate(() => {
      const p = window.paint79;
      p.resize(20, 20, { mode: 'scale', interpolation: 'nearest' });
      // 非表示のレイヤーを表示して、下のレイヤーを非表示にする
      const [bottom, top] = p.getLayers();
      p.setLayerProperties(top!.id, { visible: true });
      p.setLayerProperties(bottom!.id, { visible: false });
      return p.getLayers().length;
    });
    expect(hidden).toBe(2);
    expectColor(await pixel(page, 19, 19), patternAt(9, 9), 0);
  });
});

test.describe('履歴・検証', () => {
  test('1 回の resize() が 1 つの履歴になり、アンドゥ・リドゥできる', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    await page.evaluate(() =>
      window.paint79.resize(20, 20, { mode: 'scale', interpolation: 'nearest' }),
    );
    await page.evaluate(() => window.paint79.undo());
    expect(await size(page)).toEqual({ width: 10, height: 10 });
    expectColor(await pixel(page, 9, 9), patternAt(9, 9), 0);
    await page.evaluate(() => window.paint79.redo());
    expect(await size(page)).toEqual({ width: 20, height: 20 });
    expectColor(await pixel(page, 19, 19), patternAt(9, 9), 0);
  });

  test('サイズが変わらない場合は何もしない(履歴にも記録しない)', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    const canUndo = await page.evaluate(() => {
      window.paint79.resize(10, 10, { mode: 'scale' });
      return window.paint79.canUndo();
    });
    expect(canUndo).toBe(false);
  });

  test('サイズが変わらない場合は、イベントも発生しない', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    await recordEvents(page, ['change', 'historychange']);
    await page.evaluate(() => window.paint79.resize(10, 10, { mode: 'scale' }));
    expect(await events(page)).toEqual([]);
  });

  test('canvas を作成できない大きさは Error で、描画中のストロークを含めて状態を変更しない', async ({
    page,
  }) => {
    await setup(page, { width: 10, height: 10 });
    await sendPointer(page, 'pointerdown', [2, 5]);
    await sendPointer(page, 'pointermove', [8, 5]);
    const r = await page.evaluate(() => {
      const p = window.paint79;
      let name = 'no error';
      try {
        // レイヤーが 1 枚なら上限(16384 x 16384)以内だが、この大きさの canvas は作成できない
        p.resize(268435456, 1);
      } catch (e) {
        name = (e as Error).name;
      }
      return { name, canUndo: p.canUndo(), size: p.getSize() };
    });
    expect(r).toEqual({ name: 'Error', canUndo: false, size: { width: 10, height: 10 } });
    // 描画中のストロークは取り消されず、続けて描き終えられる
    expectColor(await pixel(page, 5, 5), BLACK);
    await sendPointer(page, 'pointerup', [8, 5]);
    expect(await page.evaluate(() => window.paint79.canUndo())).toBe(true);
    expectColor(await pixel(page, 5, 5), BLACK);
  });

  test('nearest でも、canvas を作成できない大きさは、画素を計算する前に Error にする', async ({
    page,
  }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    const r = await page.evaluate(() => {
      const p = window.paint79;
      let name = 'no error';
      const start = performance.now();
      try {
        // レイヤーが 1 枚なら上限以内だが、この大きさの canvas は作成できない。
        // 画素を先に計算すると、出力の配列(1 GiB)の確保と 2 億回を超えるループで長く止まる
        p.resize(268435456, 1, { mode: 'scale', interpolation: 'nearest' });
      } catch (e) {
        name = (e as Error).name;
      }
      return { name, elapsed: performance.now() - start, canUndo: p.canUndo(), size: p.getSize() };
    });
    expect(r).toMatchObject({ name: 'Error', canUndo: true, size: { width: 10, height: 10 } });
    // 画素の計算はタブを止めるほど重いため、計算しないことを所要時間で確かめる
    // (先に計算すると、どのエンジンでも 500ms を超える。計算しなければ数ミリ秒で終わる)
    expect(r.elapsed).toBeLessThan(200);
    expectColor(await pixel(page, 9, 9), patternAt(9, 9), 0);
  });

  test('レイヤー画像のピクセル数の合計が上限を超える場合は RangeError で、状態を変更しない', async ({
    page,
  }) => {
    await setup(page, { width: 10, height: 10 });
    await fillPattern(page, 10, 10);
    const r = await page.evaluate(() => {
      const p = window.paint79;
      p.addLayer();
      const canUndo = p.canUndo();
      let name = 'no error';
      try {
        // 16384 x 16384 のレイヤー 2 枚は上限を超える
        p.resize(16384, 16384);
      } catch (e) {
        name = (e as Error).name;
      }
      return { name, canUndo: p.canUndo() === canUndo, size: p.getSize() };
    });
    expect(r).toEqual({ name: 'RangeError', canUndo: true, size: { width: 10, height: 10 } });
    expectColor(await pixel(page, 9, 9), patternAt(9, 9), 0);
  });

  test('オプションの型が誤っていれば TypeError、値が定義外なら RangeError', async ({ page }) => {
    await setup(page, { width: 10, height: 10 });
    const names = await page.evaluate(() => {
      const tryResize = (options: unknown) => {
        try {
          window.paint79.resize(20, 20, options as never);
          return 'no error';
        } catch (e) {
          return (e as Error).name;
        }
      };
      return [
        tryResize(null),
        tryResize('scale'),
        tryResize({ mode: 1 }),
        tryResize({ mode: 'crop' }),
        tryResize({ anchor: 'middle' }),
        tryResize({ interpolation: 'bicubic' }),
      ];
    });
    expect(names).toEqual([
      'TypeError',
      'TypeError',
      'TypeError',
      'RangeError',
      'RangeError',
      'RangeError',
    ]);
    expect(await size(page)).toEqual({ width: 10, height: 10 });
  });
});
