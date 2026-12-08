# API 仕様

`Paint79` クラスの公開 API を定義します。ここに記載のない公開 API(メソッド、オプション、イベント、プロパティ)は存在しないものとします。

用語(ドキュメント、レイヤー、アクティブレイヤー、背景色、完成イメージ)は [ドキュメントモデル](document-model.md) を参照してください。

## コンストラクタ

```js
new Paint79(container, options);
```

| 引数 | 型 | 説明 |
| --- | --- | --- |
| `container` | `HTMLElement` | canvas を展開する親要素 |
| `options` | `Object` | オプション(省略可) |

### オプション

| オプション | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `width` | `number` | 親要素の幅 × `pixelRatio`(端数は切り捨て) | キャンバスの幅(ピクセル数。正の整数) |
| `height` | `number` | 親要素の高さ × `pixelRatio`(端数は切り捨て) | キャンバスの高さ(ピクセル数。正の整数) |
| `background` | `string \| null` | `'#ffffff'` | 背景色。`null` の場合は透明 |
| `tool` | `'pen' \| 'eraser'` | `'pen'` | 初期ツール |
| `color` | `string` | `'#000000'` | 初期の描画色(CSS カラー文字列) |
| `lineWidth` | `number` | `4` | 初期の線の太さ(ピクセル) |
| `pressure` | `boolean` | `true` | ペンの筆圧を線の太さに反映するか |
| `pointerTypes` | `string[]` | `['mouse', 'touch', 'pen']` | 描画を受け付ける入力の種類 |
| `palmRejection` | `boolean` | `false` | `true` の場合、ペン入力を検出した後はタッチ入力を無視する |
| `historyLimit` | `number` | `50` | アンドゥ履歴の最大保持数 |
| `pixelRatio` | `number` | `window.devicePixelRatio` | 表示の密度。canvas 要素は `キャンバスサイズ ÷ pixelRatio`(CSS ピクセル)の大きさで表示される。ドキュメントの内容には影響しない([表示の密度](document-model.md#表示の密度pixelratio)) |
| `readOnly` | `boolean` | `false` | `true` の場合、描画操作を受け付けない |
| `locale` | `string` | `'ja'` | 既定のレイヤー名に使う言語。BCP 47 の言語タグで指定する(詳細は [多言語対応](i18n.md)) |

## メソッド

### ツール・描画設定

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `setTool(tool)` | `void` | ツールを切り替える(`'pen'` / `'eraser'`) |
| `getTool()` | `string` | 現在のツールを返す |
| `setColor(color)` | `void` | 描画色を設定する |
| `getColor()` | `string` | 現在の描画色を返す |
| `setLineWidth(width)` | `void` | 線の太さを設定する |
| `getLineWidth()` | `number` | 現在の線の太さを返す |
| `setReadOnly(flag)` | `void` | 読み取り専用モードを切り替える |
| `isReadOnly()` | `boolean` | 読み取り専用モードかどうかを返す |

### 言語

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `setLocale(locale)` | `void` | 既定のレイヤー名に使う言語を変更する。既存のレイヤーの名前は変更しない。履歴には記録されない |
| `getLocale()` | `string` | 現在の言語を、[対応言語](i18n.md#対応言語) の言語コードで返す |

### レイヤー

レイヤーは、ライブラリが発行する文字列の ID(`layerId`)で指定します。レイヤー ID はインスタンス内で一意です。削除されたレイヤーの ID や、`open()` で読み込んだレイヤーの ID が、新しく作成するレイヤーに再び発行されることはありません。

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `getLayers()` | `LayerInfo[]` | 全レイヤーの情報を、背面から前面の順で返す |
| `getLayer(layerId)` | `LayerInfo \| null` | 指定したレイヤーの情報を返す |
| `addLayer(options?)` | `string` | 新しい空のレイヤーを追加し、その ID を返す。`options` には `LayerInfo` の `name`, `visible`, `opacity`, `locked`, `blendMode` と、挿入位置 `index` を指定できる(省略時はアクティブレイヤーの 1 つ上) |
| `removeLayer(layerId)` | `boolean` | レイヤーを削除する。最後の 1 枚は削除できず `false` を返す |
| `duplicateLayer(layerId)` | `string` | レイヤーを複製し、新しいレイヤーの ID を返す |
| `moveLayer(layerId, index)` | `void` | レイヤーを指定したインデックスへ移動する |
| `mergeDown(layerId)` | `boolean` | レイヤーを 1 つ下のレイヤーに統合する。最背面のレイヤーでは `false` を返す |
| `setLayerProperties(layerId, props)` | `void` | レイヤーの属性(`name`, `visible`, `opacity`, `locked`, `blendMode`)を変更する |
| `getActiveLayerId()` | `string` | アクティブレイヤーの ID を返す |
| `setActiveLayer(layerId)` | `void` | アクティブレイヤーを切り替える |
| `clearLayer(layerId?)` | `void` | 指定したレイヤーの内容を消去する。省略時はアクティブレイヤー |

#### `LayerInfo`

| プロパティ | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `id` | `string` | (自動発行) | レイヤー ID |
| `name` | `string` | `'レイヤー 1'` 等(言語による) | レイヤー名 |
| `visible` | `boolean` | `true` | 表示するか。非表示のレイヤーは完成イメージにも含まれない |
| `opacity` | `number` | `1` | 不透明度(`0`〜`1`) |
| `locked` | `boolean` | `false` | `true` の場合、そのレイヤーへの描画を受け付けない |
| `blendMode` | `string` | `'normal'` | 合成モード。`'normal'`, `'multiply'`, `'screen'`, `'overlay'`, `'darken'`, `'lighten'` |

レイヤーの追加・削除・並べ替え・統合・属性変更・消去は、いずれも履歴に記録され、アンドゥ可能です。アクティブレイヤーの切り替えは履歴に記録されません。

### 履歴

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `undo()` | `boolean` | 直前の操作を取り消す。取り消せた場合 `true` |
| `redo()` | `boolean` | 取り消した操作をやり直す。やり直せた場合 `true` |
| `canUndo()` | `boolean` | アンドゥ可能かどうか |
| `canRedo()` | `boolean` | リドゥ可能かどうか |
| `clearHistory()` | `void` | 履歴を破棄する |

### キャンバス操作

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `clear()` | `void` | 全レイヤーの内容を消去する。レイヤー構成は維持される(アンドゥ可能) |
| `resize(width, height, options?)` | `void` | キャンバスサイズ(ピクセル数)を変更する。描画内容は、余白を足す・端を切るか、拡大・縮小するかを選べる(アンドゥ可能。詳細は後述) |
| `getSize()` | `{ width, height }` | 現在のキャンバスサイズ(ピクセル数)を返す |
| `setBackground(color)` | `void` | 背景色を変更する。`null` で透明(アンドゥ可能) |
| `getBackground()` | `string \| null` | 現在の背景色を返す |
| `getCanvas()` | `HTMLCanvasElement` | 画面表示用の canvas 要素を返す |
| `cancelStroke()` | `boolean` | 描画中のストロークを取り消す。取り消すストロークがあった場合 `true`(詳細は後述) |

### 保存・読み込み

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `exportPNG(options?)` | `Promise<Blob>` | Paint79 PNG を書き出す。`options.embedData` に `false` を指定すると、レイヤー情報を含まない完成イメージのみの PNG を書き出す |
| `exportPSD()` | `Promise<Blob>` | ドキュメントを PSD 形式で書き出す。MIME タイプは `image/vnd.adobe.photoshop`(詳細は [PSD の書き出しと読み込み](psd.md)) |
| `open(source, options?)` | `Promise<OpenResult>` | 画像を開き、キャンバスの状態を置き換える。読み込み後、履歴は破棄される(詳細は後述) |
| `toDataURL(type?, quality?)` | `string` | 完成イメージを Data URL として書き出す。引数は `HTMLCanvasElement.toDataURL()` と同じ |
| `toBlob(type?, quality?)` | `Promise<Blob>` | 完成イメージを Blob として書き出す |
| `loadImage(source, options?)` | `Promise<string>` | 画像を新しいレイヤーとして読み込み、そのレイヤーの ID を返す(アンドゥ可能)。`options.layerId` を指定した場合は、新しいレイヤーを作らずに既存のレイヤーへ描画する |

`source` には `Blob`(`File` を含む)、`ArrayBuffer`、`Uint8Array`、URL 文字列を指定できます。`loadImage()` はこれらに加えて `HTMLImageElement`、`ImageBitmap` も受け付けます。

#### `open(source, options?)`

`source` が [Paint79 PNG](file-format.md) であればレイヤーを復元し、[PSD](psd.md#読み込み) であれば PSD のレイヤーを 1 枚ずつ読み込みます。それ以外の画像は、画像全体を 1 枚のレイヤーとして読み込みます。どちらの場合も同じメソッドで扱えるため、呼び出し側は画像の種類を区別する必要がありません。

キャンバスサイズは、画像のピクセルサイズになります。Paint79 PNG の場合も、保存時のピクセルサイズのまま読み込み、拡大・縮小はしません。

| オプション | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `ignoreMismatch` | `boolean` | `false` | `true` の場合、完成イメージとレイヤー情報の不一致(後述の `'image-modified'`)を無視してレイヤーを復元する。PSD では使わない |

戻り値 `OpenResult`:

| プロパティ | 型 | 説明 |
| --- | --- | --- |
| `restored` | `boolean` | レイヤーを復元できた場合 `true` |
| `reason` | `string \| undefined` | `restored` が `false` の場合の理由(下表) |

| `reason` | 意味 | 読み込み結果 |
| --- | --- | --- |
| `'no-data'` | Paint79 のレイヤー情報を含まない画像。PSD の場合は、レイヤーを持たない PSD | 画像全体(PSD の場合は統合画像)を 1 枚のレイヤーとして読み込む |
| `'image-modified'` | レイヤー情報はあるが、保存後に完成イメージが他のソフトで変更されている | 現在の完成イメージを 1 枚のレイヤーとして読み込む |
| `'unsupported-version'` | このバージョンの Paint79 が対応していない、新しい形式のレイヤー情報 | 完成イメージを 1 枚のレイヤーとして読み込む |
| `'corrupted'` | レイヤー情報が壊れている。PSD の場合は、レイヤーの画像データが壊れている | 完成イメージ(PSD の場合は統合画像)を 1 枚のレイヤーとして読み込む |

`restored` が `false` の場合、レイヤーは失われていますが、見た目(完成イメージ)は維持されます。アプリケーションは必要に応じて、利用者にその旨を通知してください。

### 静的メソッド

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `Paint79.hasData(source)` | `Promise<boolean>` | `source` が Paint79 のレイヤー情報を含む PNG かどうかを返す。画像のデコードは行わず、チャンク構造だけを走査する |

### イベント

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `on(eventName, listener)` | `void` | イベントリスナーを登録する |
| `off(eventName, listener)` | `void` | イベントリスナーを解除する |

### 破棄

| メソッド | 戻り値 | 説明 |
| --- | --- | --- |
| `destroy()` | `void` | イベントリスナーを解除し、生成した canvas を DOM から取り除く |

## イベント

```js
paint79.on('historychange', (event) => {
  undoButton.disabled = !event.canUndo;
  redoButton.disabled = !event.canRedo;
});

paint79.on('layerchange', (event) => {
  renderLayerPanel(event.layers, event.activeLayerId);
});
```

| イベント名 | イベントオブジェクト | 発生タイミング |
| --- | --- | --- |
| `strokestart` | `{ pointerType, layerId, x, y, pressure }` | ストロークを描き始めたとき |
| `strokeend` | `{ pointerType, layerId }` | ストロークを描き終えたとき |
| `change` | `{}` | 完成イメージの内容が変化しうる操作が行われたとき(描画、消去、レイヤー操作、アンドゥ/リドゥ、読み込み等) |
| `historychange` | `{ canUndo, canRedo }` | アンドゥ/リドゥの可否が変化したとき |
| `toolchange` | `{ tool, color, lineWidth }` | ツール・色・線の太さが変更されたとき |
| `layerchange` | `{ layers, activeLayerId }` | レイヤーの構成・属性・アクティブレイヤーが変化したとき。`layers` は `getLayers()` と同じ形式 |
| `readonlychange` | `{ readOnly }` | 読み取り専用モードが切り替わったとき |

座標 `x`, `y` はキャンバス左上を原点とした、ピクセル単位の値です([単位と座標系](document-model.md#単位と座標系))。

- `on()` / `off()` に上表にないイベント名を指定した場合は `TypeError` を投げます
- `change` は、ストロークの描画中には発生せず、ストロークを描き終えたときに 1 回発生します
- `historychange` は、`canUndo` / `canRedo` のどちらかの値が変化したときにのみ発生します
- `toolchange` は、値が実際に変化したときにのみ発生します。同じ値を設定しても発生しません
- `readonlychange` も、値が実際に変化したときにのみ発生します。コンストラクタの `readOnly` オプションでは発生しません

## 詳細な振る舞い

### 引数の検証

- `container` が `HTMLElement` でない場合は `TypeError` を投げます
- オプションおよびメソッドの引数の型が誤っている場合は `TypeError`、値が範囲外の場合は `RangeError` を投げます
  - `width`, `height`: 正の整数
  - `lineWidth`, `pixelRatio`: 正の有限数
  - `historyLimit`: 1 以上の整数
  - `opacity`: `0` 以上 `1` 以下
  - `tool`, `blendMode`, `pointerTypes` の要素: 上記で定義した値のいずれか
  - `color`, `background`: CSS カラーとして解釈できる文字列(`background` は `null` も可)。文字列でない場合は `TypeError`、空文字列やブラウザが CSS カラーとして解釈できない文字列の場合は `RangeError`
  - `locale`: 空でない文字列。文字列でない場合は `TypeError`、空文字列(前後の空白を除いた結果が空の場合を含む)の場合は `RangeError`。対応していない言語は例外にせず、[言語の決定](i18n.md#言語の決定) の規則で `'en'` として扱う
- 存在しないレイヤー ID を指定した場合は `RangeError` を投げます(`getLayer()` のみ `null` を返します)
- `destroy()` の後にメソッドを呼び出した場合は `Error` を投げます

### キャンバスサイズの既定値

`width` / `height` を省略した場合は、`max(1, floor(親要素の clientWidth × pixelRatio))` / `max(1, floor(親要素の clientHeight × pixelRatio))` を使用します。canvas 要素が親要素いっぱいに表示されるようにするためです。切り捨てるのは、`pixelRatio` が `1.5` 等の端数の場合に、canvas 要素の表示上の大きさ(`キャンバスサイズ ÷ pixelRatio`)が親要素を超えないようにするためです。`clientWidth` / `clientHeight` が `0` の場合は、それぞれ `300` / `150`(HTML の canvas 要素の既定のサイズ)を使用します。

### キャンバスサイズの変更(`resize()`)

```js
paint79.resize(1600, 1200); // 中央を基準に、余白を足す・端を切る
paint79.resize(800, 600, { mode: 'scale' }); // 全体を拡大・縮小する
paint79.resize(64, 64, { mode: 'scale', interpolation: 'nearest' }); // ドット絵を補間せずに拡大・縮小する
paint79.resize(1000, 800, { anchor: 'top-left' }); // 左上を基準に、余白を足す・端を切る
```

`width`, `height` は、変更後のキャンバスサイズ(ピクセル数。正の整数)です。

| オプション | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `mode` | `'canvas' \| 'scale'` | `'canvas'` | `'canvas'`: 描画内容の大きさを変えずに、余白を足す・端を切る。`'scale'`: 全レイヤーの描画内容を、新しいキャンバスサイズに合わせて拡大・縮小する |
| `anchor` | `string` | `'center'` | `mode` が `'canvas'` の場合の基準点。`'top-left'`, `'top'`, `'top-right'`, `'left'`, `'center'`, `'right'`, `'bottom-left'`, `'bottom'`, `'bottom-right'` のいずれか。`'scale'` の場合は使わない |
| `interpolation` | `'smooth' \| 'nearest'` | `'smooth'` | `mode` が `'scale'` の場合の補間方法。`'smooth'`: 周囲の画素から補間する。`'nearest'`: 補間せず、最も近い画素の色を使う(ドット絵向け)。`'canvas'` の場合は使わない |

- **`'canvas'`**: 描画内容の位置は、基準点に応じて次のように決めます。足した部分は透明になります(背景色はキャンバス全体に敷かれるため、背景色が見えます)
  - 描画内容を右へずらす量 `dx` は `floor((新しい幅 − 元の幅) × a)` です。`a` は、基準点が左端(`'top-left'`, `'left'`, `'bottom-left'`)なら `0`、中央(`'top'`, `'center'`, `'bottom'`)なら `0.5`、右端なら `1` です。下へずらす量 `dy` も、高さについて同様に求めます
  - ずらす量を整数に丸めるのは、描画内容がにじまないようにするためです
- **`'scale'`**: 縦横比は保たず、描画内容を新しいキャンバスサイズにちょうど合わせます。縦横比を保つ場合は、呼び出し側で `width`, `height` を計算してください
  - `'nearest'`: 新しい画像の列 `x` には、元の画像の列 `floor((x + 0.5) × 元の幅 ÷ 新しい幅)` の画素を使います。行 `y` も同様です。結果はブラウザによらず同じです
  - `'smooth'`: ブラウザの画像の補間(`imageSmoothingQuality: 'high'`)を使います。補間の結果は、ブラウザによってわずかに異なります
- 変更後のサイズが現在と同じ場合は、何もしません(履歴にも記録しません)
- 1 回の `resize()` が 1 つの履歴になります。アンドゥすると、元のキャンバスサイズと描画内容に戻ります
- 変更後のレイヤー画像のピクセル数の合計(レイヤー数 × `width` × `height`)が 268,435,456(16384 × 16384)を超える場合は `RangeError` を、ブラウザがその大きさの canvas を作成できない場合は `Error` を投げます。どちらの場合も、キャンバスの状態は変更しません
- 引数の検証: `width`, `height` が数値でない場合は `TypeError`、正の整数でない場合は `RangeError` を投げます。`options` がオブジェクトでない場合(`undefined` を除く)、または各オプションの型が誤っている場合は `TypeError`、値が上表のいずれでもない場合は `RangeError` を投げます

### レイヤー操作

- **既定のレイヤー名**: 以下の `'レイヤー N'` と `'<元の名前> のコピー'` は、言語が `'ja'` の場合の例です。実際の名前は、そのレイヤーを作成した時点の言語([`locale`](#オプション))の書式に従います(書式は [多言語対応](i18n.md#既定のレイヤー名) を参照)
- **`addLayer()`**: 名前を省略した場合は `'レイヤー N'` とします。`N` は、そのインスタンスで作成したレイヤーの通し番号で、削除されても再利用しません。`index` は `0` 以上レイヤー数以下の整数とします。アクティブレイヤーは変更しません
- **`removeLayer()`**: アクティブレイヤーを削除した場合は、その 1 つ下のレイヤー(最背面だった場合は新しい最背面のレイヤー)がアクティブレイヤーになります
- **`duplicateLayer()`**: 複製したレイヤーは元のレイヤーの 1 つ上に挿入されます。名前は `'<元の名前> のコピー'` とし、そのほかの属性は元のレイヤーと同じです。アクティブレイヤーは変更しません
- **`moveLayer()`**: `index` は `0` 以上レイヤー数未満の整数とします
- **`mergeDown()`**: 上のレイヤーの内容を、その `opacity` と `blendMode` を適用して下のレイヤーに描画し、上のレイヤーを削除します。上のレイヤーの `visible` は考慮しません。下のレイヤーの属性は変更しません。上のレイヤーがアクティブレイヤーだった場合は、下のレイヤーがアクティブレイヤーになります
- **`setLayerProperties()`**: 指定しなかった属性は変更しません。値が変化しない場合は履歴に記録しません
- `locked` は、ポインター操作による描画のみを禁止します。API によるレイヤー操作(`clearLayer()`、`loadImage()` 等)は、ロックされたレイヤーにも適用されます

### ポインター操作による描画

- 同時に描画できるストロークは 1 本です。描画中に別のポインターが押された場合、そのポインターは無視します
- 描画中のポインターと同じ ID の `pointerdown` を受けた場合、または描画中のマウスのボタンがすべて離されている `pointermove` を受けた場合は、`pointerup` を取りこぼしたものとみなし、描画中のストロークを描き終えたものとして確定します(前者の場合は、続けて新しいストロークを開始します)。`lostpointercapture` を受けた場合も同様に確定します
- マウスは主ボタン(通常は左ボタン)でのみ描画します
- 次のいずれかに該当する場合、ストロークを開始しません
  - `readOnly` が `true`
  - ポインターの種類が `pointerTypes` に含まれない
  - アクティブレイヤーがロックされている、または非表示である
  - `palmRejection` によって無視されるタッチ入力である
- **筆圧**: `pressure` が `true` で、ポインターの種類が `'pen'` の場合、線の太さは `lineWidth × max(筆圧, 0.1)` になります。それ以外の場合は `lineWidth` です
- **パームリジェクション**: `palmRejection` が `true` の場合、そのインスタンスでペン入力を一度でも検出した後は、タッチ入力を無視します。タッチによるストロークの描画中にペン入力を検出した場合は、そのタッチのストロークを取り消し、ペンのストロークを開始します
- **選択の抑止**: canvas 要素では、ブラウザによるテキストの選択(タッチの長押し等で始まるもの)と、タッチの長押しで表示されるメニュー(iOS の吹き出しメニュー等)を抑止します。ペンで描く手のひらが canvas に触れたまま止まると、ブラウザがこれを長押しとして扱って選択を始め、その後のペンの入力が描画に届かなくなるためです。この抑止は `palmRejection`、`pointerTypes`、`readOnly` の設定によらず行います。canvas 要素の外(`container` やページの他の部分)の振る舞いは変更しません
- **ペンによるシステムのジェスチャーの抑止**: ペンで描画できる間(`readOnly` が `false` で、`pointerTypes` に `'pen'` を含む間)は、canvas 要素上のペンの接触(タッチイベントの `Touch.touchType` が `'stylus'` のもの)について、`touchstart` と `touchmove` の既定の動作を抑止します。iPadOS のスクリブル(手書き入力)がペンの入力を手書きとして先に受け取り、素早く書いたストロークが描画に届かなくなること、ペンのダブルタップで拡大鏡が表示されることを防ぐためです
  - 抑止した接触からは、`click` 等の互換のイベントが発生しません。そのため、指の接触(`touchType` が `'direct'` のもの)と、ペンで描画できない間のペンの接触では、既定の動作を抑止しません
  - アクティブレイヤーがロックされている、または非表示であるかは考慮しません
  - `touchType` を通知しないブラウザでは、何も抑止しません
- ポインターを動かさずに離した場合は、点を 1 つ描画します
- `pointercancel` によって中断されたストロークは取り消され、履歴にも記録されません。この場合 `strokeend` と `change` は発生しません
- **`cancelStroke()`**: 描画中のストロークを、`pointercancel` を受けた場合と同じく取り消します。アプリケーションが独自の UI でジェスチャー(2 本の指でのピンチ等)を扱う際に、1 本目の指で描き始めたストロークを取り消すために使います
  - 取り消すストロークがあった場合は `true`、なかった場合は何もせずに `false` を返します
  - 取り消したストロークのポインターの、その後の `pointermove` / `pointerup` は無視します。新しいストロークは、次の `pointerdown` から開始します
  - 読み取り専用モードでも呼び出せます
- ストロークの描画中に、そのストロークに影響する次の API が呼び出された場合も、描画中のストロークは同様に取り消されます。操作はストロークを取り消した状態に対して適用されます
  - `undo()`、`redo()`、`open()`、`resize()`、`clear()`
  - 描画中のレイヤーを対象とする `clearLayer()`、`removeLayer()`、`duplicateLayer()`、`loadImage({ layerId })`
  - 描画中のレイヤーを上または下のレイヤーとする `mergeDown()`
- 上記以外の操作(`addLayer()`、`moveLayer()`、`setLayerProperties()`、`setActiveLayer()`、`setBackground()`、新しいレイヤーへの `loadImage()`、描画中のレイヤー以外を対象とする操作)は、描画中のストロークに影響しません。ストロークはそのまま続き、描き終えたときに履歴に記録されます
- ストロークの開始時のツール・描画色・線の太さは、そのストロークを描き終えるまで変わりません(描画中に `setColor()` 等を呼び出しても、次のストロークから反映されます)

### 保存・読み込み

- **書き出す内容**: `exportPNG()`、`exportPSD()`、`toBlob()` が書き出す内容(画像、レイヤーの属性、背景色、アクティブレイヤー等)は、呼び出した時点の状態です。Promise が解決するまでの間にドキュメントを変更しても、出力には影響しません
- **書き出しと描画中のストローク**: `exportPNG()`、`exportPSD()`、`toBlob()`、`toDataURL()` の出力には、描画中の(まだ描き終えていない)ストロークを含めません。出力は、そのストロークを描き始める前の状態になります。描き終えていないストロークは、`pointercancel` 等で取り消される可能性があり、履歴にない内容が保存されることを防ぐためです。画面の表示には、描画中のストロークも含まれます
- **`open()`**:
  - Paint79 PNG からレイヤーを復元した場合は、キャンバスサイズ、背景色、レイヤー、アクティブレイヤーを復元します。キャンバスサイズは、ファイルの完成イメージのピクセルサイズ(`IHDR` の幅・高さ)です。ヘッダーの `pixelRatio` が `1` でない過去のファイル([形式バージョンと互換性](file-format.md#形式バージョンと互換性))も、拡大・縮小せずに読み込みます。インスタンスの `pixelRatio` は変更しません
  - PSD からレイヤーを読み込んだ場合は、背景色を `null` にします。PSD の読み込みの詳細は [PSD の書き出しと読み込み](psd.md#読み込み) を参照してください
  - レイヤーを復元しなかった場合は、画像を `'レイヤー 1'`(言語による。[既定のレイヤー名](i18n.md#既定のレイヤー名) の `N` を `1` としたもの)という名前の 1 枚のレイヤーとして読み込みます。背景色は変更しません
  - レイヤーの通し番号は、読み込んだレイヤー数から数え直します
  - Paint79 PNG からレイヤーを復元する場合、確保するレイヤー画像のピクセル数の合計(レイヤー数 × 完成イメージの幅 × 高さ)が 268,435,456(16384 × 16384)を超える場合は、画像をデコードする前に `Error` で reject し、キャンバスの状態は変更しません。`IHDR` に巨大な大きさを記載した小さなファイルによって、過大なメモリを確保させられることを防ぐためです
  - `source` が対応していない型の場合は `TypeError` で、画像をデコードできない場合や、ブラウザがその大きさの canvas を作成できない場合は `Error` で reject します。その場合、キャンバスの状態は変更しません
  - 通常の画像(レイヤーを復元しない場合)は、画像に埋め込まれた色空間の情報(ICC プロファイル等)をブラウザの既定の方法で解釈して読み込みます
- **`loadImage()`**: 画像の 1 ピクセルがキャンバスの 1 ピクセルになるように、左上を基準として描画します。PSD には対応しません(デコードできない画像として扱います)。新しいレイヤーは、アクティブレイヤーの 1 つ上に挿入し、アクティブレイヤーは変更しません
  - CORS の許可なしに読み込まれた別オリジンの画像など、描画するとキャンバスのピクセルを読み出せなくなる(canvas が汚染される)画像は描画せず、`Error` で reject します。その場合、キャンバスの状態は変更しません。canvas の汚染は元に戻せず、以後 `exportPNG()` 等で保存できなくなるためです
  - 画像をデコードできない場合は `Error` で reject し、キャンバスの状態は変更しません
- **`Paint79.hasData()`**: マジックナンバーが一致する `paNT` チャンクがあれば `true` を返します。ヘッダーの内容やチェックサムは検証しません

