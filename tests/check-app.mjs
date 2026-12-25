// What croft-check must report and what it must leave alone. Run by `pnpm check`.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
// The other tests of `pnpm check`: package.json names only this file.
import './parts.mjs'
import './tokens.mjs'
import './address.mjs'
import './values.mjs'
import './widths.mjs'

const CHECK = fileURLToPath(new URL('../scripts/check-app.mjs', import.meta.url))
function check(source, name = 'app.tsx') {
  const dir = mkdtempSync(join(tmpdir(), 'croft-check-'))
  try {
    writeFileSync(join(dir, 'main.tsx'), 'export {}\n')
    writeFileSync(join(dir, name), source)
    const run = spawnSync(process.execPath, [CHECK, dir], { encoding: 'utf8' })
    return { status: run.status, out: run.stdout + run.stderr }
  } finally { rmSync(dir, { recursive: true }) }
}

const BAD = {
  'className': ['<Page className="x" />', /className/],
  'raw control': ['<button>A</button>', /raw HTML control/],
  'raw control over several lines, at the line where it starts': ['<div>\n  <button\n    type="button"\n    onClick={go}\n  >\n    A\n  </button>\n</div>', /app\.tsx:2: raw HTML control/],
  'raw control over several lines, with Windows line ends': ['<input\r\n  type="file"\r\n/>', /app\.tsx:1: raw HTML control/],
  'raw control closed without a space': ['<input/>', /raw HTML control/],
  'other UI library': ["import Button from '@mui/material/Button'", /other UI library/],
  'other UI library, last line of a long import': ["import {\n  Button,\n} from 'antd'", /app\.tsx:3: other UI library/],
  'Base UI without croft': ["import { Menu } from '@base-ui/react/menu'", /other UI library/],
  'lazy import': ["const m = import('react-bootstrap')", /other UI library/],
  'stylesheet of a package': ["import 'some-lib/dist/style.css'", /other stylesheet/],
  'six digits': ["const c = '#ff0000'", /raw colour/],
  'short hex': ['<path fill="#fff" />', /raw colour/],
  'rgb': ["const c = 'rgb(255 0 0)'", /raw colour/],
  'rgba from values': ['const c = `rgba(${r}, 0, 0, 1)`', /raw colour/],
  'oklch': ["const c = 'oklch(0.7 0.1 200)'", /raw colour/],
  'ignore without a reason': ['<button>A</button> {/* croft-check-ignore */}', /without a reason/],
  'ignore with an empty reason': ['<button>A</button> {/* croft-check-ignore: */}', /without a reason/],
  'a date in the words of the browser': ["const t = d.toLocaleDateString('pl')", /own format/],
  'a number in the words of the browser': ['<p>{rows.length.toLocaleString()}</p>', /own format/],
  'a format of its own': ["const f = new Intl.NumberFormat('pl', { style: 'unit', unit: 'byte' })", /own format/],
  'plural forms of its own': ["const rules = new Intl.PluralRules('pl')", /own format/],
  'action next to a form': ["<Page\n  title=\"A\"\n  action={{ label: 'B', onPress: () => {} }}\n>\n  <Form submit=\"C\">D</Form>\n</Page>", /app\.tsx:1: Page action next to a Form/],
}
for (const [name, [source, message]] of Object.entries(BAD)) test(`reports: ${name}`, () => {
  const { status, out } = check(source)
  assert.equal(status, 1, out)
  assert.match(out, message)
})
test('reports: a colour in a file without JSX', () => {
  const { status, out } = check("export const RED = '#f00'", 'colours.ts')
  assert.equal(status, 1, out)
})

const GOOD = {
  'croft and its stylesheet': "import { Page } from 'croft'\nimport 'croft/croft.css'",
  'names that only start like a control': '<Page title="A"><buttonish\n/><table-of-x /></Page>',
  'brand colours': "const b = defineBrand({ accent: '#0e7c86', accentDark: '#2cc5d2' })",
  'letters of a language, order and the zone of the person': "const a = x.toLocaleLowerCase('pl')\nconst b = new Intl.Collator('pl')\nconst c = new Intl.ListFormat('pl')\nconst d = Intl.DateTimeFormat().resolvedOptions().timeZone",
  'the formats of croft': "import { useFormat } from 'croft'\nconst f = useFormat()\nconst t = f.when(at) + f.size(bytes)",
  'links and numbers that look like colours': '<a href="#add">Ticket #123</a>',
  'names that only start like a library': "import { x } from 'bootstrap-config'\nimport { y } from './antd'",
  'a form without an action': '<Page title="A"><Form submit="B">C</Form></Page>',
  'an action on another page': "<><Page title=\"A\" action={{ label: 'B', href: '#' }}>C</Page><Page title=\"D\"><Form submit=\"E\">F</Form></Page></>",
  'an action of something inside the page': "<Page title=\"A\"><Form submit=\"B\"><Toast action={{ label: 'C' }}>D</Toast></Form></Page>",
}
for (const [name, source] of Object.entries(GOOD)) test(`accepts: ${name}`, () => {
  const { status, out } = check(source)
  assert.equal(status, 0, out)
})
test('accepts an exception on the line where a tag of several lines starts', () => {
  const { status, out } = check('<input // croft-check-ignore: croft has no colour field yet\n  type="file"\n/>')
  assert.equal(status, 0, out)
})
test('accepts an exception with a reason, and prints it', () => {
  const { status, out } = check('<input type="file" /> {/* croft-check-ignore: croft has no colour field yet */}')
  assert.equal(status, 0, out)
  assert.match(out, /1 line\(s\) excused:\n.*croft has no colour field yet\n/)
})
