// 描画色の表示用の変換(DOM 依存)。仕様: docs/specs/editor.md の「ツールバー」の「描画色」
import { hexColor } from './logic.js';

/**
 * CSS カラーを、透明度を除いた #rrggbb にする関数を作る。色の正規化はブラウザ(canvas)に任せる。
 * 描画色の見本と、カラーコードの欄の表示に使う
 */
export function createHexConverter(): (color: string) => string {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const probe = canvas.getContext('2d', { willReadFrequently: true });
  return (color: string): string => {
    if (!probe) return '#000000';
    probe.fillStyle = '#000000';
    probe.fillStyle = color;
    const normalized = String(probe.fillStyle);
    if (/^(#|rgba?\()/i.test(normalized)) return hexColor(normalized);
    // ブラウザによっては、広色域や他の色空間の色(color(display-p3 …)、oklch() 等)を指定した形式のまま
    // 直列化する。その場合は、sRGB のキャンバスに塗って、変換された画素の値を読む。
    // 透明な色は塗っても色が残らないため、相対カラー構文で透明度を 1 にしてから塗る
    // (相対カラー構文に対応しないブラウザでは代入が無視されるため、元の色のまま塗る)
    probe.fillStyle = '#000000';
    probe.fillStyle = `color(from ${color} srgb r g b / 1)`;
    if (String(probe.fillStyle) === '#000000') probe.fillStyle = normalized;
    probe.clearRect(0, 0, 1, 1);
    probe.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
    return a === 0 ? '#000000' : hexColor(`rgb(${r}, ${g}, ${b})`);
  };
}
