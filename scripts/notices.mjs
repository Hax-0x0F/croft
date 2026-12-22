// THIRD-PARTY-LICENSES.txt lists the code of others inside dist/. `pnpm notices` writes it, `pnpm check` compares it.
// Also fails when a package that an app installs with croft comes under a licence that is not allowed.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { entries, manifest, packageDir } from './third-party.mjs'

const FILE = 'THIRD-PARTY-LICENSES.txt'
const ROOT = fileURLToPath(new URL('..', import.meta.url))

// The modules of the library, built as for the package and kept in memory.
const ids = []
const collect = { name: 'collect-modules', generateBundle: (_, bundle) => { ids.push(...Object.values(bundle).flatMap((out) => out.moduleIds ?? [])) } }
await build({ root: ROOT, logLevel: 'error', build: { write: false }, plugins: [collect] })
const bundled = entries([...new Set(ids.map(packageDir).filter(Boolean))].map(manifest))

const found = JSON.parse(execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], { cwd: ROOT, encoding: 'utf8' }))
const installed = entries(Object.values(found).flat().map((p) => ({ name: p.name, license: p.license, dir: p.paths[0] })))

const problems = [...new Set([...bundled.problems, ...installed.problems])]
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
const text = bundled.text
  ? `Croft contains code of the packages below.\n${bundled.text}`
  : 'The built library of Croft, in dist/, contains no code of other packages.\nThe packages that it uses are installed next to it, each with its own licence.\n'
if (process.argv.includes('--write')) writeFileSync(FILE, text)
else if (readFileSync(FILE, 'utf8') !== text) { console.error(`${FILE} is out of date: run pnpm notices`); process.exit(1) }
console.log('licences: all allowed')
