import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync, mkdirSync, existsSync, cpSync } from 'fs';
import { build as esbuild } from 'esbuild';

const srcDir = resolve(__dirname, 'src');
const distDir = resolve(__dirname, 'dist');
const publicDir = resolve(__dirname, 'public');

export default defineConfig({
  resolve: {
    alias: {
      '@': srcDir,
      '@shared': resolve(srcDir, 'shared'),
      '@background': resolve(srcDir, 'background'),
      '@content': resolve(srcDir, 'content'),
      '@processors': resolve(srcDir, 'processors'),
      '@plugins': resolve(srcDir, 'plugins'),
    },
  },
  build: {
    outDir: distDir,
    emptyOutDir: true,
    target: 'esnext',
    minify: false,
    rollupOptions: {
      input: {
        background: resolve(srcDir, 'background/index.ts'),
        content: resolve(srcDir, 'content/index.ts'),
        popup: resolve(srcDir, 'popup/index.html'),
        options: resolve(srcDir, 'options/index.html'),
        offscreen: resolve(srcDir, 'offscreen/index.html'),
      },
      output: {
        entryFileNames: (chunk) => {
          const name = chunk.name;
          return `src/${name}/index.js`;
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
  },
  plugins: [
    tailwindcss(),
    {
      name: 'copy-extension-assets',
      writeBundle() {
        // Copy manifest.json
        copyFileSync(
          resolve(publicDir, 'manifest.json'),
          resolve(distDir, 'manifest.json')
        );
        // Copy icons
        const iconsDir = resolve(publicDir, 'icons');
        const distIconsDir = resolve(distDir, 'icons');
        if (existsSync(iconsDir)) {
          mkdirSync(distIconsDir, { recursive: true });
          cpSync(iconsDir, distIconsDir, { recursive: true });
        }
      },
    },
    {
      name: 'bundle-content-script',
      async closeBundle() {
        // Content scripts cannot use ESM imports in Chrome.
        // Re-bundle with esbuild as self-contained IIFE.
        await esbuild({
          entryPoints: [resolve(srcDir, 'content/index.ts')],
          bundle: true,
          format: 'iife',
          outfile: resolve(distDir, 'src/content/index.js'),
          target: 'esnext',
        });
      },
    },
  ],
});
