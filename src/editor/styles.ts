// Paint79Editor のスタイル。Shadow DOM の中にだけ適用する(docs/specs/editor.md の「表示の独立性」)。
// コンテナクエリの値は logic.ts の STANDARD_MIN_WIDTH / STANDARD_MIN_HEIGHT と同じにすること
export const CSS = `
/* ホスト要素には、利用者のページの CSS(#container > * 等)も当たる。通常の宣言では外側の CSS が
   優先されるが、!important の宣言は Shadow DOM の内側が優先されるため、すべて !important にする */
:host {
  all: initial !important;
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  /* 各言語の文字を、利用者のページと同じ書体で表示するため、書体だけは container から継承する */
  font-family: inherit !important;
}

.root {
  --bg: #f3f3f5;
  --surface: #ffffff;
  --text: #1f1f24;
  --muted: #5f6068;
  --border: #d0d0d7;
  --accent: #2563eb;
  --accent-text: #ffffff;
  --danger: #c62828;
  --selected: #dbe6fd;
  --hover: rgba(0, 0, 0, 0.06);
  --area: #e2e2e7;
  --shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  /* 透明部分の市松模様の色。--checker-a が左上のマス */
  --checker-a: #ffffff;
  --checker-b: #cccccc;
  color-scheme: light;
  container-type: size;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  color: var(--text);
  background: var(--bg);
  font-size: 14px;
  line-height: 1.4;
  -webkit-tap-highlight-color: transparent;
}

.root[data-scheme='dark'] {
  --bg: #1e1f24;
  --surface: #2a2b31;
  --text: #ececf1;
  --muted: #a3a4ad;
  --border: #44454e;
  --accent: #7aa2ff;
  --accent-text: #10131a;
  --danger: #ff8a80;
  --selected: #2c3a5e;
  --hover: rgba(255, 255, 255, 0.08);
  --area: #141518;
  --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
  --checker-a: #555555;
  --checker-b: #3d3d3d;
  color-scheme: dark;
}

@media (prefers-color-scheme: dark) {
  .root[data-scheme='auto'] {
    --bg: #1e1f24;
    --surface: #2a2b31;
    --text: #ececf1;
    --muted: #a3a4ad;
    --border: #44454e;
    --accent: #7aa2ff;
    --accent-text: #10131a;
    --danger: #ff8a80;
    --selected: #2c3a5e;
    --hover: rgba(255, 255, 255, 0.08);
    --area: #141518;
    --shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
    --checker-a: #555555;
    --checker-b: #3d3d3d;
    color-scheme: dark;
  }
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

/* ペンで描く手のひらが UI に触れたまま止まると、iOS はそれを長押しとして扱って選択を始め、
   その後のペンの入力が描画に届かなくなるため、選択と長押しのメニューを抑止する
   (docs/specs/editor.md の「選択の抑止」)。WebKit では user-select と -webkit-user-select が別に扱われ、
   古い Safari は接頭辞付きにしか対応していないため、両方を指定する */
.root,
.root * {
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
}

/* 文字を入力する欄では、入力した文字を選択・編集できるようにする。iOS では、選択を抑止した欄に
   文字を入力できなくなることもある */
.root input[type='number'],
.root input[type='text'] {
  -webkit-user-select: text;
  user-select: text;
  -webkit-touch-callout: default;
}

button,
input,
select {
  font: inherit;
  color: inherit;
}

[hidden] {
  display: none !important;
}

.editor {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-areas:
    'toolbar toolbar'
    'area panel';
}

/* ---- ツールバー ---- */

.toolbar {
  grid-area: toolbar;
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 52px;
  padding: 4px;
  overflow-x: auto;
  background: var(--surface);
  border-block-end: 1px solid var(--border);
}

.toolbar .separator {
  width: 1px;
  height: 28px;
  margin-inline: 4px;
  background: var(--border);
  flex: none;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  flex: none;
}

.btn.icon-only {
  padding: 0;
}

.btn:hover:not(:disabled) {
  background: var(--hover);
}

.btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.btn[aria-pressed='true'],
.btn[aria-expanded='true'] {
  background: var(--selected);
  color: var(--accent);
}

.btn svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}

.color .swatch {
  width: 30px;
  height: 30px;
  border: 1px solid var(--border);
  border-radius: 50%;
}

.width-value {
  min-width: 2ch;
  font-variant-numeric: tabular-nums;
}

.zoom-value {
  min-width: 5ch;
  font-variant-numeric: tabular-nums;
}

.compact-only {
  display: none !important;
}

/* ---- 描画エリア ---- */

.area {
  grid-area: area;
  position: relative;
  overflow: hidden;
  background: var(--area);
  touch-action: none;
}

/* 選択ツールと移動のカーソル。:where() で詳細度を下げ、表示位置を移動する操作の手の形を優先する */
.area:where([data-tool='marquee'], [data-tool='lasso']) canvas {
  cursor: crosshair;
}

.area:where([data-tool='move']) canvas {
  cursor: move;
}

.area[data-hand],
.area[data-hand] * {
  cursor: grab;
}

.area[data-panning],
.area[data-panning] * {
  cursor: grabbing;
}

.area:focus-visible {
  outline-offset: -2px;
}

.stage {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
  /* 透明部分を余白と区別するための市松模様。canvas に描かず、canvas の後ろに CSS で敷くことで、
     完成イメージ・書き出す画像・スポイトで読み取る色に含まれないようにする。
     .stage は scale() で拡縮されるため、大きさを表示倍率(--zoom)で割り、画面上のマスの大きさを
     表示倍率によらず一定にする(拡大したときにマスが大きくなりすぎないようにするため) */
  background: repeating-conic-gradient(var(--checker-b) 0 25%, var(--checker-a) 0 50%) 0 0 /
    calc(16px / var(--zoom, 1)) calc(16px / var(--zoom, 1));
  /* 枠線は、表示倍率(--zoom。scale() で拡縮される)によらず 1 CSS ピクセルにする */
  box-shadow: 0 0 0 calc(1px / var(--zoom, 1)) var(--border);
  /* キャンバスの内容は、右から左の言語でも反転しない */
  direction: ltr;
}

/* ---- レイヤーパネル ---- */

.panel {
  grid-area: panel;
  display: flex;
  flex-direction: column;
  width: 280px;
  min-height: 0;
  /* 高さが足りない場合は、一覧を最小の高さまで縮めた上で、パネル全体をスクロールする。
     下部の操作(不透明度・合成モード等)が、エディタの範囲の外で切れないようにするため */
  overflow-y: auto;
  background: var(--surface);
  border-inline-start: 1px solid var(--border);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 0 4px 0 12px;
  padding-inline: 12px 4px;
  border-block-end: 1px solid var(--border);
}

.panel-header h2 {
  margin: 0;
  font-size: 1em;
  font-weight: 600;
}

.layer-list {
  flex: 1 1 auto;
  min-height: 88px;
  margin: 0;
  padding: 4px;
  overflow-y: auto;
  list-style: none;
}

.layer {
  display: flex;
  align-items: center;
  gap: 2px;
  border-radius: 8px;
}

.layer[data-active] {
  background: var(--selected);
}

.layer .visible {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
}

.layer .visible input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--accent);
}

.layer .select {
  flex: 1 1 auto;
  min-width: 0;
  justify-content: flex-start;
  padding-inline: 4px;
  text-align: start;
}

.layer .select span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.layer .locked {
  display: inline-flex;
  width: 28px;
  justify-content: center;
  color: var(--muted);
  flex: none;
}

.layer .locked svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

.layer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 4px;
  border-block-start: 1px solid var(--border);
}

.layer-props {
  display: grid;
  gap: 8px;
  padding: 8px 12px 12px;
  border-block-start: 1px solid var(--border);
}

.field {
  display: grid;
  gap: 4px;
}

.field-label {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
}

.field input[type='range'] {
  width: 100%;
  min-height: 44px;
  margin: 0;
  accent-color: var(--accent);
}

.field select {
  /* Safari は標準の見た目の select に min-height を適用しないため、標準の見た目を使わない */
  appearance: none;
  -webkit-appearance: none;
  min-height: 44px;
  padding-block: 0;
  padding-inline: 8px 28px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background-color: var(--surface);
  /* 開閉を示す矢印 */
  background-image:
    linear-gradient(45deg, transparent 50%, currentColor 50%),
    linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-position:
    calc(100% - 16px) 50%,
    calc(100% - 11px) 50%;
  background-size: 5px 5px;
  background-repeat: no-repeat;
}

.root[dir='rtl'] .field select {
  background-position:
    11px 50%,
    16px 50%;
}

.rename-form {
  display: grid;
  gap: 8px;
  padding: 8px 12px;
  border-block-start: 1px solid var(--border);
}

.rename-form input {
  min-height: 44px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
}

.rename-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.rename-buttons .btn {
  border: 1px solid var(--border);
}

.rename-buttons .btn.primary {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-text);
}

/* ---- ポップオーバー・メニュー ---- */

.popup {
  position: absolute;
  z-index: 20;
  min-width: 200px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  box-shadow: var(--shadow);
}

.menu {
  min-width: 160px;
  padding: 4px;
  /* 項目が多く、エディタの下端まで(PopupController が max-height を設定する)に収まらない場合に、
     スクロールして最後の項目まで操作できるようにする */
  overflow-y: auto;
}

.menu .btn {
  width: 100%;
  justify-content: flex-start;
}

/* 項目を縦に並べ、幅を最も長い項目に合わせる(左端のトリガーから開いても、横いっぱいに広がらないように) */
.selection-menu {
  display: flex;
  flex-direction: column;
}

/* 高さが足りない場合も、項目を縮めずにスクロールする */
.selection-menu > .btn {
  flex-shrink: 0;
}

.zoom-heading {
  gap: 16px;
  padding: 6px 10px;
  font-variant-numeric: tabular-nums;
}

/* ---- ブラシの設定 ---- */

.brush-popover {
  display: grid;
  gap: 8px;
  width: 260px;
  max-width: calc(100% - 8px);
  /* 項目が多い水彩でも、エディタの下端で切れずにスクロールして操作できるようにする */
  overflow-y: auto;
  box-sizing: border-box;
}

.brush-popover[hidden] {
  display: none;
}

.brush-heading {
  color: var(--text);
  font-weight: 600;
}

.brush-fields {
  display: grid;
  gap: 4px;
}

.brush-value {
  font-variant-numeric: tabular-nums;
}

/* ---- 画像サイズのダイアログ ---- */

.dialog {
  /* エディタの中央に表示する。収まらない場合はダイアログの中をスクロールする */
  inset: 0;
  width: min(360px, calc(100% - 16px));
  height: fit-content;
  max-height: calc(100% - 16px);
  margin: auto;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 12px 16px;
}

.dialog:not([data-open]) {
  display: none;
}

.dialog h2 {
  margin: 0 0 8px;
  font-size: 1em;
  font-weight: 600;
}

.dialog-form {
  display: grid;
  gap: 10px;
}

.dialog-form p {
  margin: 0;
}

.current-size {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.size-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.size-input {
  display: flex;
  align-items: center;
  gap: 6px;
}

.size-input .unit {
  color: var(--muted);
}

.size-fields input {
  flex: 1 1 auto;
  width: 0;
  min-width: 0;
  min-height: 44px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  font-variant-numeric: tabular-nums;
}

.dialog .check {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  cursor: pointer;
}

.dialog .check input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--accent);
}

.dialog .modes {
  display: flex;
  flex-wrap: wrap;
  column-gap: 16px;
  margin: 0;
  padding: 0;
  border: 0;
}

.dialog .modes legend {
  padding: 0;
}

.method-options {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 12px;
}

.anchor-grid {
  display: grid;
  grid-template-columns: repeat(3, 44px);
  grid-auto-rows: 44px;
  justify-content: start;
  /* キャンバスの内容は、右から左の言語でも反転しないため、基準点の並びも反転しない */
  direction: ltr;
}

.anchor-cell {
  display: flex;
  cursor: pointer;
}

.anchor-grid input {
  width: 18px;
  height: 18px;
  margin: auto;
  accent-color: var(--accent);
  cursor: pointer;
}

.anchor-cell:has(input:disabled) {
  cursor: default;
}

.anchor-grid input:disabled,
.dialog select:disabled {
  opacity: 0.4;
  cursor: default;
}

.dialog-error {
  color: var(--danger);
}

/* ---- パレット ---- */

.btn.primary {
  background: var(--accent);
  color: var(--accent-text);
}

.btn.primary:hover:not(:disabled) {
  background: var(--accent);
  filter: brightness(1.08);
}

.btn.danger {
  color: var(--danger);
}

.palette {
  display: grid;
  gap: 8px;
  max-width: calc(100% - 8px);
  /* 高さの低いエディタでは、下の項目(カラーコード、ボタン)まで届くよう、中をスクロールする */
  overflow-y: auto;
  box-sizing: border-box;
}

.palette-status,
.palette-image-error {
  margin: 0;
  color: var(--muted);
}

.palette-frame {
  display: flex;
  justify-content: center;
  /* 白や黒のチップも見分けられるよう、中間の色の背景に置く */
  padding: 4px;
  border-radius: 6px;
  background: #808080;
}

.palette-image {
  display: block;
  /* 押したまま動かして色を取るため、スクロール・拡大のジェスチャーにしない */
  touch-action: none;
  cursor: crosshair;
}

.palette-image-error {
  padding: 16px 8px;
  color: #ffffff;
}

.palette-code {
  display: flex;
  align-items: end;
  gap: 8px;
}

.palette-code .swatch {
  width: 44px;
  height: 44px;
  border: 1px solid var(--border);
  border-radius: 8px;
  flex: none;
}

.palette-code .field {
  flex: 1 1 auto;
}

.color-code,
.palette-name input {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
}

.color-code {
  font-variant-numeric: tabular-nums;
}

.color-code[aria-invalid='true'] {
  border-color: var(--danger);
}

.palette .dialog-error {
  margin: 0;
}

.palette-actions,
.palette-confirm-buttons,
.palette-dialog-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.palette-confirm {
  display: grid;
  gap: 8px;
  padding: 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.palette-confirm p {
  margin: 0;
}

.palette-dialog {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}

.palette-dialog > .palette-confirm {
  margin: 8px;
}

.palette-dialog-header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 8px;
  padding: 8px;
  background: var(--surface);
  border-block-end: 1px solid var(--border);
}

.palette-dialog h2 {
  width: 100%;
  margin: 0;
  font-size: 1em;
  font-weight: 600;
}

.palette-name {
  flex: 1 1 160px;
}

.palette-dialog-header .dialog-error {
  width: 100%;
  margin: 0;
}

.palette-name input:disabled {
  color: var(--muted);
}

.palette-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}

.focus-guard {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

/* ---- コンパクトレイアウト ---- */

@container (width < 640px) or (height < 480px) {
  .editor {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'toolbar'
      'area';
  }

  .toolbar {
    gap: 0;
  }

  .toolbar .separator,
  .standard-only {
    display: none !important;
  }

  .compact-only {
    display: inline-flex !important;
  }

  .panel {
    position: absolute;
    z-index: 10;
    inset-block: 52px 0;
    inset-inline-end: 0;
    width: min(320px, 100%);
    border-inline-start: 1px solid var(--border);
    box-shadow: var(--shadow);
  }

  .panel:not([data-open]) {
    display: none;
  }
}
`;

/** スタイルシートを作る。構築可能なスタイルシートは作成した文書でしか使えないため、エディタごとに作る */
export function createStyleSheet(): CSSStyleSheet {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS);
  return sheet;
}
