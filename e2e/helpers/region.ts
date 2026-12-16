// E2E テスト用ヘルパー: 選択範囲(docs/specs/selection.md)
import type { Page } from '@playwright/test';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** getSelectionBounds() の値 */
export function bounds(page: Page): Promise<Bounds | null> {
  return page.evaluate(() => window.paint79.getSelectionBounds());
}

/** hasSelection() の値 */
export function hasSelection(page: Page): Promise<boolean> {
  return page.evaluate(() => window.paint79.hasSelection());
}

/**
 * 選択範囲の枠を表示する要素(canvas 要素の直後の要素)の状態。
 * 枠の線が表示されているか(表示されていて、空でないパスがあるか)と、canvas 要素との位置関係を返す
 */
export function overlay(page: Page) {
  return page.evaluate(() => {
    const canvas = window.paint79.getCanvas();
    const el = canvas.nextElementSibling;
    if (!el) return null;
    const r = (e: Element) => {
      const b = e.getBoundingClientRect();
      return { left: b.left, top: b.top, width: b.width, height: b.height };
    };
    const style = getComputedStyle(el);
    const drawn = Array.from(el.querySelectorAll('path')).some(
      (p) => (p.getAttribute('d') ?? '') !== '',
    );
    return {
      tag: el.tagName.toLowerCase(),
      canvas: r(canvas),
      rect: r(el),
      pointerEvents: style.pointerEvents,
      visible: style.visibility !== 'hidden' && style.display !== 'none' && drawn,
    };
  });
}
