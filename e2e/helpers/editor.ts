// E2E テスト用ヘルパー: Paint79Editor のテスト用ページの準備
import type { Page } from '@playwright/test';
import type Paint79EditorClass from '../../src/editor';
import type { Paint79EditorOptions } from '../../src/editor';
import type { RGBA } from './paint';

declare global {
  interface Window {
    Paint79Editor: typeof Paint79EditorClass;
    editor: Paint79EditorClass;
  }
}

export interface Size {
  width: number;
  height: number;
}

export const STANDARD: Size = { width: 800, height: 600 };
export const COMPACT: Size = { width: 360, height: 640 };

/**
 * テスト用ページを開き、指定した大きさの親要素に Paint79Editor を作る。
 * window.editor にエディタ、window.paint79 に内部の Paint79 を入れる。
 * locale は、ブラウザの言語設定に左右されないよう、既定で ja にする
 */
export async function setupEditor(
  page: Page,
  // palettes(Blob)はページに渡せないため、テストの中で setPalettes() 等を使う
  options: Omit<Paint79EditorOptions, 'palettes'> = {},
  size: Size = STANDARD,
): Promise<void> {
  await page.goto('/e2e/pages/editor.html');
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(
    ({ opts, size }) => {
      const el = document.getElementById('editor-area')!;
      el.style.width = `${size.width}px`;
      el.style.height = `${size.height}px`;
      window.editor = new window.Paint79Editor(el, opts);
      window.paint79 = window.editor.getPaint79();
    },
    { opts: { pixelRatio: 1, locale: 'ja', ...options }, size },
  );
}

/** 親要素の大きさを変える */
export async function resizeContainer(page: Page, size: Size): Promise<void> {
  await page.evaluate((size) => {
    const el = document.getElementById('editor-area')!;
    el.style.width = `${size.width}px`;
    el.style.height = `${size.height}px`;
  }, size);
}

/**
 * 画面に表示されている色を返す。ページの座標 (left, top)(CSS ピクセル)を基準に、
 * points の各オフセット (dx, dy) の位置の色を、同じ順に返す。
 * canvas の画素ではなく、CSS の背景等を含めて実際に表示されている色を調べるために使う。
 * 点ごとに撮影すると遅いため、すべての点を含む範囲を 1 回だけ撮影する。
 * スクリーンショットはデバイスピクセルで撮影される(Desktop Safari は deviceScaleFactor が 2)ため、
 * 撮影した画像と撮影範囲の大きさの比で、CSS ピクセルの座標を画像の座標に換算する
 */
export async function screenColors(
  page: Page,
  left: number,
  top: number,
  points: readonly (readonly [number, number])[],
): Promise<RGBA[]> {
  const x0 = Math.floor(left);
  const y0 = Math.floor(top);
  const pos = points.map(([dx, dy]) => [Math.floor(left + dx) - x0, Math.floor(top + dy) - y0]);
  const width = Math.max(...pos.map(([x]) => x!)) + 1;
  const png = await page.screenshot({
    clip: { x: x0, y: y0, width, height: Math.max(...pos.map(([, y]) => y!)) + 1 },
  });
  return page.evaluate(
    async ({ base64, pos, width }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const scale = bitmap.width / width;
      return pos.map(([x, y]) => {
        // CSS ピクセルに対応する画素のうち、中央のものを読む
        const d = ctx.getImageData(
          Math.floor((x! + 0.5) * scale),
          Math.floor((y! + 0.5) * scale),
          1,
          1,
        ).data;
        return [d[0], d[1], d[2], d[3]] as RGBA;
      });
    },
    { base64: png.toString('base64'), pos, width },
  );
}
