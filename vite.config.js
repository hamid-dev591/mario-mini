import { defineConfig } from 'vite';

// Production builds are minified with esbuild, strip development-only code and
// do not emit source maps. No obfuscation is applied: aggressive obfuscation
// can break Phaser and offers no real protection for browser JavaScript.
export default defineConfig(({ command }) => ({
  base: './',
  build: {
    target: 'es2020',
    sourcemap: false,
    minify: 'esbuild',
    cssMinify: true,
    chunkSizeWarningLimit: 1800,
    esbuild: {
      legalComments: 'none',
      drop: command === 'build' ? ['console', 'debugger'] : [],
    },
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
}));
