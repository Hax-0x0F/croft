// Tries the package the way an app gets it: packs it, puts the files of the tarball into node_modules of a small app
// outside this repo, and there reads its pages, checks its types and runs `croft-check` and `croft-skill`. Then it builds that app with
// Vite and opens it in a browser.
//   node scripts/check-package.mjs [chromium|firefox|webkit]
// The app gets only what the packed package.json names, so an import of anything else fails. Those packages are linked
// from this repo, in the versions of the lockfile, so the check needs no network. Exit codes are as in check-a11y.mjs.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { requireBrowsers } from './browsers.mjs'
import { homeOf, packedPageProblems, refProblem } from './packed-pages.mjs'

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

// What the compiler sees of the package in an app.
const TYPED = `
import { Button, CroftProvider, DataTable, Page, defineBrand, useSorted, type TableColumns } from 'croft'
import 'croft/croft.css'

const brand = defineBrand({ accent: '#0e7c86', accentDark: '#2cc5d2' })
export const page = <CroftProvider lang="en" brand={brand}><Page title="A"><Button label="A" onPress={() => {}} /></Page></CroftProvider>
// @ts-expect-error a button that cannot be used says why: this line passes only with the types of the package
export const wrong = <Button label="A" onPress={() => {}} disabled />

const columns: TableColumns<string> = [{ header: 'A', cell: (r) => r, sort: (r) => r }]
export function Table() {
  const sorted = useSorted(['a'], columns, { by: 'A' })
  return <DataTable label="A" {...sorted} columns={columns} rowKey={(r) => r} empty={{ title: 'A' }} />
}
`
const TSCONFIG = {
  compilerOptions: { target: 'ES2023', lib: ['ES2023', 'DOM'], module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', strict: true, noEmit: true, types: ['vite/client'] },
  include: ['src'],
}
/** The pages that an app needs. A page that one of them links to is found by the check of the links. */
const PAGES = ['skill/SKILL.md', 'README.md', 'HIG.md', 'docs/forms.md', 'docs/accessibility.md', 'docs/text.md', 'docs/moving.md', 'docs/changes.md']

/** Runs node in the small app and gives what it said, whether it passed or not. */
function node(dir, ...args) {
  const run = spawnSync(process.execPath, args, { cwd: dir, encoding: 'utf8' })
  return { status: run.status, said: run.stdout + run.stderr }
}

/** Packs croft and installs the files into `dir`, without the network. */
function install(dir) {
  execFileSync('pnpm', ['pack', '--pack-destination', dir], { cwd: ROOT, stdio: 'pipe' })
  const modules = join(dir, 'node_modules')
  mkdirSync(modules)
  const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const { version, docsRef } = manifest
  execFileSync('tar', ['-xzf', join(dir, `croft-${version}.tgz`), '-C', modules])
  renameSync(join(modules, 'package'), join(modules, 'croft'))
  const packed = JSON.parse(readFileSync(join(modules, 'croft/package.json'), 'utf8'))
  for (const dependency of Object.keys({ ...packed.dependencies, ...packed.peerDependencies })) {
    mkdirSync(dirname(join(modules, dependency)), { recursive: true })
    symlinkSync(realpathSync(join(ROOT, 'node_modules', dependency)), join(modules, dependency), 'dir')
  }
  // What an app with TypeScript and Vite has of its own.
  for (const own of ['@types/react', '@types/react-dom', 'vite']) {
    mkdirSync(dirname(join(modules, own)), { recursive: true })
    symlinkSync(realpathSync(join(ROOT, 'node_modules', own)), join(modules, own), 'dir')
  }
  writeFileSync(join(dir, 'package.json'), '{ "private": true, "type": "module" }\n')
  return { packed, croft: join(modules, 'croft'), version, docsRef, home: homeOf(manifest) }
}

function checkPages({ croft, version, docsRef, home }) {
  const missing = PAGES.filter((page) => !existsSync(join(croft, page))).map((page) => `${page}: not in the package`)
  const problems = [refProblem(ROOT, version, docsRef), ...missing, ...packedPageProblems(croft, ROOT, docsRef, home)].filter(Boolean)
  if (problems.length) throw new Error(['The pages of the package do not work in an app.', ...problems].join('\n'))
}

function checkTypes(dir) {
  mkdirSync(join(dir, 'src'))
  writeFileSync(join(dir, 'src/page.tsx'), TYPED)
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(TSCONFIG))
  const { status, said } = node(dir, join(ROOT, 'node_modules/typescript/bin/tsc'))
  if (status !== 0) throw new Error(`The types of the package do not work in an app.\n${said}`)
}

/** `croft-check` as package.json of the package names it: it passes what follows the library and reports what does not. */
function checkCroftCheck(dir, { packed, croft }) {
  const check = () => node(dir, join(croft, packed.bin['croft-check']), 'src')
  const clean = check()
  writeFileSync(join(dir, 'src/own.tsx'), 'export const own = <button />\n')
  const found = check()
  rmSync(join(dir, 'src/own.tsx'))
  if (clean.status !== 0 || found.status !== 1) throw new Error(`croft-check of the package does not work in an app.\n${clean.said}${found.said}`)
}

/** `croft-skill` as package.json of the package names it: a second run changes nothing, and through the link an agent
 *  finds a skill with a name and a description. */
function checkSkill(dir, { packed, croft }) {
  const runs = [1, 2].map(() => node(dir, join(croft, packed.bin['croft-skill'])))
  const link = join(dir, '.claude/skills/croft')
  if (runs.some((run) => run.status !== 0)) throw new Error(`croft-skill of the package does not work in an app.\n${runs.map((run) => run.said).join('')}`)
  if (process.platform !== 'win32' && readlinkSync(link) !== '../../node_modules/croft/skill') throw new Error('croft-skill made a link that does not follow the version of the package.')
  if (!/^---\nname: croft\ndescription: \S.*\n---\n/.test(readFileSync(join(link, 'SKILL.md'), 'utf8'))) throw new Error('The skill of the package has no name and description.')
}

async function checkBrowser(dir) {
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
  const app = install(dir)
  checkPages(app)
  checkTypes(dir)
  checkCroftCheck(dir, app)
  checkSkill(dir, app)
  await checkBrowser(dir)
  console.log(`package: in an app that installs it, the pages, the types, croft-check and the skill work, and it draws in ${name}`)
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
