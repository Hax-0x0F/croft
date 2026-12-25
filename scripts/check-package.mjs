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

// Three screens of an app that routes with the part after "#", as most first panels do: a long list, its entries and
// sign-in. Entry 30 is as long as the list, and the others are short. The app brings no code that scrolls or moves the focus. Without JSX, so it needs no plugin.
const APP = `
import { createElement as h, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, CroftProvider, DataTable, Page, Row, Rows, Section, Select, Shell, SignIn, useAddress } from 'croft'
import 'croft/croft.css'
import { House } from 'lucide-react'

const ROWS = Array.from({ length: 40 }, (_, i) => String(i + 1))
const COLUMNS = [{ header: 'Name', cell: (row) => 'Item ' + row }]

function useHash() {
  const [hash, setHash] = useState(location.hash || '#/')
  useEffect(() => {
    const update = () => setHash(location.hash || '#/')
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return hash
}

function List() {
  const [value, setValue] = useState('a')
  const [mark, setMark] = useAddress('mark', 'no')
  return h(Page, { title: 'Package' },
    h(Select, { label: 'Choice', value, onChange: setValue, options: [{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }] }),
    h(DataTable, { label: 'Items', columns: COLUMNS, rows: ROWS, rowKey: (row) => row, rowHref: (row) => '#/item/' + row, empty: { title: 'None' } }),
    h(Button, { label: mark === 'no' ? 'Mark' : 'Marked', onPress: () => setMark('yes') }))
}

function Door() {
  const [problem, setProblem] = useState()
  return h(SignIn, { name: 'Probe', login: 'name', problem, onSubmit: () => setProblem('refused') })
}

function App() {
  const [, section, id] = useHash().split('?')[0].split('/')
  const icon = h(House, { size: 20, 'aria-hidden': true })
  return h(CroftProvider, { lang: 'en' }, section === 'sign-in' ? h(Door) :
    h(Shell, { name: 'Probe', current: '#/', nav: [{ href: '#/', label: 'Start', icon }] },
      section === 'item'
        ? h(Page, { title: 'Item ' + id, back: { href: '#/', label: 'All items' } }, h(Section, { title: 'Facts' }, h(Rows, null, (id === '30' ? ROWS : ['1']).map((row) => h(Row, { key: row, label: 'Fact ' + row, value: row })))))
        : h(List)))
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
const PAGES = ['skill/SKILL.md', 'README.md', 'HIG.md', 'docs/forms.md', 'docs/session.md', 'docs/lists.md', 'docs/accessibility.md', 'docs/text.md', 'docs/moving.md', 'docs/changes.md']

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

/** Waits until what `test` says of the page holds. */
const holds = (page, test, arg, what) => page.waitForFunction(test, arg).catch(() => { throw new Error(what) })
const onTitle = (text) => document.activeElement?.tagName === 'H1' && document.activeElement.textContent === text

/** From a long list to an entry and back: a new screen starts at its top with the focus on its title, Back gives the
 *  place in the list again, also after a shorter screen, and a change after "?" moves nothing. */
async function checkScreens(page, shown) {
  await page.getByRole('button', { name: 'Mark' }).scrollIntoViewIfNeeded()
  const low = await page.evaluate(() => scrollY)
  await page.getByRole('button', { name: 'Mark' }).click()
  await shown(page.getByRole('button', { name: 'Marked' }))
  if (low === 0 || await page.evaluate(() => scrollY) !== low) throw new Error('A change after "?" of the address moved the page.')
  for (const item of ['Item 30', 'Item 31']) {
    await page.getByRole('link', { name: item, exact: true }).scrollIntoViewIfNeeded()
    const at = await page.evaluate(() => scrollY)
    await page.getByRole('link', { name: item, exact: true }).click()
    await shown(page.getByRole('heading', { name: item }))
    await holds(page, () => scrollY === 0, undefined, `The new screen of ${item} did not start at its top.`)
    await holds(page, onTitle, item, `The new screen of ${item} did not take the focus to its title.`)
    await page.goBack()
    await shown(page.getByRole('heading', { name: 'Package' }))
    await holds(page, (at) => Math.abs(scrollY - at) < 2, at, `Back from ${item} did not give the place in the list again.`)
    await holds(page, onTitle, 'Package', `Back from ${item} did not take the focus to the title.`)
  }
}

/** Sign-in with a user name. */
async function checkSignIn(page, shown) {
  await page.evaluate(() => { location.hash = '#/sign-in' })
  const field = page.getByRole('textbox', { name: 'User name' })
  await shown(field)
  const is = await field.evaluate((el) => [el.type, el.getAttribute('autocomplete'), el.form.getAttribute('autocapitalize')].join(' '))
  if (is !== 'text username none') throw new Error(`The field of the user name is "${is}".`)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await shown(page.getByText('Enter your user name.'))
  await field.fill('anna')
  await page.getByLabel('Password').fill('wrong')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await shown(page.getByText('The user name or the password is wrong.'))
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
    await checkScreens(page, shown)
    await checkSignIn(page, shown)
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
