# 変更履歴

`@tomk79/paint79` の利用者に影響する変更を記録します。

## 未リリース

### 互換性のない変更

- **キャンバスサイズ・座標・線の太さを、CSS ピクセルではなく画像のピクセルで扱うようにしました。** 0.1.0 では、同じ値でも端末の `devicePixelRatio` によって画像のピクセル数が変わっていました。今後は、同じ値はどの端末でも同じ画像を表します
  - コンストラクタの `width` / `height`(`Paint79Editor` を含む)と `resize()` の引数は、画像のピクセル数(正の整数)です。小数を指定すると `RangeError` になります。省略した場合は、親要素の大きさ × `pixelRatio` で、これまでどおり親要素いっぱいに表示されます
  - `strokestart` イベントの `x` / `y` と、`lineWidth`(`setLineWidth()` 等)は、画像のピクセル単位です
  - `pixelRatio` は、canvas 要素を表示する大きさ(`キャンバスサイズ ÷ pixelRatio` CSS ピクセル)だけを決める値になりました。ドキュメントの内容には影響しません
  - 移行: これまでと同じ大きさの画像を作るには、`width` / `height` / `lineWidth` / 座標に、0.1.0 で使っていた `pixelRatio` を掛けた値を指定してください。`pixelRatio: 1` を指定していた場合は、変更の必要はありません
- `open()` で Paint79 PNG を開くと、保存時のピクセルサイズのまま読み込むようにしました。0.1.0 では、読み込む側の `pixelRatio` が保存時と異なる場合に拡大・縮小していました
- `exportPNG()` が書き出すヘッダーの `pixelRatio` は常に `1`、`width` / `height` はピクセル数になりました(形式バージョンは 1 のままです。0.1.0 が書き出したファイルも読み込めます)
- `exportPSD()` が書き出す解像度を、72 × `pixelRatio` ppi から 72 ppi に固定しました
- `resize()` の基準点の既定値を、左上から中央に変更しました。これまでと同じ動作にするには、`{ anchor: 'top-left' }` を指定してください

### 機能

- `resize()` に `options` を追加しました。`mode: 'scale'` で全体を拡大・縮小でき(補間方法は `interpolation` で `'smooth'` / `'nearest'` から選べます)、`anchor` で余白を足す・端を切るときの基準点を 9 方向から選べます。変更後のサイズが上限(レイヤー数 × 幅 × 高さが 16384 × 16384)を超える場合は `RangeError` を投げます
- 現在のキャンバスサイズを返す `getSize()` を追加しました
- `Paint79Editor` に、キャンバスサイズを変更する「画像サイズ」のダイアログを追加しました

- 既定のレイヤー名(新しいレイヤー、複製したレイヤー、PSD の背景レイヤー)を 16 言語で付けられるようにしました。言語は `locale` オプションと `setLocale()` で指定し、`getLocale()` で取得します。`locale` の既定値は `'ja'` で、指定しない場合の名前は 0.1.0 と同じです
- 読み取り専用モードかどうかを返す `isReadOnly()` と、切り替わったときに発生する `readonlychange` イベントを追加しました
- ツールバーとレイヤーパネルを備えた標準の UI、`Paint79Editor` を追加しました(`@tomk79/paint79/editor`、`dist/paint79-editor.mjs`、`dist/paint79-editor.js`)
  - 親要素の大きさ(コンテナクエリ)に応じて、標準レイアウトとコンパクトレイアウトを切り替えます
  - UI の文言は 16 言語に対応し、アラビア語・ウルドゥー語では UI を左右反転します
  - 配色は OS の設定に従うほか、`colorScheme` で明るい配色・暗い配色に固定できます
  - キーボード操作とショートカットに対応します

## 0.1.0 (2026-11-21)

初めての公開です。

### 機能

- ブラウザ上に canvas を展開し、マウス・タッチ・ペンで絵を描く UI を提供します(Pointer Events ベース)
  - ペンの筆圧に応じた線の太さ(`pressure`)
  - 受け付ける入力の種類の指定(`pointerTypes`)と、パームリジェクション(`palmRejection`)
  - 高解像度ディスプレイへの対応(`pixelRatio`)
- ペンと消しゴムのツール、描画色と線の太さの設定
- レイヤー: 追加・削除・複製・並べ替え・下のレイヤーとの統合・消去、名前・表示・不透明度・ロック・合成モード(`normal` / `multiply` / `screen` / `overlay` / `darken` / `lighten`)の設定
- アンドゥ/リドゥ(履歴の保持数は `historyLimit` で指定)
- キャンバスのサイズ変更、背景色の設定(透明も可)
- 保存形式 Paint79 PNG(形式バージョン 1): レイヤー情報を独自チャンク `paNT` として埋め込んだ PNG を `exportPNG()` で書き出し、`open()` でレイヤーを保持したまま編集を再開できます
- PSD の書き出し(`exportPSD()`)と読み込み(`open()`)
- 完成イメージの書き出し(`toBlob()` / `toDataURL()`)、画像をレイヤーとして読み込む `loadImage()`、Paint79 PNG かどうかを判定する `Paint79.hasData()`
- イベント: `strokestart`、`strokeend`、`change`、`historychange`、`toolchange`、`layerchange`
- 配布形式: ES Modules(`dist/paint79.mjs`)、UMD(`dist/paint79.js`、グローバル変数 `Paint79`)、TypeScript の型定義(ESM 用・CommonJS 用)

### 既知の制限

- PSD の統合画像が ZIP で圧縮されている場合、統合画像を読み込めません。統合画像を使うのは、レイヤーを持たない PSD と、レイヤーを読み込めない PSD を開く場合だけです。レイヤーの画像データは、ZIP で圧縮されていても読み込みます(詳細は [PSD の書き出しと読み込み](docs/specs/psd.md) を参照)
