// Builds round 13 into a folder of static files for a private Claude artifact:
//   pnpm exec vite build --config docs/questions/round-13/vite.config.ts
// The page runs there in a sandboxed frame. A module script would need CORS headers in it, so the samples are one classic
// script, and every address is relative.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const here = fileURLToPath(new URL('.', import.meta.url))
const page: Plugin = { name: 'the-page', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'index.html', source: readFileSync(`${here}index.html`, 'utf8') }) } }
const classic: Plugin = { name: 'classic-script', apply: 'build', enforce: 'post', transformIndexHtml: { order: 'post', handler: (html) => html.replaceAll(' crossorigin', '').replace('<script type="module"', '<script defer') } }

export default defineConfig({
  root: here,
  base: './',
  plugins: [react(), page, classic],
  build: {
    outDir: fileURLToPath(new URL('../../../work/round-13', import.meta.url)), emptyOutDir: true, modulePreload: false, cssCodeSplit: false,
    // One classic script on purpose, so it is larger than what the warning expects.
    chunkSizeWarningLimit: 1000,
    rollupOptions: { input: `${here}sample.html`, output: { format: 'iife', entryFileNames: 'sample.js', assetFileNames: 'sample.[ext]' } },
  },
})
