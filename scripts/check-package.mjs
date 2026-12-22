// Loads the built package the way an app does: packs it, puts the files of the tarball into node_modules of a small app
// outside this repo, builds that app with Vite and opens it in a browser. Needs `pnpm build` first.
//   node scripts/check-package.mjs [chromium|firefox|webkit]
// The app gets only what the packed package.json names, so an import of anything else fails. Those packages are linked
// from this repo, in the versions of the lockfile, so the check needs no network. Exit codes are as in check-a11y.mjs.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { requireBrowsers } from './browsers.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const name = process.argv[2] ?? 'chromium'
const [browser] = await requireBrowsers([name], 'PACKAGE')

// Shell, Page, Select and an icon. Without JSX, so the app needs no plugin.
const APP = `
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CroftProvider, Page, Select, Shell } from 'croft'
import 'croft/croft.css'
import { House } from 'lucide-react'

function App() {
  const [value, setValue] = useState('a')
  const icon = h(House, { size: 20, 'aria-hidden': true })
  return h(CroftProvider, { lang: 'en' },
    h(Shell, { name: 'Probe', current: '#/', nav: [{ href: '#/', label: 'Start', icon }] },
      h(Page, { title: 'Package' },
        h(Select, { label: 'Choice', value, onChange: setValue, options: [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }] }))))
}
createRoot(document.getElementById('root')).render(h(App))
`

async function run(dir) {
  execFileSync('pnpm', ['pack', '--pack-destination', dir], { cwd: ROOT, stdio: 'pipe' })
  const modules = join(dir, 'node_modules')
  mkdirSync(modules)
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  execFileSync('tar', ['-xzf', join(dir, `croft-${version}.tgz`), '-C', modules])
  renameSync(join(modules, 'package'), join(modules, 'croft'))
  const packed = JSON.parse(readFileSync(join(modules, 'croft/package.json'), 'utf8'))
  for (const dependency of Object.keys({ ...packed.dependencies, ...packed.peerDependencies })) {
    mkdirSync(dirname(join(modules, dependency)), { recursive: true })
    symlinkSync(realpathSync(join(ROOT, 'node_modules', dependency)), join(modules, dependency), 'dir')
  }
  writeFileSync(join(dir, 'package.json'), '{ "private": true, "type": "module" }\n')
  writeFileSync(join(dir, 'index.html'), '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>Probe</title><div id="root"></div><script type="module" src="./app.js"></script>\n')
  writeFileSync(join(dir, 'app.js'), APP)

  const vite = { root: dir, configFile: false, logLevel: 'error' }
  await build(vite)
  const server = await preview({ ...vite, preview: { host: '127.0.0.1', port: 0 } })
  const errors = []
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()) })
    // An error at load leaves an empty page, so each wait ends at the first error.
    const failed = new Promise((_, reject) => { page.once('pageerror', reject) })
    failed.catch(() => {})
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`)
    const shown = (locator) => Promise.race([locator.waitFor(), failed])
    await shown(page.getByRole('heading', { name: 'Package' }))
    await shown(page.locator('.croft-nav svg'))
    // The open list is drawn by Base UI in a portal.
    await page.getByRole('combobox', { name: 'Choice' }).click()
    await shown(page.getByRole('option', { name: 'Second' }))
    await page.getByRole('option', { name: 'Second' }).click()
    await shown(page.getByRole('combobox', { name: 'Choice' }).filter({ hasText: 'Second' }))
    if (errors.length) throw new Error('The page reported errors.')
  } catch (e) {
    throw new Error([`The built package does not work in an app, in ${name}. ${e.message}`, ...errors].join('\n'))
  } finally {
    await server.close()
  }
}

const dir = mkdtempSync(join(tmpdir(), 'croft-package-'))
try {
  await run(dir)
  console.log(`package: an app that installs it builds and draws in ${name}`)
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
