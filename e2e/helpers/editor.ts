// E2E テスト用ヘルパー: Paint79Editor のテスト用ページの準備
import type { Page } from '@playwright/test';
import type Paint79EditorClass from '../../src/editor';
import type { Paint79EditorOptions } from '../../src/editor';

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
