// ブラシの設定の API(docs/specs/api.md の「ブラシ」、docs/specs/brushes.md の「ブラシの設定」)
import { expect, test } from '@playwright/test';
import { events, recordEvents, setup } from './helpers/paint';

const PENCIL = {
  opacity: 0.9,
  sizePressure: 0.3,
  opacityPressure: 0.6,
  smoothing: 0.1,
  grain: 0.85,
  tilt: 0.8,
};
const GPEN = {
  opacity: 1,
  sizePressure: 1,
  opacityPressure: 0,
  smoothing: 0.3,
  taperStart: 20,
  taperEnd: 30,
};
const WATERCOLOR = {
  opacity: 0.6,
  sizePressure: 0.7,
  opacityPressure: 0.3,
  smoothing: 0.2,
  water: 0.6,
  mixing: 0.5,
  edge: 0.5,
  granulation: 0.4,
  tilt: 0.7,
};

test('getBrushSettings() は、各ブラシの既定値を、呼び出すたびに新しいオブジェクトで返す', async ({
  page,
}) => {
  await setup(page, { width: 100, height: 100 });
  const r = await page.evaluate(() => {
    const p = window.paint79;
    const a = p.getBrushSettings('pencil');
    a.opacity = 0;
    return {
      pencil: p.getBrushSettings('pencil'),
      gpen: p.getBrushSettings('gpen'),
      watercolor: p.getBrushSettings('watercolor'),
    };
  });
  expect(r).toEqual({ pencil: PENCIL, gpen: GPEN, watercolor: WATERCOLOR });
});

test('brushSettings オプションで、ブラシの初期設定を指定できる', async ({ page }) => {
  await setup(page, {
    width: 100,
    height: 100,
    brushSettings: { gpen: { taperEnd: 80 }, watercolor: { water: 0 } },
  });
  const r = await page.evaluate(() => [
    window.paint79.getBrushSettings('gpen'),
    window.paint79.getBrushSettings('watercolor'),
  ]);
  expect(r).toEqual([
    { ...GPEN, taperEnd: 80 },
    { ...WATERCOLOR, water: 0 },
  ]);
});

test('brushSettings オプションが不正な場合は、コンストラクタが例外を投げる', async ({ page }) => {
  await setup(page, { width: 100, height: 100 });
  const r = await page.evaluate(() => {
    const el = document.getElementById('paint-area')!;
    const name = (opts: unknown) => {
      try {
        new window.Paint79(el, { brushSettings: opts } as never);
        return 'ok';
      } catch (e) {
        return (e as Error).name;
      }
    };
    return [
      name(1),
      name({ pen: {} }),
      name({ gpen: { grain: 1 } }),
      name({ pencil: { opacity: '1' } }),
      name({ pencil: { opacity: 2 } }),
    ];
  });
  expect(r).toEqual(['TypeError', 'TypeError', 'TypeError', 'TypeError', 'RangeError']);
});

test('setBrushSettings() は指定した項目だけを変更し、変化したときだけ brushchange を発生させる', async ({
  page,
}) => {
  await setup(page, { width: 100, height: 100 });
  await recordEvents(page, ['brushchange', 'toolchange', 'historychange', 'change']);
  const r = await page.evaluate(() => {
    const p = window.paint79;
    p.setBrushSettings('pencil', { grain: 0.2 });
    // 同じ値では発生しない
    p.setBrushSettings('pencil', { grain: 0.2, opacity: 0.9 });
    p.setBrushSettings('watercolor', {});
    return { pencil: p.getBrushSettings('pencil'), canUndo: p.canUndo() };
  });
  expect(r).toEqual({ pencil: { ...PENCIL, grain: 0.2 }, canUndo: false });
  expect(await events(page)).toEqual([
    { name: 'brushchange', event: { tool: 'pencil', settings: { ...PENCIL, grain: 0.2 } } },
  ]);
});

test('setBrushSettings() の引数が不正な場合は例外を投げ、設定を変更しない', async ({ page }) => {
  await setup(page, { width: 100, height: 100 });
  await recordEvents(page, ['brushchange']);
  const r = await page.evaluate(() => {
    const p = window.paint79;
    const name = (fn: () => void) => {
      try {
        fn();
        return 'ok';
      } catch (e) {
        return (e as Error).name;
      }
    };
    return {
      errors: [
        name(() => p.setBrushSettings('pen' as never, {} as never)),
        name(() => p.setBrushSettings(1 as never, {} as never)),
        name(() => p.getBrushSettings('eraser' as never)),
        name(() => p.setBrushSettings('gpen', null as never)),
        name(() => p.setBrushSettings('gpen', { grain: 0.5 } as never)),
        // 一部の項目だけが不正な場合も、どの項目も変更しない
        name(() => p.setBrushSettings('gpen', { taperStart: 5, taperEnd: -1 })),
      ],
      gpen: p.getBrushSettings('gpen'),
    };
  });
  expect(r.errors).toEqual([
    'RangeError',
    'TypeError',
    'RangeError',
    'TypeError',
    'TypeError',
    'RangeError',
  ]);
  expect(r.gpen).toEqual(GPEN);
  expect(await events(page)).toEqual([]);
});

test('読み取り専用モードでも、ブラシの設定を変更できる', async ({ page }) => {
  await setup(page, { width: 100, height: 100, readOnly: true });
  const r = await page.evaluate(() => {
    window.paint79.setBrushSettings('gpen', { taperStart: 0 });
    return window.paint79.getBrushSettings('gpen').taperStart;
  });
  expect(r).toBe(0);
});

test('ツールにブラシを指定できる', async ({ page }) => {
  await setup(page, { width: 100, height: 100, tool: 'watercolor' });
  await recordEvents(page, ['toolchange']);
  const r = await page.evaluate(() => {
    const p = window.paint79;
    const before = p.getTool();
    p.setTool('pencil');
    p.setTool('gpen');
    return [before, p.getTool()];
  });
  expect(r).toEqual(['watercolor', 'gpen']);
  expect((await events(page)).map((e) => (e.event as { tool: string }).tool)).toEqual([
    'pencil',
    'gpen',
  ]);
});

test('destroy() の後に呼び出すと Error を投げる', async ({ page }) => {
  await setup(page, { width: 100, height: 100 });
  const r = await page.evaluate(() => {
    const p = window.paint79;
    p.destroy();
    const names: string[] = [];
    for (const fn of [() => p.getBrushSettings('pencil'), () => p.setBrushSettings('pencil', {})]) {
      try {
        fn();
        names.push('ok');
      } catch (e) {
        names.push((e as Error).constructor.name);
      }
    }
    return names;
  });
  expect(r).toEqual(['Error', 'Error']);
});
