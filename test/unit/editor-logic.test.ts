import { describe, expect, test } from 'vitest';
import {
  decideShortcut,
  displayLineWidth,
  fitScale,
  hexColor,
  layerActions,
  layoutMode,
  nextToolbarIndex,
  opacityToPercent,
  percentToOpacity,
  validateColorScheme,
  type KeyInput,
} from '../../src/editor/logic';

describe('layoutMode', () => {
  test('幅 640px 以上かつ高さ 480px 以上なら標準、それ以外はコンパクト', () => {
    expect(layoutMode(640, 480)).toBe('standard');
    expect(layoutMode(1200, 800)).toBe('standard');
    expect(layoutMode(639.5, 800)).toBe('compact');
    expect(layoutMode(1200, 479)).toBe('compact');
    expect(layoutMode(320, 568)).toBe('compact');
  });
});

describe('fitScale', () => {
  test('縦横比を保って描画エリアに収まる倍率。拡大はしない', () => {
    expect(fitScale(400, 300, 200, 100)).toBe(1);
    expect(fitScale(400, 300, 800, 300)).toBe(0.5);
    expect(fitScale(400, 300, 400, 600)).toBe(0.5);
  });

  test('描画エリアの大きさが 0 の場合は 0 未満にしない', () => {
    expect(fitScale(0, 0, 100, 100)).toBe(0);
  });
});

const key = (k: string, mods: Partial<KeyInput> = {}): KeyInput => ({
  key: k,
  code: /^[a-z]$/i.test(k) ? `Key${k.toUpperCase()}` : k,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  isComposing: false,
  inTextField: false,
  ...mods,
});

describe('decideShortcut', () => {
  test('macOS では Cmd、それ以外では Ctrl を Mod とする', () => {
    expect(decideShortcut(key('z', { metaKey: true }), true)).toBe('undo');
    expect(decideShortcut(key('Z', { metaKey: true, shiftKey: true }), true)).toBe('redo');
    expect(decideShortcut(key('z', { ctrlKey: true }), true)).toBeNull();
    expect(decideShortcut(key('z', { ctrlKey: true }), false)).toBe('undo');
    expect(decideShortcut(key('Z', { ctrlKey: true, shiftKey: true }), false)).toBe('redo');
    expect(decideShortcut(key('z', { metaKey: true }), false)).toBeNull();
  });

  test('Ctrl + Y は macOS 以外でのみやり直す', () => {
    expect(decideShortcut(key('y', { ctrlKey: true }), false)).toBe('redo');
    expect(decideShortcut(key('y', { ctrlKey: true }), true)).toBeNull();
    expect(decideShortcut(key('y', { metaKey: true }), true)).toBeNull();
  });

  test('B / E でツールを切り替え、Esc で閉じる。大文字・小文字は区別しない', () => {
    expect(decideShortcut(key('b'), false)).toBe('pen');
    expect(decideShortcut(key('E'), true)).toBe('eraser');
    expect(decideShortcut(key('Escape'), false)).toBe('escape');
  });

  test('上表にない修飾キーが押されている場合は扱わない', () => {
    expect(decideShortcut(key('b', { shiftKey: true }), false)).toBeNull();
    expect(decideShortcut(key('b', { ctrlKey: true }), false)).toBeNull();
    expect(decideShortcut(key('z', { ctrlKey: true, altKey: true }), false)).toBeNull();
    expect(decideShortcut(key('z', { ctrlKey: true, metaKey: true }), false)).toBeNull();
    expect(decideShortcut(key('Escape', { ctrlKey: true }), false)).toBeNull();
  });

  test('IME で変換中、またはテキストの入力欄では扱わない', () => {
    expect(decideShortcut(key('z', { ctrlKey: true, isComposing: true }), false)).toBeNull();
    expect(decideShortcut(key('b', { inTextField: true }), false)).toBeNull();
    expect(decideShortcut(key('Escape', { inTextField: true }), false)).toBeNull();
  });

  test('ラテン文字以外のキー配列では、物理キーの位置(code)で判定する', () => {
    expect(decideShortcut({ ...key('z', { ctrlKey: true }), key: 'я' }, false)).toBe('undo');
    expect(decideShortcut({ ...key('b'), key: 'и' }, false)).toBe('pen');
  });

  test('ラテン文字の配列では、key の文字で判定する(配列による位置の違いを考慮する)', () => {
    // AZERTY 配列では、Z の文字は KeyW の位置にある
    expect(decideShortcut({ ...key('z', { ctrlKey: true }), code: 'KeyW' }, false)).toBe('undo');
    expect(decideShortcut({ ...key('w', { ctrlKey: true }), code: 'KeyZ' }, false)).toBeNull();
  });
});

describe('layerActions', () => {
  const layers = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

  test('中間のレイヤーでは、すべての操作が有効', () => {
    expect(layerActions(layers, 'b', false)).toEqual({
      add: true,
      duplicate: true,
      remove: true,
      mergeDown: true,
      moveUp: true,
      moveDown: true,
      edit: true,
    });
  });

  test('最背面では統合と下へ移動、最前面では上へ移動を無効にする', () => {
    expect(layerActions(layers, 'a', false)).toMatchObject({
      mergeDown: false,
      moveDown: false,
      moveUp: true,
    });
    expect(layerActions(layers, 'c', false)).toMatchObject({
      mergeDown: true,
      moveDown: true,
      moveUp: false,
    });
  });

  test('レイヤーが 1 枚の場合は削除を無効にする', () => {
    expect(layerActions([{ id: 'a' }], 'a', false)).toEqual({
      add: true,
      duplicate: true,
      remove: false,
      mergeDown: false,
      moveUp: false,
      moveDown: false,
      edit: true,
    });
  });

  test('読み取り専用モードでは、すべての操作を無効にする', () => {
    expect(layerActions(layers, 'b', true)).toEqual({
      add: false,
      duplicate: false,
      remove: false,
      mergeDown: false,
      moveUp: false,
      moveDown: false,
      edit: false,
    });
  });
});

describe('表示値の変換', () => {
  test('線の太さは 1〜100 の整数に丸めて表示する', () => {
    expect(displayLineWidth(4)).toBe(4);
    expect(displayLineWidth(2.6)).toBe(3);
    expect(displayLineWidth(0.2)).toBe(1);
    expect(displayLineWidth(250)).toBe(100);
  });

  test('不透明度は 0〜100 の整数(%)', () => {
    expect(opacityToPercent(1)).toBe(100);
    expect(opacityToPercent(0.333)).toBe(33);
    expect(opacityToPercent(0)).toBe(0);
    expect(percentToOpacity(45)).toBe(0.45);
    expect(percentToOpacity(100)).toBe(1);
  });

  test('ブラウザが正規化した色を、透明度を除いた #rrggbb(小文字)にする', () => {
    expect(hexColor('#FF8800')).toBe('#ff8800');
    expect(hexColor('rgba(255, 0, 16, 0.5)')).toBe('#ff0010');
    expect(hexColor('rgb(1, 2, 3)')).toBe('#010203');
    expect(hexColor('rgba(0, 0, 0, 0)')).toBe('#000000');
  });

  test('解釈できない値は #000000', () => {
    expect(hexColor('color(display-p3 1 0 0)')).toBe('#000000');
  });
});

describe('validateColorScheme', () => {
  test('auto / light / dark のいずれか', () => {
    expect(validateColorScheme('dark')).toBe('dark');
    expect(() => validateColorScheme(1)).toThrow(TypeError);
    expect(() => validateColorScheme('system')).toThrow(RangeError);
  });
});

describe('nextToolbarIndex', () => {
  test('左から右の言語では、→ で次、← で前に移動し、端では反対側に回り込む', () => {
    expect(nextToolbarIndex(0, 5, 'ArrowRight', false)).toBe(1);
    expect(nextToolbarIndex(4, 5, 'ArrowRight', false)).toBe(0);
    expect(nextToolbarIndex(0, 5, 'ArrowLeft', false)).toBe(4);
  });

  test('右から左の言語では、矢印の向きを反転する', () => {
    expect(nextToolbarIndex(0, 5, 'ArrowLeft', true)).toBe(1);
    expect(nextToolbarIndex(0, 5, 'ArrowRight', true)).toBe(4);
  });

  test('Home で先頭、End で末尾。それ以外のキーは null', () => {
    expect(nextToolbarIndex(3, 5, 'Home', false)).toBe(0);
    expect(nextToolbarIndex(1, 5, 'End', true)).toBe(4);
    expect(nextToolbarIndex(1, 5, 'ArrowDown', false)).toBeNull();
    expect(nextToolbarIndex(1, 5, 'Tab', false)).toBeNull();
  });
});
