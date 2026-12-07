import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// デモページを静的サイトとしてビルドする設定(GitHub Pages への公開用)。
// ライブラリのビルド(vite.config.mts)とは別にし、dist/ には影響させない。
// ルートはリポジトリの直下のままにして、デモの `/src/index.ts` 等の読み込みを開発サーバーと同じく解決させる。
// そのため出力は demo-dist/demo/ 以下になり、公開先の URL は /js-paint79/demo/ になる。
export default defineConfig({
  // GitHub Pages のプロジェクトサイトは /<リポジトリ名>/ 以下で配信される
  base: '/js-paint79/',
  build: {
    outDir: 'demo-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'demo/index.html'),
        editor: resolve(import.meta.dirname, 'demo/editor.html'),
      },
    },
  },
});
