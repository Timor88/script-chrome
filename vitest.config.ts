import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

const srcDir = resolve(__dirname, 'src');

export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(srcDir, 'shared'),
      '@background': resolve(srcDir, 'background'),
      '@content': resolve(srcDir, 'content'),
      '@processors': resolve(srcDir, 'processors'),
      '@plugins': resolve(srcDir, 'plugins'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
