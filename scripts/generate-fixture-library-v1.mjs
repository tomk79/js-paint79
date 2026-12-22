// 互換性テスト用のフィクスチャ test/fixtures/library-v1.json(ライブラリ、形式バージョン 1)を生成する。
// 注意: フィクスチャは形式バージョン 1 の互換性を保証するためのもの。既存のファイルを上書きしてはいけない
// (AGENTS.md の「データ形式の互換性」)。そのため、ファイルが存在する場合は何もしない。
//
// 手で組み立てた JSON ではなく、実際のエディタが librarychange で渡すライブラリを保存する。
// 利用者の操作(新しいパレットを作り、線を描いて保存する)を UI で行う
import { existsSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const out = new URL('../test/fixtures/library-v1.json', import.meta.url);
if (existsSync(out)) {
  console.error('test/fixtures/library-v1.json は既に存在するため、生成しません。');
  process.exit(1);
}

const server = await createServer({ server: { port: 5181, strictPort: true } });
await server.listen();
// PW_CHANNEL を指定すると、インストール済みのブラウザ(例: chrome)を使う
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await page.goto('http://localhost:5181/e2e/pages/editor.html');
  await page.waitForFunction(() => window.__ready === true);
  await page.evaluate(async () => {
    // アプリケーションが配列で渡すパレット: 赤・緑・青の 3 色を横に並べた 60 × 20px の画像
    const c = document.createElement('canvas');
    c.width = 60;
    c.height = 20;
    const ctx = c.getContext('2d');
    ['#ff0000', '#00ff00', '#0000ff'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(i * 20, 0, 20, 20);
    });
    const image = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
    const el = document.getElementById('editor-area');
    const editor = new window.Paint79Editor(el, {
      pixelRatio: 1,
      // 操作する UI の文言を日本語に固定する(既定ではブラウザの言語に従う)
      locale: 'ja',
      library: { palettes: [{ name: '三原色', image }] },
    });
    window.__library = new Promise((resolve) => {
      editor.on('librarychange', (e) => resolve(e.library.text()));
    });
  });

  // 「三原色」を複製した新しいパレットを作り、黒で横線を 1 本描いて保存する
  await page.getByRole('toolbar').first().getByRole('button', { name: '描画色' }).click();
  const popover = page.getByRole('dialog', { name: 'パレット' });
  await popover.getByRole('combobox', { name: 'パレット' }).selectOption({ label: '三原色' });
  await popover.getByRole('button', { name: '新しいパレット', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'パレットを編集' });
  const save = dialog.getByRole('button', { name: '保存' });
  // 編集エリアに画像を読み込み終えるまで、保存は無効
  await save.waitFor();
  while (!(await save.isEnabled())) await page.waitForTimeout(50);
  await dialog.getByRole('textbox', { name: 'パレット名' }).fill('三原色(線入り)');
  const canvas = dialog.getByRole('group', { name: '描画エリア' }).locator('canvas').first();
  const box = await canvas.boundingBox();
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 2, y, { steps: 8 });
  await page.mouse.up();
  await save.click();

  const text = await page.evaluate(() => window.__library);
  // 書き出したままの内容を保存する。読みやすさのための整形もしない
  writeFileSync(out, text);
  console.log(`生成しました: ${out.pathname}(${text.length} 文字)`);
} finally {
  await browser.close();
  await server.close();
}
