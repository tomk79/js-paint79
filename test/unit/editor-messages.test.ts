import { describe, expect, test } from 'vitest';
import { MESSAGE_KEYS, message, type MessageKey } from '../../src/editor/messages';
import { LOCALES } from '../../src/model/locale';

// docs/specs/editor.md の「UI の文言」の表
const SPEC: Record<MessageKey, [string, string]> = {
  toolbar: ['ツールバー', 'Toolbar'],
  pen: ['ペン', 'Pen'],
  eraser: ['消しゴム', 'Eraser'],
  eyedropper: ['スポイト', 'Eyedropper'],
  marquee: ['矩形選択', 'Rectangle select'],
  lasso: ['投げ縄', 'Lasso'],
  move: ['移動', 'Move'],
  selectionTools: ['選択ツール', 'Selection tools'],
  selection: ['選択範囲', 'Selection'],
  selectAll: ['すべてを選択', 'Select all'],
  deselect: ['選択を解除', 'Deselect'],
  invertSelection: ['選択範囲を反転', 'Invert selection'],
  cut: ['カット', 'Cut'],
  copy: ['コピー', 'Copy'],
  copyMerged: ['結合部分をコピー', 'Copy merged'],
  paste: ['ペースト', 'Paste'],
  pasteInPlace: ['同じ位置にペースト', 'Paste in place'],
  eraseSelection: ['消去', 'Clear'],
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
  imageSize: ['画像サイズ', 'Image size'],
  currentSize: ['現在のサイズ: {width} × {height} px', 'Current size: {width} × {height} px'],
  width: ['幅', 'Width'],
  height: ['高さ', 'Height'],
  keepAspectRatio: ['縦横比を保つ', 'Keep aspect ratio'],
  resizeMethod: ['方法', 'Method'],
  'resize.scale': ['拡大・縮小', 'Scale'],
  'resize.canvas': ['余白を足す・端を切る', 'Extend or crop'],
  interpolation: ['補間', 'Interpolation'],
  'interpolation.smooth': ['なめらか', 'Smooth'],
  'interpolation.nearest': ['ドット(補間しない)', 'Nearest neighbor'],
  anchor: ['基準点', 'Anchor'],
  'anchor.top-left': ['左上', 'Top left'],
  'anchor.top': ['上', 'Top'],
  'anchor.top-right': ['右上', 'Top right'],
  'anchor.left': ['左', 'Left'],
  'anchor.center': ['中央', 'Center'],
  'anchor.right': ['右', 'Right'],
  'anchor.bottom-left': ['左下', 'Bottom left'],
  'anchor.bottom': ['下', 'Bottom'],
  'anchor.bottom-right': ['右下', 'Bottom right'],
  invalidSize: ['1 以上の整数を入力してください', 'Enter a whole number of 1 or more'],
  sizeTooLarge: ['画像が大きすぎるため、変更できません', 'The image is too large to resize'],
  palette: ['パレット', 'Palette'],
  standardPalette: ['標準', 'Standard'],
  currentColor: ['現在の色', 'Current color'],
  colorCode: ['カラーコード', 'Color code'],
  invalidColorCode: ['#rrggbb の形式で入力してください', 'Enter a color code such as #rrggbb'],
  editPalette: ['編集', 'Edit'],
  newPalette: ['新しいパレット', 'New palette'],
  paletteCopyName: ['{name} のコピー', 'Copy of {name}'],
  editPaletteHeading: ['パレットを編集', 'Edit palette'],
  paletteName: ['パレット名', 'Palette name'],
  resetPalette: ['標準に戻す', 'Reset to standard'],
  delete: ['削除', 'Delete'],
  save: ['保存', 'Save'],
  loading: ['読み込み中', 'Loading'],
  paletteImageError: ['このパレットを読み込めません', 'This palette could not be loaded'],
  paletteSetError: ['パレットを読み込めません', 'The palettes could not be loaded'],
  confirmDiscard: ['変更を破棄しますか？', 'Discard your changes?'],
  discard: ['破棄', 'Discard'],
  keepEditing: ['編集を続ける', 'Keep editing'],
  confirmDeletePalette: ['「{name}」を削除しますか？', 'Delete "{name}"?'],
  confirmResetPalette: [
    '標準パレットに戻しますか？ 元に戻す履歴も消えます。',
    'Reset to the standard palette? The undo history will also be cleared.',
  ],
  paletteLimit: ['パレットは {max} 個までです', 'You can have up to {max} palettes'],
  paletteSetTooLarge: [
    'パレットが大きすぎるため保存できません',
    'The palettes are too large to save',
  ],
  paletteImageNotEditable: [
    'このパレットの画像を編集できません',
    'This palette image cannot be edited',
  ],
  paletteImageTooLarge: [
    'パレットの画像は幅・高さとも {max} ピクセルまでです',
    'Palette images can be up to {max} pixels wide and high',
  ],
  pencil: ['鉛筆', 'Pencil'],
  gpen: ['Gペン', 'G-pen'],
  watercolor: ['水彩', 'Watercolor'],
  drawingTools: ['描画ツール', 'Drawing tools'],
  brushSettings: ['ブラシの設定', 'Brush settings'],
  'brush.opacity': ['濃さ', 'Opacity'],
  'brush.sizePressure': ['筆圧で太さを変える', 'Pressure to size'],
  'brush.opacityPressure': ['筆圧で濃さを変える', 'Pressure to opacity'],
  'brush.smoothing': ['手ブレ補正', 'Stabilization'],
  'brush.grain': ['紙の凹凸', 'Paper grain'],
  'brush.tilt': ['傾き', 'Tilt'],
  'brush.taperStart': ['入り', 'Taper in'],
  'brush.taperEnd': ['抜き', 'Taper out'],
  'brush.water': ['水の量', 'Water'],
  'brush.mixing': ['混色', 'Color mixing'],
  'brush.edge': ['縁の色溜まり', 'Edge darkening'],
  'brush.granulation': ['色むら', 'Granulation'],
  resetBrush: ['標準に戻す', 'Reset to default'],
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
    expect(message(locale, 'currentSize')).toContain('{width}');
    expect(message(locale, 'currentSize')).toContain('{height}');
    expect(message(locale, 'paletteCopyName')).toContain('{name}');
    expect(message(locale, 'confirmDeletePalette')).toContain('{name}');
    expect(message(locale, 'paletteLimit')).toContain('{max}');
    expect(message(locale, 'paletteImageTooLarge')).toContain('{max}');
  });

  test('{name} を置き換える', () => {
    expect(message('ja', 'showLayer', { name: '線画' })).toBe('線画 を表示');
    expect(message('en', 'showLayer', { name: '$&' })).toBe('Show $&');
  });
});
