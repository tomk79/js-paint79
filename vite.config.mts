import { resolve } from 'node:path';
import { defineConfig, type LibraryOptions } from 'vite';

// 組み込んだライブラリのライセンス表示の所在を示す
const BANNER =
  '/*! @tomk79/paint79 | MIT License | includes ag-psd (MIT), pako (MIT AND Zlib), base64-js (MIT). See THIRD-PARTY-NOTICES.txt */';

const CORE_ENTRY = resolve(__dirname, 'src/index.ts');

// ライブラリモードでは、UMD を複数のエントリで同時に出力できず、ES Modules を同時に出力すると
// Paint79 本体が共有のチャンクに分けられてしまう。そのため、ビルドを 4 回に分ける(package.json の build)
// - 既定: dist/paint79.mjs(ES Modules)
// - esm-editor: dist/paint79-editor.mjs(ES Modules)。Paint79 本体は含めず dist/paint79.mjs を読み込む
//   (本体を重複して含めず、利用者が読み込む Paint79 と同じクラスを共有するため)
// - umd-core: dist/paint79.js(グローバル変数 Paint79)
// - umd-editor: dist/paint79-editor.js(グローバル変数 Paint79Editor)。Paint79 本体を内部に含む
interface Build {
  lib: LibraryOptions;
  /** ライブラリを組み込むか(ライセンス表示を付けるか) */
  bundlesLibraries: boolean;
  /** Paint79 本体を外部の dist/paint79.mjs から読み込むか */
  externalCore?: boolean;
}

const BUILDS: Record<string, Build> = {
  production: {
    lib: { entry: CORE_ENTRY, formats: ['es'], fileName: () => 'paint79.mjs' },
    bundlesLibraries: true,
  },
  'esm-editor': {
    lib: { entry: 'src/editor.ts', formats: ['es'], fileName: () => 'paint79-editor.mjs' },
    bundlesLibraries: false,
    externalCore: true,
  },
  'umd-core': {
    lib: { entry: CORE_ENTRY, name: 'Paint79', formats: ['umd'], fileName: () => 'paint79.js' },
    bundlesLibraries: true,
  },
  'umd-editor': {
    lib: {
      entry: 'src/editor.ts',
      name: 'Paint79Editor',
      formats: ['umd'],
      fileName: () => 'paint79-editor.js',
    },
    bundlesLibraries: true,
  },
};

export default defineConfig(({ mode }) => {
  const build = BUILDS[mode] ?? BUILDS.production!;
  return {
    build: {
      lib: build.lib,
      // 最初のビルドで dist/ を空にし、以降のビルドではそこに追加する
      emptyOutDir: build === BUILDS.production,
      sourcemap: true,
      rollupOptions: {
        external: build.externalCore ? [CORE_ENTRY] : [],
        output: {
          exports: 'default',
          paths: build.externalCore ? { [CORE_ENTRY]: './paint79.mjs' } : {},
          // banner は UMD 版の圧縮で消えるため、圧縮の後に付ける postBanner を使う
          postBanner: build.bundlesLibraries ? BANNER : '',
        },
      },
    },
    server: {
      port: 5179,
      strictPort: true,
    },
  };
});
