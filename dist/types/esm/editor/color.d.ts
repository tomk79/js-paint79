/**
 * CSS カラーを、透明度を除いた #rrggbb にする関数を作る。色の正規化はブラウザ(canvas)に任せる。
 * 描画色の見本と、カラーコードの欄の表示に使う
 */
export declare function createHexConverter(): (color: string) => string;
