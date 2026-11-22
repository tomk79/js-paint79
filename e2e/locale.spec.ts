// 言語と既定のレイヤー名(docs/specs/api.md の「言語」、docs/specs/i18n.md)
import { expect, test, type Page } from '@playwright/test';
import { exportedPsd } from './helpers/psd';
import { setup } from './helpers/paint';

const layerNames = (page: Page) =>
  page.evaluate(() => window.paint79.getLayers().map((l) => l.name));

test.describe('locale', () => {
  test('省略した場合は ja。最初のレイヤーの名前も ja の書式', async ({ page }) => {
    await setup(page, { width: 40, height: 40 });
    expect(await page.evaluate(() => window.paint79.getLocale())).toBe('ja');
    expect(await layerNames(page)).toEqual(['レイヤー 1']);
  });

  test('指定した言語を言語コードにして使う。最初のレイヤーの名前もその言語', async ({ page }) => {
    await setup(page, { width: 40, height: 40, locale: 'en-US' });
    expect(await page.evaluate(() => window.paint79.getLocale())).toBe('en');
    expect(await layerNames(page)).toEqual(['Layer 1']);
  });

  test('不正な locale は TypeError / RangeError', async ({ page }) => {
    await setup(page, { width: 40, height: 40 });
    const names = await page.evaluate(() => {
      const div = document.getElementById('paint-area')!;
      const run = (fn: () => void) => {
        try {
          fn();
          return 'no error';
        } catch (e) {
          return (e as Error).name;
        }
      };
      return [
        run(() => new window.Paint79(div, { locale: 1 as never }).destroy()),
        run(() => new window.Paint79(div, { locale: '' }).destroy()),
        run(() => window.paint79.setLocale(null as never)),
        run(() => window.paint79.setLocale('  ')),
        run(() => window.paint79.setLocale('xx')),
      ];
    });
    expect(names).toEqual(['TypeError', 'RangeError', 'TypeError', 'RangeError', 'no error']);
    expect(await page.evaluate(() => window.paint79.getLocale())).toBe('en');
  });
});

test.describe('setLocale', () => {
  test('以後に作成するレイヤーの名前に使う。既存の名前は変えず、履歴にも記録しない', async ({
    page,
  }) => {
    await setup(page, { width: 40, height: 40 });
    const r = await page.evaluate(() => {
      const p = window.paint79;
      p.setLocale('ko-KR');
      const locale = p.getLocale();
      const canUndo = p.canUndo();
      const added = p.addLayer();
      p.duplicateLayer(added);
      p.setLocale('de');
      p.addLayer({ index: 0 });
      return { locale, canUndo, names: p.getLayers().map((l) => l.name) };
    });
    expect(r.locale).toBe('ko');
    expect(r.canUndo).toBe(false);
    expect(r.names).toEqual(['Ebene 4', 'レイヤー 1', '레이어 2', '레이어 2 사본']);
  });

  test('レイヤーを復元しない open() では、その時点の言語の名前で読み込む', async ({ page }) => {
    await setup(page, { width: 40, height: 40 });
    const names = await page.evaluate(async () => {
      const p = window.paint79;
      const png = await p.toBlob();
      p.setLocale('fr');
      await p.open(png);
      return p.getLayers().map((l) => l.name);
    });
    expect(names).toEqual(['Calque 1']);
  });

  test('PSD の背景レイヤーは、書き出す時点の言語の名前にする', async ({ page }) => {
    await setup(page, { width: 40, height: 40, background: '#ffffff', locale: 'es' });
    const { psd } = await exportedPsd(page);
    expect(psd.children!.map((l) => l.name)).toEqual(['Fondo', 'Capa 1']);
  });
});
