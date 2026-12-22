// The licences of the packages whose code ends up in dist/. `pnpm notices` writes the file, `pnpm check` compares it.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const FILE = 'THIRD-PARTY-LICENSES.txt'
const ALLOWED = ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'Apache-2.0']
// The app brings these, vite.config.ts leaves them out.
const OUTSIDE = ['react', 'react-dom', 'scheduler']

const found = JSON.parse(execFileSync('pnpm', ['licenses', 'list', '--prod', '--json'], { encoding: 'utf8' }))
const packages = Object.values(found).flat().filter((p) => !OUTSIDE.includes(p.name)).toSorted((a, b) => (a.name < b.name ? -1 : 1))
const problems = packages.filter((p) => !ALLOWED.includes(p.license)).map((p) => `${p.name}: licence ${p.license} is not on the list in scripts/third-party.mjs`)
const text = `Croft contains code of the packages below.\n${packages.map((p) => {
  const file = readdirSync(p.paths[0]).find((name) => /^licen[cs]e(\.|$)/i.test(name))
  if (!file) problems.push(`${p.name}: no licence file in the package`)
  return `\n${'-'.repeat(80)}\n${p.name} (${p.license})\n\n${file ? readFileSync(join(p.paths[0], file), 'utf8').trim() : ''}\n`
}).join('')}`
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
if (process.argv.includes('--write')) writeFileSync(FILE, text)
else if (readFileSync(FILE, 'utf8') !== text) { console.error(`${FILE} is out of date: run pnpm notices`); process.exit(1) }
console.log(`licences: ${packages.length} packages, all allowed`)
