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
  options: Paint79EditorOptions = {},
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
 * 画面に表示されている、ページの座標 (x, y)(CSS ピクセル)の色を返す。
 * canvas の画素ではなく、CSS の背景等を含めて実際に表示されている色を調べるために使う。
 * テストのデバイスは deviceScaleFactor が 1 のため、1 CSS ピクセルを 1 画素として撮影する
 */
export async function screenPixel(page: Page, x: number, y: number): Promise<RGBA> {
  const png = await page.screenshot({
    clip: { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 },
  });
  return page.evaluate(async (base64) => {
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
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3]] as RGBA;
  }, png.toString('base64'));
}
