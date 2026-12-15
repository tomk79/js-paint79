# 開発ガイド(エージェント向けインストラクション)

このファイルは、本リポジトリで作業する AI エージェントおよび開発者が従うルールを定めます。

## プロジェクト概要

`@tomk79/paint79` は、ブラウザ上に canvas を展開し、マウス・タッチ・ペンで絵を描く UI を提供する JavaScript ライブラリです。レイヤーに対応し、レイヤー情報を独自チャンク(`paNT`)として埋め込んだ PNG(Paint79 PNG)を保存形式とします。

## 仕様の正(Source of Truth)

- **[docs/specs/](docs/specs/README.md) が仕様の正本です。** ドキュメントモデル、公開 API、オプション、イベント、Paint79 PNG のデータ形式はすべて docs/specs/ に定義されています。文書の一覧は [docs/specs/README.md](docs/specs/README.md) を参照してください
- [README.md](README.md) は、利用者向けに仕様の主要部分を抜粋したものです。README を根拠に実装してはいけません。必ず docs/specs/ を参照してください
- docs/specs/ に記載のない公開 API(メソッド、オプション、イベント、プロパティ)を追加してはいけません
- 仕様の変更・追加が必要になった場合は、**実装に着手する前に**ユーザーに提案し、合意を得てください。合意後、docs/specs/ の変更を先に行い、その仕様に対するテストを書いてから実装します。手順の詳細は [docs/specs/README.md](docs/specs/README.md) の「仕様の変更手順」に従ってください
- docs/specs/ を変更した場合は、README の抜粋と食い違いが生じていないかを確認し、必要であれば同じコミットで README も更新してください
- 仕様が曖昧で、解釈によって実装が変わる場合は、推測で進めずにユーザーに確認してください

## 技術スタック

| 用途 | 採用技術 |
| --- | --- |
| 言語 | TypeScript(`strict: true`) |
| ビルド | Vite(ライブラリモード) |
| 型定義の出力 | `tsc --emitDeclarationOnly` |
| ユニットテスト | Vitest(Node 環境) |
| E2E テスト | Playwright Test(Chromium / Firefox / WebKit) |
| Lint / フォーマット | ESLint / Prettier |
| パッケージマネージャ | npm |

### ビルド成果物

| ファイル | 形式 | 用途 |
| --- | --- | --- |
| `dist/paint79.mjs` | ES Modules | `import Paint79 from '@tomk79/paint79'` |
| `dist/paint79.js` | UMD | `<script>` タグで読み込み、グローバル変数 `Paint79` として利用 |
| `dist/paint79.d.mts` | 型定義(ESM) | `import` で利用する TypeScript 利用者向け(実体は `dist/types/esm/` 以下) |
| `dist/paint79.d.ts` | 型定義(CommonJS) | `require()` で利用する TypeScript 利用者向け。`export =` でクラスを公開する(実体は `dist/types/cjs/` 以下) |
| `dist/paint79-editor.mjs` | ES Modules | `import Paint79Editor from '@tomk79/paint79/editor'`。Paint79 本体は含まず、`dist/paint79.mjs` を読み込む |
| `dist/paint79-editor.js` | UMD | `<script>` タグで読み込み、グローバル変数 `Paint79Editor` として利用。Paint79 本体を内部に含む |
| `dist/paint79-editor.d.mts` / `dist/paint79-editor.d.ts` | 型定義 | `@tomk79/paint79/editor` の ESM 用・CommonJS 用 |

Vite のライブラリモードでは、UMD を複数のエントリで同時に出力できないため、ビルドは 4 回に分けています(`vite.config.mts` を参照)。

型定義は、tsc の出力から `scripts/write-dts-entry.mjs` で生成します。利用者の `moduleResolution`(`bundler` / `node16` / `nodenext`)と ESM / CommonJS の組み合わせごとに型チェックが通ることを、E2E の `dist` プロジェクト(`e2e/dist-types.spec.ts`)で検証します。

### 依存関係

- **実行時の依存ライブラリ(`dependencies`)は持ちません。** README の「依存ライブラリはありません」は利用者への約束です
- 開発用の依存(`devDependencies`)を追加する場合は、事前にユーザーの了承を得てください
- PNG のチャンク操作、CRC-32 等は自前で実装します。ブラウザ標準 API(Canvas、Pointer Events、`CompressionStream` 等)は利用して構いません。ただし `crypto.subtle` は非セキュアコンテキストで使えないため使用しません

## ディレクトリ構成

```
docs/
  specs/              仕様の正本
  examples.md         使用例
src/
  index.ts            エントリポイント(Paint79 を default export)
  editor.ts           エントリポイント(Paint79Editor を default export。@tomk79/paint79/editor)
  Paint79.ts          公開クラス。各モジュールを組み合わせるだけの薄い層に保つ
  editor/             Paint79Editor(標準の UI)。Paint79 の公開 API だけを使う。判断ロジックは logic.ts、文言は messages.ts(DOM 非依存)
  model/              ドキュメント・レイヤー・履歴のデータモデル(DOM 非依存)
  brush/              ブラシ(鉛筆・Gペン・水彩)の判断ロジック、紙の模様、水彩のにじみの計算(DOM 非依存)
  input/              Pointer Events の処理、筆圧、パームリジェクション
  render/             canvas への描画、レイヤー合成
  format/             PNG チャンクの読み書き、CRC-32、paNT のエンコード/デコード(DOM 非依存)
  events/             イベントエミッタ
test/
  unit/               ユニットテスト(*.test.ts)
  helpers/            ユニットテスト用ヘルパー(テスト用 PNG の生成等)
  fixtures/           テスト用の固定データ(Paint79 PNG のサンプル等)
e2e/
  *.spec.ts           E2E テスト
  helpers/            E2E 用ヘルパー(ストローク入力、ピクセル取得等)
  pages/              E2E テストで使用する HTML ページ
demo/                 開発確認用のデモページ(npm run dev で開く)
scripts/              ビルド・フィクスチャ生成用のスクリプト
dist/                 ビルド成果物(Git で管理する。後述の「Git の運用」を参照)
```

### 設計方針: DOM 依存部分の分離

テストしやすさのため、**DOM・canvas に依存するコードと、純粋なロジックを分離**してください。

- `model/`、`brush/`、`format/` は DOM・canvas に依存させません。Node 上のユニットテストで検証できるようにします
- `editor/` は、Paint79 の内部ではなく公開 API だけを使います。レイアウトの判定、ショートカットの判定等は `editor/logic.ts` に純粋関数として切り出し、ユニットテストで検証します
- `input/` と `render/` は、判断ロジック(座標変換、筆圧から線幅の計算、合成順序の決定等)を純粋関数として切り出し、ユニットテストで検証します。canvas や DOM イベントとの接続部分は E2E テストで検証します

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm install` | 依存関係のインストール |
| `npx playwright install` | E2E テスト用ブラウザエンジンのインストール(初回のみ) |
| `npm run dev` | デモページの開発サーバーを起動 |
| `npm run build` | `dist/` にビルド |
| `npm run build:demo` | デモページを `demo-dist/` にビルド(GitHub Pages 公開用。`develop` へのプッシュで `.github/workflows/demo-pages.yml` が実行し、https://tomk79.github.io/js-paint79/demo/ に公開する) |
| `npm run lint` | ESLint と Prettier のチェック |
| `npm run format` | Prettier で整形 |
| `npm run typecheck` | 型チェック |
| `npm test` | ユニットテストを実行 |
| `npm run test:watch` | ユニットテストをウォッチモードで実行 |
| `npm run test:e2e` | ビルドしてから、E2E テストを全ブラウザエンジンとビルド成果物のスモークテスト(`dist` プロジェクト)で実行 |
| `npm run test:e2e -- --project=chromium` | E2E テストを特定のブラウザエンジンで実行 |
| `npm run check` | lint、型チェック、ユニットテスト、ビルド、E2E テストをすべて実行 |

## テスト駆動開発(TDD)

本プロジェクトは TDD で開発します。**プロダクションコードは、失敗するテストを通すためにのみ書きます。**

### サイクル

1. **Red**: 実装しようとする振る舞いについて、テストを 1 つ書く
2. **Red の確認**: テストを実行し、**期待どおりの理由で失敗すること**を確認する。コンパイルエラーや無関係な理由による失敗は Red とみなさない
3. **Green**: テストを通す最小限の実装を書く
4. **Green の確認**: 追加したテストと、既存のすべてのテストが成功することを確認する
5. **Refactor**: テストが成功した状態を保ちながら、重複の除去や命名の改善を行う
6. 次の振る舞いについて 1 に戻る

### ルール

- テストより先にプロダクションコードを書いてはいけません。一度に多くのテストを書かず、1 つずつサイクルを回してください
- **バグ修正は、そのバグを再現する失敗するテストを書くことから始めます**
- テストを通すために、テストの期待値を書き換えてはいけません。期待値が誤っている(仕様と食い違っている)と判断した場合は、docs/specs/ の該当箇所を根拠として示してください。仕様自体の変更が必要であれば、ユーザーに確認してください
- `.skip` / `.only` / `test.fixme` をコミットしてはいけません
- テストを削除・無効化してはいけません。不要になったテストを削除する場合は、理由をユーザーに説明してください
- テストはテスト対象の公開されたインターフェース(モジュールの export、ライブラリの公開 API)を通して検証します。内部実装の詳細(private メンバ、呼び出し回数等)に依存したテストは避けてください

### どのテストで検証するか

| 対象 | テストの種類 | 例 |
| --- | --- | --- |
| DOM に依存しないロジック | ユニットテスト | CRC-32、PNG チャンクの走査・挿入、paNT のエンコード/デコード、履歴スタック、レイヤーの並べ替え、オプションの正規化、筆圧から線幅の計算 |
| canvas への描画結果、ブラウザ API との連携 | E2E テスト | ストロークの描画、消しゴム、レイヤー合成、合成モード、`exportPNG()` / `open()` の往復、`pixelRatio` の扱い |
| 入力デバイスの扱い | E2E テスト | マウス・タッチ・ペンでの描画、`pointerTypes`、`palmRejection`、筆圧 |
| 公開 API の振る舞い全般 | E2E テスト | docs/specs/api.md に記載された各メソッド・イベント |

迷った場合は、まず純粋なロジックとして切り出してユニットテストで検証できないかを検討してください。ユニットテストのほうが速く、TDD のサイクルを短く保てます。

## ユニットテスト(Vitest)

- ファイルは `test/unit/` 以下に、`<対象モジュール名>.test.ts` という名前で配置します
- Node 環境で実行します。jsdom 等の DOM エミュレーションは使用しません(canvas を正しく再現できないため)。DOM が必要なテストは E2E テストで書きます
- テスト用の PNG バイト列は `test/helpers/` のヘルパーで生成します(Node の `zlib` を利用して構いません)

## E2E テスト(Playwright)

### 方針

- **実際のブラウザエンジン(Chromium / Firefox / WebKit)上で、公開 API を通してライブラリを検証します。** 3 つのエンジンすべてで成功することを必須とします
- テスト用ページは `e2e/pages/` に置き、Vite の開発サーバー経由で `src/` を読み込みます。Playwright の `webServer` 設定で自動起動します
- ビルド成果物(`dist/paint79.mjs` と `dist/paint79.js` の UMD グローバル)が読み込めて動作することを確認するスモークテストを、別の Playwright プロジェクト(`dist`)として用意します
- テストのためだけの公開 API やフックをライブラリに追加してはいけません。検証は `getCanvas()`、`exportPNG()`、`getLayers()` 等の公開 API と、イベントを通して行います

### 入力デバイスの再現

- 入力はヘルパー `e2e/helpers/pointer.ts` を通して行います。ストロークの座標列、`pointerType`(`'mouse'` / `'touch'` / `'pen'`)、`pressure` を指定して描画できる関数を用意します
- Playwright のマウス API(`page.mouse`)はマウス入力のみを再現でき、タッチやペン、筆圧は再現できません。そのため、ヘルパーは `PointerEvent` を合成して canvas に送出します
- マウスについては、合成イベントに加えて `page.mouse` による実入力のテストも用意し、実際の入力経路で動作することを確認します
- タッチ入力のテストは、`hasTouch: true` を設定したブラウザコンテキストで実行します

### 描画結果の検証

- **ブラウザエンジン間でアンチエイリアスの結果が異なるため、スクリーンショットの完全一致による比較は原則として行いません**
- 代わりに、canvas またはエクスポートした PNG から特定座標のピクセル値を取得して検証します。ピクセル取得用のヘルパーを `e2e/helpers/` に用意します
- 検証する座標は、線の中心付近や、塗りつぶされた領域の内部など、アンチエイリアスの影響を受けない位置を選びます。色の比較には許容誤差を設けます
- 「描かれていないこと」を検証する場合も、具体的な座標の透明度・色で検証します

## データ形式の互換性

Paint79 PNG は、memon 等の外部アプリケーションにファイルとして保存されます。一度保存されたファイルは長期間にわたって読み込まれるため、互換性を慎重に扱ってください。

- `paNT` チャンクの構造、ヘッダーの JSON の意味を変更する場合は、docs/specs/file-format.md の仕様変更としてユーザーの合意を得てください。互換性のない変更には形式バージョンの更新が必要です
- 新しいバージョンの Paint79 は、過去のすべての形式バージョンの Paint79 PNG を読み込めなければなりません
- `test/fixtures/` には、各形式バージョンで書き出した Paint79 PNG を保存し、これを読み込むテストを維持します。**既存のフィクスチャを再生成・上書きしてはいけません**(互換性テストの意味がなくなるため)
  - 形式バージョン 1 のフィクスチャは `scripts/generate-fixture-v1.mjs` で生成したものです。このスクリプトは、ファイルが既に存在する場合は何もしません
  - 形式バージョンを上げた場合は、新しいバージョン用の生成スクリプトとフィクスチャを追加し、古いものは残してください
- docs/specs/integration.md に記載した判定規則(非公開・コピー不可チャンクの判定)を満たし続けることを、ユニットテストで保証してください

## コーディング規約

- TypeScript の `strict` を有効にし、`any` を使用しないでください。やむを得ない場合は理由をコメントに残してください
- フォーマットは Prettier に従います。手動で整形ルールを議論しないでください
- `src/` の相対パスの import には、拡張子 `.js` を付けてください(例: `import Paint79 from './Paint79.js'`)。出力した型定義を ESM として解釈する `moduleResolution: node16` / `nodenext` では、拡張子のない相対パスを解決できないためです
- 公開メソッドは引数を検証し、不正な値には `TypeError` または `RangeError` を、理由がわかるメッセージとともに投げてください
- `destroy()` で、登録したすべてのイベントリスナー、生成した DOM 要素、タイマー等を確実に解放してください
- コメントは日本語で書きます。コードを読めばわかることではなく、「なぜそうしているか」を書いてください

## Git の運用

- `main` ブランチに直接コミットしないでください。作業用のブランチを作成します
  - ブランチ名の例: `feature/layers`, `fix/eraser-pressure`, `docs/api-spec`
- コミットメッセージは日本語で書きます。1 行目に変更の要約、空行を挟んで詳細を記載します
- 1 つのコミットには 1 つの論理的な変更を含めます。TDD のサイクルごとにコミットしても構いません
- **`npm run check` が成功しない状態でコミットしてはいけません**
- `dist/` のビルド成果物は Git で管理します。各コミットの `dist/` が、そのコミットのソースからビルドしたものと一致するようにしてください
  - `src/` や、ビルドに影響するファイル(`package.json`、`vite.config.mts`、`tsconfig.build.json`、`scripts/` のビルド用スクリプト、同梱するライブラリのバージョン等)を変更した場合は、`npm run check`(内部で `npm run build` を実行します)の後に更新された `dist/` を、同じコミットに含めます
  - `dist/` のファイルを手で編集してはいけません
  - npm に公開されるのは、そのとき作業ディレクトリにある `dist/` です(`package.json` の `files`)。公開する前に、`dist/` に未コミットの変更がないことを確認してください
- ユーザーの指示なくプッシュ、マージ、リリース(`npm publish`)をしてはいけません

## 作業の進め方(エージェント向け)

1. 作業対象に関係する docs/specs/ の仕様を読み、テストで検証すべき振る舞いを洗い出す
2. 仕様に不明点や変更の必要があれば、この時点でユーザーに確認する
3. 振る舞いを 1 つずつ、TDD のサイクルで実装する
4. 区切りのよいところで `npm run check` を実行し、すべて成功することを確認してからコミットする
5. 作業の報告には、次の内容を含める
   - 実装した仕様(docs/specs/ の該当箇所)
   - 追加・変更したテストと、それらが実装前に失敗していたこと
   - `npm run check` の結果。失敗しているもの、実行できなかったものがあれば、隠さずに報告する
