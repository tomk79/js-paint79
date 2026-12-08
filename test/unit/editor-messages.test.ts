import { describe, expect, test } from 'vitest';
import { MESSAGE_KEYS, message, type MessageKey } from '../../src/editor/messages';
import { LOCALES } from '../../src/model/locale';

// docs/specs/editor.md の「UI の文言」の表
const SPEC: Record<MessageKey, [string, string]> = {
  toolbar: ['ツールバー', 'Toolbar'],
  pen: ['ペン', 'Pen'],
  eraser: ['消しゴム', 'Eraser'],
  color: ['描画色', 'Color'],
  lineWidth: ['線の太さ', 'Line width'],
  undo: ['元に戻す', 'Undo'],
  redo: ['やり直す', 'Redo'],
  layers: ['レイヤー', 'Layers'],
  more: ['その他', 'More'],
  drawingArea: ['描画エリア', 'Drawing area'],
  addLayer: ['レイヤーを追加', 'Add layer'],
  duplicateLayer: ['レイヤーを複製', 'Duplicate layer'],
  removeLayer: ['レイヤーを削除', 'Delete layer'],
  mergeDown: ['下のレイヤーと統合', 'Merge down'],
  moveUp: ['上へ移動', 'Move up'],
  moveDown: ['下へ移動', 'Move down'],
  rename: ['名前を変更', 'Rename'],
  layerName: ['レイヤー名', 'Layer name'],
  showLayer: ['{name} を表示', 'Show {name}'],
  lock: ['ロック', 'Lock'],
  opacity: ['不透明度', 'Opacity'],
  blendMode: ['合成モード', 'Blend mode'],
  close: ['閉じる', 'Close'],
  ok: ['決定', 'OK'],
  cancel: ['キャンセル', 'Cancel'],
  'blend.normal': ['通常', 'Normal'],
  'blend.multiply': ['乗算', 'Multiply'],
  'blend.screen': ['スクリーン', 'Screen'],
  'blend.overlay': ['オーバーレイ', 'Overlay'],
  'blend.darken': ['比較(暗)', 'Darken'],
  'blend.lighten': ['比較(明)', 'Lighten'],
  zoom: ['表示倍率', 'Zoom'],
  zoomLevel: ['表示倍率 {value}', 'Zoom {value}'],
  zoomIn: ['拡大', 'Zoom in'],
  zoomOut: ['縮小', 'Zoom out'],
  zoomFit: ['画面に合わせる', 'Fit to screen'],
};

describe('UI の文言', () => {
  test('項目は仕様の表と同じ', () => {
    expect([...MESSAGE_KEYS].sort()).toEqual(Object.keys(SPEC).sort());
  });

  test.each(MESSAGE_KEYS)('%s の日本語と英語は仕様のとおり', (key) => {
    expect(message('ja', key)).toBe(SPEC[key][0]);
    expect(message('en', key)).toBe(SPEC[key][1]);
  });

  test.each(LOCALES)('%s にはすべての項目の文言がある', (locale) => {
    for (const key of MESSAGE_KEYS) {
      expect(message(locale, key).trim(), key).not.toBe('');
    }
    expect(message(locale, 'showLayer')).toContain('{name}');
    expect(message(locale, 'zoomLevel')).toContain('{value}');
  });

  test('{name} を置き換える', () => {
    expect(message('ja', 'showLayer', { name: '線画' })).toBe('線画 を表示');
    expect(message('en', 'showLayer', { name: '$&' })).toBe('Show $&');
  });
});
