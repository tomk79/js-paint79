import { describe, expect, test } from 'vitest';
import {
  aspectSize,
  parseSizeInput,
  decideShortcut,
  startsOperation,
  type OperationStartInput,
  selectionMenuState,
  nudgeOffset,
  pastePlan,
  pastePosition,
  isSelectionTool,
  displayLineWidth,
  fitScale,
  hexColor,
  layerActions,
  layoutMode,
  nextToolbarIndex,
  opacityToPercent,
  percentToOpacity,
  validateColorScheme,
  clampView,
  clampZoom,
  overflows,
  fitView,
  formatZoom,
  isHandKey,
  isPixelated,
  wheelPan,
  wheelZoomFactor,
  zoomAround,
  zoomStep,
  nextDrawingTool,
  brushFields,
  sliderValue,
  settingValue,
  brushDefaults,
  type KeyInput,
} from '../../src/editor/logic';
import { defaultBrushSettings } from '../../src/brush/settings';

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

describe('zoomStep', () => {
  test('拡大は現在より大きい段階のうち最小、縮小は現在より小さい段階のうち最大', () => {
    expect(zoomStep(1, 1)).toBe(1.5);
    expect(zoomStep(1, -1)).toBeCloseTo(2 / 3);
    expect(zoomStep(0.25, 1)).toBeCloseTo(1 / 3);
    expect(zoomStep(1 / 3, 1)).toBe(0.5);
    expect(zoomStep(12, 1)).toBe(16);
    expect(zoomStep(0.25, -1)).toBe(0.1);
  });

  test('段階の間にある場合も、隣の段階にする', () => {
    expect(zoomStep(0.7, 1)).toBe(1);
    expect(zoomStep(0.7, -1)).toBeCloseTo(2 / 3);
    expect(zoomStep(0.05, 1)).toBe(0.1);
    expect(zoomStep(20, -1)).toBe(16);
  });

  test('それ以上拡大・縮小できない場合は null', () => {
    expect(zoomStep(16, 1)).toBeNull();
    expect(zoomStep(20, 1)).toBeNull();
    expect(zoomStep(0.1, -1)).toBeNull();
    expect(zoomStep(0.05, -1)).toBeNull();
  });

  test('浮動小数点の誤差で、同じ段階に留まらない', () => {
    expect(zoomStep(0.6666666666666667, 1)).toBe(1);
    expect(zoomStep(0.33333333333333337, -1)).toBe(0.25);
  });
});

describe('clampView', () => {
  const area = { width: 400, height: 300 };
  const canvas = { width: 200, height: 100 };

  test('表示上の大きさが描画エリア以下の方向は、中央に配置する', () => {
    expect(clampView({ scale: 1, x: -50, y: 999 }, area, canvas)).toEqual({
      scale: 1,
      x: 100,
      y: 100,
    });
  });

  test('描画エリアより大きい方向は、余白が見えない範囲に収める', () => {
    // 表示上の大きさは 800 x 400
    expect(clampView({ scale: 4, x: 10, y: -500 }, area, canvas)).toEqual({
      scale: 4,
      x: 0,
      y: -100,
    });
    expect(clampView({ scale: 4, x: -150, y: -30 }, area, canvas)).toEqual({
      scale: 4,
      x: -150,
      y: -30,
    });
  });

  test('一方の方向だけ大きい場合は、方向ごとに扱う', () => {
    // 表示上の大きさは 500 x 250
    expect(clampView({ scale: 2.5, x: -200, y: 0 }, area, canvas)).toEqual({
      scale: 2.5,
      x: -100,
      y: 25,
    });
  });
});

describe('overflows', () => {
  test('表示上の大きさが描画エリアより大きいか。浮動小数点の誤差ははみ出しとみなさない', () => {
    expect(overflows(300, 1, 200)).toBe(true);
    expect(overflows(200, 1, 200)).toBe(false);
    // 画面に合わせた倍率(217 / 300)で表示すると、計算上わずかに 217 を超える
    expect(300 * (217 / 300)).toBeGreaterThan(217);
    expect(overflows(300, 217 / 300, 217)).toBe(false);
  });

  test('clampView も同じ基準で中央に配置する', () => {
    const v = clampView(
      { scale: 217 / 300, x: -5, y: 0 },
      { width: 217, height: 500 },
      {
        width: 300,
        height: 100,
      },
    );
    expect(v.x).toBeCloseTo(0, 9);
  });
});

describe('zoomAround', () => {
  test('指定した点にあるキャンバス上の点が、拡縮の後も同じ位置に表示される', () => {
    const before = { scale: 1, x: 100, y: 50 };
    const after = zoomAround(before, 2, 150, 70);
    expect(after.scale).toBe(2);
    // (150, 70) に表示されていたキャンバス上の点 (50, 20)
    expect(after.x + 50 * 2).toBeCloseTo(150);
    expect(after.y + 20 * 2).toBeCloseTo(70);
  });
});

describe('clampZoom', () => {
  test('10% 以上 1600% 以下に収める', () => {
    expect(clampZoom(0.05, 0.5)).toBe(0.1);
    expect(clampZoom(20, 0.5)).toBe(16);
    expect(clampZoom(3, 0.5)).toBe(3);
  });

  test('画面に合わせた倍率が 10% 未満の場合は、その倍率まで縮小できる', () => {
    expect(clampZoom(0.01, 0.04)).toBe(0.04);
    expect(clampZoom(0.06, 0.04)).toBe(0.06);
  });
});

describe('fitView', () => {
  test('縦横比を保って描画エリアに収め、中央に配置する。拡大はしない', () => {
    expect(fitView({ width: 400, height: 300 }, { width: 800, height: 300 })).toEqual({
      scale: 0.5,
      x: 0,
      y: 75,
    });
    expect(fitView({ width: 400, height: 300 }, { width: 200, height: 100 })).toEqual({
      scale: 1,
      x: 100,
      y: 100,
    });
  });
});

describe('wheelZoomFactor', () => {
  test('下に回すと縮小、上に回すと拡大する。逆向きに同じ量を回すと元に戻る', () => {
    const down = wheelZoomFactor(100, 0, 600);
    expect(down).toBeLessThan(1);
    expect(down).toBeGreaterThan(0.5);
    expect(down * wheelZoomFactor(-100, 0, 600)).toBeCloseTo(1);
  });

  test('行単位・ページ単位の回転量は、ピクセルに換算する', () => {
    expect(wheelZoomFactor(3, 1, 600)).toBeCloseTo(wheelZoomFactor(48, 0, 600));
    expect(wheelZoomFactor(1, 2, 600)).toBeCloseTo(wheelZoomFactor(600, 0, 600));
  });
});

describe('wheelPan', () => {
  test('回転量だけ表示位置を移動する(キャンバスは逆向きに動く)', () => {
    expect(wheelPan(10, 30, 0, false, 600)).toEqual({ dx: -10, dy: -30 });
    expect(wheelPan(0, 2, 1, false, 600)).toEqual({ dx: 0, dy: -32 });
  });

  test('Shift を押していて、横方向の回転量がない場合は、縦の回転量で横に移動する', () => {
    expect(wheelPan(0, 30, 0, true, 600)).toEqual({ dx: -30, dy: 0 });
    // ブラウザや OS が横方向に変換済みの場合は、そのまま使う
    expect(wheelPan(30, 0, 0, true, 600)).toEqual({ dx: -30, dy: 0 });
  });
});

describe('isPixelated', () => {
  test('内部解像度の 1 ピクセルが 2 デバイスピクセル以上に拡大される場合', () => {
    // 表示倍率 × devicePixelRatio / pixelRatio
    expect(isPixelated(2, 1, 1)).toBe(true);
    expect(isPixelated(1.5, 1, 1)).toBe(false);
    expect(isPixelated(2, 1, 2)).toBe(false);
    expect(isPixelated(4, 1, 2)).toBe(true);
    expect(isPixelated(1, 2, 1)).toBe(true);
  });
});

describe('formatZoom', () => {
  test('百分率の整数(四捨五入)で、言語の書式に従う', () => {
    expect(formatZoom(1, 'ja')).toBe('100%');
    expect(formatZoom(1 / 3, 'en')).toBe('33%');
    expect(formatZoom(2 / 3, 'en')).toBe('67%');
    expect(formatZoom(16, 'en')).toBe('1,600%');
    expect(formatZoom(0.5, 'de')).toBe(
      new Intl.NumberFormat('de', { style: 'percent' }).format(0.5),
    );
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

  test('B / E / I でツールを切り替え、Esc で閉じる。大文字・小文字は区別しない', () => {
    expect(decideShortcut(key('b'), false)).toBe('pen');
    expect(decideShortcut(key('E'), true)).toBe('eraser');
    expect(decideShortcut(key('i'), false)).toBe('eyedropper');
    expect(decideShortcut(key('I'), true)).toBe('eyedropper');
    expect(decideShortcut(key('Escape'), false)).toBe('escape');
  });

  test('Shift + B で描画ツールを切り替える', () => {
    expect(decideShortcut(key('B', { shiftKey: true }), false)).toBe('drawingTool');
    expect(decideShortcut(key('b', { shiftKey: true }), true)).toBe('drawingTool');
  });

  test('上表にない修飾キーが押されている場合は扱わない', () => {
    expect(decideShortcut(key('e', { shiftKey: true }), false)).toBeNull();
    expect(decideShortcut(key('B', { shiftKey: true, ctrlKey: true }), false)).toBeNull();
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

  test('Mod + + / = / ; で拡大する。Shift を押していてもよい', () => {
    expect(decideShortcut(key('=', { metaKey: true }), true)).toBe('zoomIn');
    expect(decideShortcut(key('+', { metaKey: true, shiftKey: true }), true)).toBe('zoomIn');
    expect(decideShortcut(key(';', { ctrlKey: true }), false)).toBe('zoomIn');
    expect(decideShortcut(key('+', { ctrlKey: true, shiftKey: true }), false)).toBe('zoomIn');
    expect(decideShortcut(key('=', { ctrlKey: true }), true)).toBeNull();
    expect(decideShortcut(key('='), false)).toBeNull();
  });

  test('Mod + - で縮小、Mod + 0 で画面に合わせ、Mod + 1 で 100% にする', () => {
    expect(decideShortcut(key('-', { ctrlKey: true }), false)).toBe('zoomOut');
    expect(decideShortcut(key('0', { metaKey: true, code: 'Digit0' }), true)).toBe('zoomFit');
    expect(decideShortcut(key('1', { ctrlKey: true, code: 'Digit1' }), false)).toBe('zoom100');
    expect(decideShortcut(key('0', { code: 'Digit0' }), false)).toBeNull();
    expect(decideShortcut(key('-', { ctrlKey: true, altKey: true }), false)).toBeNull();
  });

  test('縮小・画面に合わせる・100% は、Shift を押している場合は扱わない', () => {
    expect(decideShortcut(key('_', { ctrlKey: true, shiftKey: true }), false)).toBeNull();
    expect(
      decideShortcut(key(')', { ctrlKey: true, shiftKey: true, code: 'Digit0' }), false),
    ).toBeNull();
    expect(
      decideShortcut(key('!', { ctrlKey: true, shiftKey: true, code: 'Digit1' }), false),
    ).toBeNull();
  });

  test('テンキーの + - 0 1 も受け付ける', () => {
    expect(decideShortcut(key('+', { ctrlKey: true, code: 'NumpadAdd' }), false)).toBe('zoomIn');
    expect(decideShortcut(key('-', { ctrlKey: true, code: 'NumpadSubtract' }), false)).toBe(
      'zoomOut',
    );
    expect(decideShortcut(key('0', { ctrlKey: true, code: 'Numpad0' }), false)).toBe('zoomFit');
    expect(decideShortcut(key('1', { ctrlKey: true, code: 'Numpad1' }), false)).toBe('zoom100');
  });

  test('数字を Shift なしで入力できない配列(AZERTY 等)では、キーの位置で数字を判定する', () => {
    expect(decideShortcut(key('à', { ctrlKey: true, code: 'Digit0' }), false)).toBe('zoomFit');
    expect(decideShortcut(key('&', { metaKey: true, code: 'Digit1' }), true)).toBe('zoom100');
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

describe('decideShortcut(選択範囲)', () => {
  test('M / L / V で矩形選択・投げ縄・移動にする', () => {
    expect(decideShortcut(key('m'), false)).toBe('marquee');
    expect(decideShortcut(key('L'), true)).toBe('lasso');
    expect(decideShortcut(key('v'), false)).toBe('move');
    expect(decideShortcut(key('M', { shiftKey: true }), false)).toBeNull();
  });

  test('Mod + A / D / Shift + I で、すべてを選択・選択を解除・選択範囲を反転', () => {
    expect(decideShortcut(key('a', { metaKey: true }), true)).toBe('selectAll');
    expect(decideShortcut(key('d', { ctrlKey: true }), false)).toBe('deselect');
    expect(decideShortcut(key('I', { ctrlKey: true, shiftKey: true }), false)).toBe(
      'invertSelection',
    );
    expect(decideShortcut(key('i', { ctrlKey: true }), false)).toBeNull();
    expect(decideShortcut(key('A', { ctrlKey: true, shiftKey: true }), false)).toBeNull();
    expect(decideShortcut(key('D', { metaKey: true, shiftKey: true }), true)).toBeNull();
  });

  test('Mod + X / C / Shift + C / V / Shift + V で、カット・コピー・結合部分をコピー・ペースト', () => {
    expect(decideShortcut(key('x', { ctrlKey: true }), false)).toBe('cut');
    expect(decideShortcut(key('c', { metaKey: true }), true)).toBe('copy');
    expect(decideShortcut(key('C', { metaKey: true, shiftKey: true }), true)).toBe('copyMerged');
    expect(decideShortcut(key('v', { ctrlKey: true }), false)).toBe('paste');
    expect(decideShortcut(key('V', { ctrlKey: true, shiftKey: true }), false)).toBe('pasteInPlace');
    expect(decideShortcut(key('X', { ctrlKey: true, shiftKey: true }), false)).toBeNull();
    expect(decideShortcut(key('c', { ctrlKey: true }), true)).toBeNull();
  });

  test('Delete / Backspace で消去する(修飾キーなし)', () => {
    expect(decideShortcut(key('Delete'), false)).toBe('eraseSelection');
    expect(decideShortcut(key('Backspace'), true)).toBe('eraseSelection');
    expect(decideShortcut(key('Delete', { shiftKey: true }), false)).toBeNull();
    expect(decideShortcut(key('Backspace', { metaKey: true }), true)).toBeNull();
    expect(decideShortcut(key('Backspace', { inTextField: true }), false)).toBeNull();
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

describe('isHandKey', () => {
  test('修飾キーのない Space', () => {
    expect(isHandKey(key(' ', { code: 'Space' }))).toBe(true);
    expect(isHandKey(key('a'))).toBe(false);
  });

  test('修飾キーを押している場合、IME で変換中、テキストの入力欄では扱わない', () => {
    expect(isHandKey(key(' ', { code: 'Space', ctrlKey: true }))).toBe(false);
    expect(isHandKey(key(' ', { code: 'Space', metaKey: true }))).toBe(false);
    expect(isHandKey(key(' ', { code: 'Space', altKey: true }))).toBe(false);
    expect(isHandKey(key(' ', { code: 'Space', shiftKey: true }))).toBe(false);
    expect(isHandKey(key(' ', { code: 'Space', isComposing: true }))).toBe(false);
    expect(isHandKey(key(' ', { code: 'Space', inTextField: true }))).toBe(false);
  });
});

describe('画像サイズのダイアログ(docs/specs/editor.md の「画像サイズ」)', () => {
  test('parseSizeInput: 1 以上の整数だけを受け付ける', () => {
    expect(parseSizeInput('800')).toBe(800);
    expect(parseSizeInput(' 12 ')).toBe(12);
    expect(parseSizeInput('1')).toBe(1);
    for (const text of ['', '0', '-3', '1.5', '1e3', 'abc', '12px', '٣']) {
      expect(parseSizeInput(text), text).toBeNull();
    }
  });

  test('aspectSize: もう一方の値を、現在のキャンバスの縦横比から求める', () => {
    const current = { width: 800, height: 600 };
    expect(aspectSize('width', 400, current)).toBe(300);
    expect(aspectSize('height', 300, current)).toBe(400);
    // round(1001 × 600 ÷ 800) = round(750.75) = 751
    expect(aspectSize('width', 1001, current)).toBe(751);
  });

  test('aspectSize: 比率の浮動小数点の誤差で、ちょうど .5 の値を切り捨てない', () => {
    // round(15 × 49 ÷ 6) = round(122.5) = 123。15 × (49 ÷ 6) は 122.49999999999999 になる
    expect(aspectSize('width', 15, { width: 6, height: 49 })).toBe(123);
    expect(aspectSize('height', 15, { width: 49, height: 6 })).toBe(123);
  });

  test('aspectSize: 1 未満にはしない', () => {
    expect(aspectSize('width', 1, { width: 1000, height: 10 })).toBe(1);
    expect(aspectSize('height', 1, { width: 10, height: 1000 })).toBe(1);
  });
});

// docs/specs/editor.md の「スポイトの操作中」(開始の条件は docs/specs/api.md の「スポイト」)
describe('startsOperation', () => {
  const base: OperationStartInput = {
    tool: 'eyedropper',
    onCanvas: true,
    pointerType: 'mouse',
    button: 0,
    pointerTypes: ['mouse', 'touch', 'pen'],
    palmRejection: false,
    penDetected: false,
    activeType: null,
    readOnly: false,
    layerDrawable: true,
  };

  test('ツールがスポイトで、キャンバスを押した場合に操作が始まる', () => {
    expect(startsOperation(base)).toBe(true);
    expect(startsOperation({ ...base, tool: 'pen' })).toBe(false);
    expect(startsOperation({ ...base, onCanvas: false })).toBe(false);
  });

  test('マウスの主ボタン以外、pointerTypes に含まれないポインターでは始まらない', () => {
    expect(startsOperation({ ...base, button: 2 })).toBe(false);
    expect(startsOperation({ ...base, pointerType: 'pen', button: 2 })).toBe(true);
    expect(startsOperation({ ...base, pointerTypes: ['pen'] })).toBe(false);
    expect(startsOperation({ ...base, pointerType: '' })).toBe(false);
  });

  test('パームリジェクションで無視されるタッチでは始まらない', () => {
    const touch = { ...base, pointerType: 'touch', palmRejection: true };
    expect(startsOperation(touch)).toBe(true);
    expect(startsOperation({ ...touch, penDetected: true })).toBe(false);
  });

  test('ほかの操作中は始まらない。パームリジェクションでペンがタッチを置き換える場合だけ始まる', () => {
    expect(startsOperation({ ...base, activeType: 'mouse' })).toBe(false);
    const pen = { ...base, pointerType: 'pen', activeType: 'touch' };
    expect(startsOperation(pen)).toBe(false);
    expect(startsOperation({ ...pen, palmRejection: true, penDetected: true })).toBe(true);
  });

  test('矩形選択・投げ縄は、読み取り専用モードや描画できないレイヤーでも始まる', () => {
    for (const tool of ['marquee', 'lasso']) {
      expect(startsOperation({ ...base, tool })).toBe(true);
      expect(startsOperation({ ...base, tool, readOnly: true, layerDrawable: false })).toBe(true);
      expect(startsOperation({ ...base, tool, button: 2 })).toBe(false);
    }
  });

  test('移動は、読み取り専用モードでなく、レイヤーに描画できる場合だけ始まる', () => {
    expect(startsOperation({ ...base, tool: 'move' })).toBe(true);
    expect(startsOperation({ ...base, tool: 'move', readOnly: true })).toBe(false);
    expect(startsOperation({ ...base, tool: 'move', layerDrawable: false })).toBe(false);
    // スポイトは、読み取り専用モードでも始まる
    expect(startsOperation({ ...base, readOnly: true, layerDrawable: false })).toBe(true);
  });
});

describe('isSelectionTool', () => {
  test('矩形選択・投げ縄・移動を選択ツールとする', () => {
    expect(['marquee', 'lasso', 'move', 'pen', 'eyedropper'].map(isSelectionTool)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('selectionMenuState', () => {
  const base = { hasSelection: true, outside: false, readOnly: false, layerDrawable: true };

  test('すべての条件を満たす場合は、すべて有効', () => {
    expect(selectionMenuState(base)).toEqual({
      selectAll: true,
      deselect: true,
      invertSelection: true,
      cut: true,
      copy: true,
      copyMerged: true,
      paste: true,
      pasteInPlace: true,
      eraseSelection: true,
    });
  });

  test('選択範囲がない場合は、選択を解除・反転・消去を無効にする(カット・コピーはキャンバス全体)', () => {
    expect(selectionMenuState({ ...base, hasSelection: false })).toMatchObject({
      deselect: false,
      invertSelection: false,
      eraseSelection: false,
      cut: true,
      copy: true,
    });
  });

  test('選択範囲がすべてキャンバスの外にある場合は、カット・コピー・消去を無効にする', () => {
    expect(selectionMenuState({ ...base, outside: true })).toMatchObject({
      deselect: true,
      cut: false,
      copy: false,
      copyMerged: false,
      eraseSelection: false,
      paste: true,
    });
  });

  test('読み取り専用モードでは、カット・ペースト・消去を無効にする', () => {
    expect(selectionMenuState({ ...base, readOnly: true })).toEqual({
      selectAll: true,
      deselect: true,
      invertSelection: true,
      cut: false,
      copy: true,
      copyMerged: true,
      paste: false,
      pasteInPlace: false,
      eraseSelection: false,
    });
  });

  test('アクティブレイヤーがロック・非表示の場合は、カット・消去を無効にする', () => {
    expect(selectionMenuState({ ...base, layerDrawable: false })).toMatchObject({
      cut: false,
      eraseSelection: false,
      copy: true,
      paste: true,
    });
  });
});

describe('nudgeOffset', () => {
  test('矢印キーで 1 ピクセル、Shift を押すと 10 ピクセル動かす', () => {
    expect(nudgeOffset(key('ArrowLeft'))).toEqual({ dx: -1, dy: 0 });
    expect(nudgeOffset(key('ArrowRight'))).toEqual({ dx: 1, dy: 0 });
    expect(nudgeOffset(key('ArrowUp'))).toEqual({ dx: 0, dy: -1 });
    expect(nudgeOffset(key('ArrowDown', { shiftKey: true }))).toEqual({ dx: 0, dy: 10 });
  });

  test('ほかのキー、上表にない修飾キー、IME の変換中、テキストの入力欄では扱わない', () => {
    expect(nudgeOffset(key('a'))).toBeNull();
    expect(nudgeOffset(key('ArrowLeft', { ctrlKey: true }))).toBeNull();
    expect(nudgeOffset(key('ArrowLeft', { metaKey: true }))).toBeNull();
    expect(nudgeOffset(key('ArrowLeft', { altKey: true }))).toBeNull();
    expect(nudgeOffset(key('ArrowLeft', { isComposing: true }))).toBeNull();
    expect(nudgeOffset(key('ArrowLeft', { inTextField: true }))).toBeNull();
  });
});

describe('pastePlan', () => {
  test('同じ位置にペーストで、エディタの中の画像があれば、それを保存した位置に貼る', () => {
    expect(pastePlan(true, { synced: true })).toBe('internalInPlace');
    expect(pastePlan(true, { synced: false })).toBe('internalInPlace');
  });

  test('エディタの中の画像をシステムに書き込めなかった場合は、その画像を貼る', () => {
    expect(pastePlan(false, { synced: false })).toBe('internal');
  });

  test('それ以外は、システムのクリップボードの画像を先に探す', () => {
    expect(pastePlan(false, { synced: true })).toBe('system');
    expect(pastePlan(false, null)).toBe('system');
    expect(pastePlan(true, null)).toBe('system');
  });
});

describe('pastePosition', () => {
  test('画像の中心を、描画エリアの中央に表示しているキャンバス上の点に合わせる', () => {
    // 描画エリア 400 x 300 の中央 (200, 150) は、キャンバスの CSS 座標 ((200 - 50) / 2, (150 - 30) / 2)
    const view = { scale: 2, x: 50, y: 30 };
    const area = { width: 400, height: 300 };
    expect(pastePosition(view, area, 1, { width: 20, height: 11 })).toEqual({ x: 65, y: 54 });
    // pixelRatio が 2 なら、キャンバスのピクセル座標は 2 倍
    expect(pastePosition(view, area, 2, { width: 20, height: 11 })).toEqual({ x: 140, y: 114 });
  });
});

describe('nextDrawingTool', () => {
  test('ペン → 鉛筆 → Gペン → 水彩 → ペン の順。それ以外のツールからはペン', () => {
    expect(nextDrawingTool('pen')).toBe('pencil');
    expect(nextDrawingTool('pencil')).toBe('gpen');
    expect(nextDrawingTool('gpen')).toBe('watercolor');
    expect(nextDrawingTool('watercolor')).toBe('pen');
    expect(nextDrawingTool('eraser')).toBe('pen');
    expect(nextDrawingTool('eyedropper')).toBe('pen');
  });
});

describe('ブラシの設定のスライダー', () => {
  test('項目は、仕様の表の順に並べる', () => {
    expect(brushFields('pencil').map((f) => f.key)).toEqual([
      'opacity',
      'sizePressure',
      'opacityPressure',
      'smoothing',
      'grain',
      'tilt',
    ]);
    expect(brushFields('gpen').map((f) => f.key)).toEqual([
      'opacity',
      'sizePressure',
      'opacityPressure',
      'smoothing',
      'taperStart',
      'taperEnd',
    ]);
    expect(brushFields('watercolor').map((f) => f.key)).toEqual([
      'opacity',
      'sizePressure',
      'opacityPressure',
      'smoothing',
      'water',
      'mixing',
      'edge',
      'granulation',
      'tilt',
    ]);
  });

  test('0〜1 の項目は 0〜100 の百分率、入り・抜きは 0〜200 のピクセル数', () => {
    const [opacity] = brushFields('gpen');
    expect(opacity).toMatchObject({
      key: 'opacity',
      label: 'brush.opacity',
      min: 0,
      max: 100,
      unit: 'percent',
    });
    const taper = brushFields('gpen').find((f) => f.key === 'taperEnd')!;
    expect(taper).toMatchObject({ label: 'brush.taperEnd', min: 0, max: 200, unit: 'pixels' });
  });

  test('スライダーの値は、範囲内で最も近い整数の刻み', () => {
    expect(sliderValue(0.456, 'percent')).toBe(46);
    expect(sliderValue(1, 'percent')).toBe(100);
    expect(sliderValue(12.4, 'pixels')).toBe(12);
    expect(sliderValue(500, 'pixels')).toBe(200);
  });

  test('スライダーで選んだ値 n は、百分率なら n / 100 として渡す', () => {
    expect(settingValue(46, 'percent')).toBe(0.46);
    expect(settingValue(30, 'pixels')).toBe(30);
  });

  test('「標準に戻す」の値は、ライブラリの既定値と同じ', () => {
    for (const tool of ['pencil', 'gpen', 'watercolor'] as const) {
      expect(brushDefaults(tool)).toEqual(defaultBrushSettings(tool));
    }
  });
});
