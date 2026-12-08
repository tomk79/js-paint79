// E2E テスト用ヘルパー: テキストの選択と、長押しのメニューの抑止の検証
// Playwright の WebKit はデスクトップ版のため、iOS の長押しによる選択そのものは再現できない。
// そのため、ブラウザが計算したスタイルで、選択とメニューが抑止されていることを確かめる
import { expect, type Locator } from '@playwright/test';

// WebKit では user-select と -webkit-user-select が別のプロパティとして扱われ、古い Safari は
// 接頭辞付きにしか対応していない。どの版でも抑止されるよう、対応しているものはすべて確かめる
const PROPERTIES = ['user-select', '-webkit-user-select', '-webkit-touch-callout'] as const;

/** ブラウザが対応しているプロパティごとの計算値(対応していないものは含めない) */
async function selectionStyle(target: Locator): Promise<Record<string, string>> {
  return target.evaluate((el, properties) => {
    const s = getComputedStyle(el);
    const result: Record<string, string> = {};
    for (const p of properties) {
      if (CSS.supports(p, 'none')) result[p] = s.getPropertyValue(p);
    }
    return result;
  }, PROPERTIES);
}

/** 要素で、テキストの選択と、タッチの長押しのメニューが抑止されていることを確かめる */
export async function expectSelectionSuppressed(target: Locator): Promise<void> {
  const style = await selectionStyle(target);
  // 少なくとも 1 つは対応しているはず(対応がなければ、検証できていない)
  expect(Object.keys(style).length).toBeGreaterThan(0);
  for (const value of Object.values(style)) expect(value).toBe('none');
}

/** 要素で、テキストを選択できることを確かめる */
export async function expectSelectable(target: Locator): Promise<void> {
  const style = await selectionStyle(target);
  for (const [p, value] of Object.entries(style)) {
    if (p !== '-webkit-touch-callout') expect(value).not.toBe('none');
  }
}

/**
 * 要素に、touchType を指定した 1 点の接触の touchstart / touchmove を合成して送り、既定の動作が抑止されたかを返す。
 * デスクトップの Firefox・WebKit には TouchEvent・Touch のコンストラクタがないため、Event に
 * changedTouches / touches を持たせて代用する
 */
export async function touchDefaultPrevented(
  target: Locator,
  type: 'touchstart' | 'touchmove',
  touchType: 'stylus' | 'direct',
): Promise<boolean> {
  return target.evaluate(
    (el, { type, touchType }) => {
      const r = el.getBoundingClientRect();
      const touch = {
        identifier: 1,
        target: el,
        touchType,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
      };
      const e = new Event(type, { bubbles: true, cancelable: true, composed: true });
      Object.defineProperty(e, 'changedTouches', { value: [touch] });
      Object.defineProperty(e, 'touches', { value: [touch] });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    },
    { type, touchType },
  );
}
