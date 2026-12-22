import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  base: './',
  build: command === 'build' && mode !== 'demo'
    ? {
        lib: { entry: 'src/index.ts', formats: ['es'], fileName: 'index', cssFileName: 'croft' },
        rollupOptions: { external: [/^react($|\/)/, /^react-dom($|\/)/] },
      }
    : { outDir: 'dist-demo', rollupOptions: { input: ['index.html', 'soc.html', 'tasks.html', 'vacuum.html'] } },
}))
