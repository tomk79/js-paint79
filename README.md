# @tomk79/paint79

ブラウザ上に canvas を展開し、マウス・指(タッチ)・ペンデバイスで絵を描くための UI を提供する JavaScript ライブラリです。

> **Note:** 本ライブラリは開発中です。API は実装状況により変更される可能性があります。

## デモ

ブラウザで試せます。iPad 等のタッチ・ペンデバイスでも動作を確認できます。

- [標準の UI(Paint79Editor)のデモ](https://tomk79.github.io/js-paint79/demo/editor.html)
- [Paint79 本体のデモ](https://tomk79.github.io/js-paint79/demo/)

デモは `develop` ブランチの最新の状態から自動で公開しているため、npm で公開しているバージョンとは動作が異なる場合があります。

## 特徴

- Pointer Events ベースで、マウス・タッチ・ペンを統一的に扱います
- ペンの筆圧(`pressure`)に応じて線の太さを変化させられます
- 紙に描いたような質感の **ブラシ(鉛筆・Gペン・水彩)** を備えます。鉛筆は紙の凹凸に沿ってかすれ、Gペンは入りと抜きが細くなり、水彩はレイヤーの色と絵の具のように混ざって、にじんで乾きます。筆圧・傾き・動かす速さを描き味に反映し、ブラシごとに描き味を細かく調整できます
- レイヤーに対応します(追加・削除・並べ替え・表示切替・不透明度・合成モード)
- **レイヤー情報を埋め込んだ PNG** を保存形式とします。通常の画像ビューアでは全レイヤーを統合した完成イメージとして表示され、Paint79 で開くとレイヤーを保持したまま編集を再開できます
- Photoshop などの外部アプリケーションとの間で、レイヤーを保持した **PSD を書き出し・読み込みできます**
- キャンバスサイズ・座標・線の太さは、画像のピクセルで扱います。高解像度ディスプレイ(`devicePixelRatio`)でも、くっきり表示します
- キャンバスサイズを変更できます(余白を足す・端を切る、または拡大・縮小)
- アンドゥ/リドゥ、消しゴム、スポイト(キャンバスから色を拾う)に対応します
- Photoshop のような **範囲選択(矩形選択・投げ縄)** に対応します。選択範囲の追加・削除・反転、選択範囲の内側だけに描く制限、選択範囲の中の画素の移動(複製)、コピー・カット・消去・ペーストができます
- ツールバーとレイヤーパネルを備えた **標準の UI(`Paint79Editor`)** を、別のエントリポイントから利用できます。表示領域の大きさに合わせてレイアウトを切り替え、16 言語とダークモードに対応します
- インストールが必要な依存ライブラリはありません(PSD の読み込みのため、[ag-psd](https://github.com/Agamnentzar/ag-psd)(MIT ライセンス)をビルド成果物に同梱しています)

## インストール

### npm

```bash
npm install @tomk79/paint79
```

```js
import Paint79 from '@tomk79/paint79';
// 標準の UI(ツールバー・レイヤーパネル)を使う場合
import Paint79Editor from '@tomk79/paint79/editor';
```

Vite や webpack などのバンドラーを使う場合は、上記のように `@tomk79/paint79` から読み込めます。TypeScript の型定義も含まれています。

### CDN から読み込む(バンドラーを使わない場合)

`<script>` タグで読み込むと、グローバル変数 `Paint79` として利用できます。

```html
<script src="https://cdn.jsdelivr.net/npm/@tomk79/paint79@0.3.0/dist/paint79.js"></script>
<script>
  const paint79 = new Paint79(document.getElementById('paint-area'));
</script>
```

標準の UI を使う場合は、`dist/paint79-editor.js` を読み込むと、グローバル変数 `Paint79Editor` として利用できます。`dist/paint79-editor.js` は Paint79 本体を含むため、`dist/paint79.js` を別に読み込む必要はありません。

ES Modules として読み込む場合は、`dist/paint79.mjs`(標準の UI は `dist/paint79-editor.mjs`)を指定します。

```html
<script type="module">
  import Paint79 from 'https://cdn.jsdelivr.net/npm/@tomk79/paint79@0.3.0/dist/paint79.mjs';
</script>
```

URL の `0.3.0` は、利用するバージョンに置き換えてください。CDN から読み込む場合は、jsDelivr のパッケージのページで確認できる SRI ハッシュを `integrity` 属性に指定する(`crossorigin="anonymous"` も併せて指定する)と、配信されるファイルが改ざんされていないことをブラウザに検証させられます。npm でインストールしたファイル(`node_modules/@tomk79/paint79/dist/` 以下)を、自分のサーバーに置いて読み込むこともできます。

## 基本的な使い方

以下の例は、バンドラーなどで `@tomk79/paint79` を解決できる環境を想定しています。バンドラーを使わない場合は、`import` の読み込み元を [CDN の URL](#cdn-から読み込むバンドラーを使わない場合) に置き換えてください。

```html
<div id="paint-area"></div>

<script type="module">
  import Paint79 from '@tomk79/paint79';

  const paint79 = new Paint79(document.getElementById('paint-area'), {
    width: 800,
    height: 600,
  });

  // 色と太さを変更する
  paint79.setColor('#ff0000');
  paint79.setLineWidth(8);

  // 新しいレイヤーを追加して、そこに描く
  const layerId = paint79.addLayer({ name: '線画' });
  paint79.setActiveLayer(layerId);

  // 消しゴムに切り替える
  paint79.setTool('eraser');

  // スポイトに切り替える(キャンバスを押した位置の色が描画色になる)
  paint79.setTool('eyedropper');

  // 元に戻す/やり直す
  paint79.undo();
  paint79.redo();

  // 保存: レイヤー情報を埋め込んだ PNG を書き出す
  const blob = await paint79.exportPNG();

  // 編集再開: 保存した PNG を開く
  await paint79.open(blob);
</script>
```

コンストラクタに渡した要素の中に `<canvas>` が生成されます。

`Paint79` 自体には、ツールバーやレイヤーパネルは含まれません。アプリケーション側で自由に UI を作成し、API を呼び出してください。UI と組み合わせた例は [使用例](docs/examples.md) を参照してください。標準の UI でよい場合は、次の `Paint79Editor` を使えます。

## 標準の UI(Paint79Editor)

`Paint79Editor` は、ツールバー(ペン・鉛筆・Gペン・水彩・消しゴム・スポイト・矩形選択・投げ縄・移動・選択範囲のメニュー・描画色・線の太さ・ブラシの設定・元に戻す・やり直す・表示倍率・画像サイズ)とレイヤーパネルを備えたエディタです。

```html
<!-- 親要素には、幅と高さを指定する -->
<div id="editor-area" style="width: 100%; height: 600px"></div>

<script type="module">
  import Paint79Editor from '@tomk79/paint79/editor';

  const editor = new Paint79Editor(document.getElementById('editor-area'), {
    locale: 'ja', // 省略時はブラウザの言語設定
    colorScheme: 'auto', // 'light' / 'dark' で OS の設定によらず固定できる
  });

  // 保存・読み込みは、内部の Paint79 の API で行う
  const paint79 = editor.getPaint79();
  const blob = await paint79.exportPNG();

  // 利用者が編集したパレット等のライブラリを受け取り、保存する(次回は library オプションに渡す)
  editor.on('librarychange', (event) => saveLibrary(event.library));
</script>
```

- 親要素の大きさに応じてレイアウトを切り替えます。幅 640px 未満または高さ 480px 未満では、レイヤーパネルを重ねて表示し、一部の操作を「その他」メニューに収めます
- UI の文言は 16 言語(en / ja / zh-CN / zh-TW / ar / hi / es / fr / bn / ru / pt / ur / id / de / ko / vi)に対応します。アラビア語・ウルドゥー語では、UI を左右反転して表示します
- 透明な部分は市松模様で表示します(配色に合わせて明るい模様・暗い模様になります。書き出す画像には含まれません)
- 表示を 10%〜1600% に拡大・縮小できます。タッチスクリーンではピンチ操作、PC では Photoshop と同じショートカット(`Ctrl`/`Cmd` + `+` / `-` / `0` / `1`、`Space` + ドラッグ等)で操作できます
- キーボードだけで操作でき、ショートカット(`Ctrl`/`Cmd` + `Z` 等)に対応します
- 範囲選択とコピー・ペーストは、Photoshop と同じショートカット(`M` / `L` / `V`、`Ctrl`/`Cmd` + `A` / `D` / `C` / `X` / `V` 等)でも操作できます。コピーした画像は、可能であればシステムのクリップボードにも書き込み、ほかのアプリケーションでコピーした画像も貼り付けられます
- UI は Shadow DOM の中に構築され、ページの CSS の影響を受けません。見た目の調整には対応していません(書体だけは親要素から継承します)
- 描画色は、パレット(色を並べた画像)の上を押して選びます。カラーコード(`#rrggbb`)も入力できます。OS 標準の色選択は使わないため、プラットフォームによらず同じ操作で選べます
  - 標準パレットに加えて、アプリケーションが用意したパレットを `library` オプションで名前付きで渡せます(`{ palettes: [{ name, image }] }`)。利用者は、パレットを編集・追加・削除・改名できます。パレットは標準パレットを含めて 32 個まで、ライブラリの大きさは 16 MiB までです
  - 利用者がパレットを変更すると、`librarychange` イベントで、パレット等をまとめたライブラリを 1 つの `Blob` として受け取れます。保存しておき、次回 `library` オプションにそのまま渡してください(データ形式は [library-format.md](docs/specs/library-format.md))
- 保存・読み込みの UI は含みません。`getPaint79()` で得たインスタンスの `exportPNG()` / `open()` 等を呼び出してください

詳細は [Paint79Editor 仕様](docs/specs/editor.md) を参照してください。

## 主な API

すべての API は [API 仕様](docs/specs/api.md) を参照してください。

### 主なオプション

| オプション | 既定値 | 説明 |
| --- | --- | --- |
| `width`, `height` | 親要素のサイズ × `pixelRatio`(端数は切り捨て) | キャンバスサイズ(画像のピクセル数) |
| `background` | `'#ffffff'` | 背景色。`null` の場合は透明 |
| `color` | `'#000000'` | 初期の描画色 |
| `lineWidth` | `4` | 初期の線の太さ(ピクセル) |
| `pressure` | `true` | ペンの筆圧を線の太さに反映するか |
| `brushSettings` | 各ブラシの既定値 | ブラシ(鉛筆・Gペン・水彩)の初期設定 |
| `palmRejection` | `false` | ペン入力を検出した後はタッチ入力を無視するか |
| `pixelRatio` | `window.devicePixelRatio` | 表示の密度。canvas 要素は `キャンバスサイズ ÷ pixelRatio` の大きさ(CSS ピクセル)で表示される。画像の内容には影響しない |
| `locale` | `'ja'` | 既定のレイヤー名(「レイヤー 1」等)に使う言語。16 言語に対応 |

### 主なメソッド

| 分類 | メソッド |
| --- | --- |
| ツール・描画設定 | `setTool()`, `setColor()`, `setLineWidth()`, `setBrushSettings()`, `getBrushSettings()` |
| レイヤー | `getLayers()`, `addLayer()`, `removeLayer()`, `moveLayer()`, `mergeDown()`, `setLayerProperties()`, `setActiveLayer()` |
| 履歴 | `undo()`, `redo()`, `canUndo()`, `canRedo()` |
| キャンバス | `resize()`, `getSize()`, `clear()`, `setBackground()` |
| 選択範囲 | `selectAll()`, `deselect()`, `invertSelection()`, `selectRect()`, `selectLasso()`, `getSelectionBounds()`, `copy()`, `cut()`, `eraseSelection()`, `paste()`, `moveSelectedPixels()` |
| 保存・読み込み | `exportPNG()`, `exportPSD()`, `open()`, `toBlob()`, `toDataURL()`, `loadImage()` |
| イベント | `on()`, `off()` |
| 破棄 | `destroy()` |

### 主なイベント

| イベント名 | 発生タイミング |
| --- | --- |
| `change` | 完成イメージの内容が変化しうる操作が行われたとき |
| `historychange` | アンドゥ/リドゥの可否が変化したとき |
| `layerchange` | レイヤーの構成・属性・アクティブレイヤーが変化したとき |
| `selectionchange` | 選択範囲が変化したとき |

## 保存形式: Paint79 PNG

Paint79 は、通常の PNG ファイルに、レイヤー情報を格納した独自チャンク(`paNT`)を追加したものを保存形式とします。

- 一般的な画像ビューア、ブラウザ、画像を埋め込めるアプリケーションでは、全レイヤーを統合した完成イメージとして表示されます
- `open()` で開くと、レイヤーを保持したまま編集を再開できます。通常の画像を開いた場合は、1 枚のレイヤーとして読み込まれます
- 拡張子は `.png`、MIME タイプは `image/png` です

詳細は [Paint79 PNG のデータ形式](docs/specs/file-format.md) を参照してください。

### 画像を扱うアプリケーションの開発者へ

Paint79 PNG を保存・表示するアプリケーションでは、**ファイルのバイト列を変更せずに保存**してください。縮小、圧縮し直し、形式変換、メタデータの削除を行うと、レイヤー情報が失われます。

画像の縮小等を自動で行う場合は、次の条件を満たす PNG を処理の対象外としてください。この条件は Paint79 固有のものではなく、PNG 仕様のチャンク命名規則に基づく一般的な判定です。

> **チャンク名の 2 文字目が小文字(非公開)、かつ 4 文字目が大文字(コピー不可)であるチャンクを、1 つ以上含む PNG**

判定方法の詳細、実装例(JavaScript / PHP)、ファイルサイズ上限の扱い、アプリケーションへの組み込み方は [画像を扱うアプリケーションとの連携](docs/specs/integration.md) を参照してください。

## PSD の書き出しと読み込み

`exportPSD()` で、レイヤーを保持した PSD を書き出せます。Photoshop などの外部アプリケーションで、レイヤーを保ったまま編集を続けられます。また `open()` に PSD を渡すと、レイヤーを 1 枚ずつ読み込みます。

```js
const psd = await paint79.exportPSD(); // MIME タイプは image/vnd.adobe.photoshop
await paint79.open(psdFile); // PSD のレイヤーを読み込む
```

- レイヤーの名前・表示・不透明度・合成モード・ロックが反映されます。背景色は、最背面の「背景」レイヤーになります
- PSD は外部アプリケーションとの受け渡し用です。Paint79 で編集を再開するための保存には、Paint79 PNG を使ってください
- PSD を読み込む場合、グループは解体され、マスクは透明度に適用されます。効果やクリッピングなど、Paint79 にない要素は再現されません。レイヤーを統合することはありません

詳細は [PSD の書き出しと読み込み](docs/specs/psd.md) を参照してください。

## ドキュメント

| 文書 | 内容 |
| --- | --- |
| [docs/specs/](docs/specs/README.md) | 仕様の正本 |
| [docs/examples.md](docs/examples.md) | 使用例 |
| [CHANGELOG.md](CHANGELOG.md) | 変更履歴 |
| [AGENTS.md](AGENTS.md) | 開発ルール |

## 開発

```bash
npm install
npx playwright install   # E2E テスト用のブラウザエンジン(初回のみ)
npm run dev              # デモページ(demo/)を開く
npm run check            # lint・型チェック・ユニットテスト・ビルド・E2E テストをすべて実行
```

開発ルール(TDD、E2E テストの方針、データ形式の互換性の扱い等)は [AGENTS.md](AGENTS.md) を参照してください。

## 対応ブラウザ

Pointer Events に対応したモダンブラウザ(Chrome, Edge, Firefox, Safari の最新版)を対象とします。

## ライセンス

MIT License
