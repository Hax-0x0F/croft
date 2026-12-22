import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { demoNotices } from './scripts/third-party.mjs'

// A page that names no icon makes the browser ask the root of the host for one, which a project site does not have.
const noIcon: Plugin = { name: 'no-icon', transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'icon', href: 'data:,' }, injectTo: 'head' }] }

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), noIcon, mode === 'demo' && demoNotices()],
  base: './',
  build: command === 'build' && mode !== 'demo'
    ? {
        lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index', cssFileName: 'croft' },
        rollupOptions: { external: [/^react($|\/)/, /^react-dom($|\/)/] },
      }
    : { outDir: 'dist-demo', rollupOptions: { input: ['index.html', 'soc.html', 'tasks.html', 'vacuum.html'] } },
}))
