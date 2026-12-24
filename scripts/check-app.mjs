#!/usr/bin/env node
// Finds places where an app steps outside the library. Usage: croft-check DIR...
// One line may be excused with a comment that says why: croft-check-ignore: REASON
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

// Known component and styling libraries. The list is not complete; the stylesheet rule catches many others.
const OTHER_UI = [
  '@adobe/react-spectrum', '@ant-design/', '@ariakit/', '@base-ui-components/', '@base-ui/', '@blueprintjs/', '@carbon/', '@chakra-ui/',
  '@emotion/', '@fluentui/', '@headlessui/', '@heroui/', '@mantine/', '@material-ui/', '@mui/', '@nextui-org/', '@radix-ui/', '@stitches/',
  '@tremor/', '@vanilla-extract/', 'antd', 'bootstrap', 'evergreen-ui', 'flowbite-react', 'grommet', 'primereact', 'radix-ui',
  'react-aria-components', 'react-bootstrap', 'reactstrap', 'rsuite', 'semantic-ui-react', 'styled-components', 'styled-jsx',
]
const otherUi = OTHER_UI.map((name) => (name.endsWith('/') ? `${name}[^'"]+` : `${name}(?:/[^'"]*)?`)).join('|')
const IMPORT = String.raw`(?:\bfrom|\bimport|\bimport\s*\(|\brequire\s*\()\s*`

const ANY = [
  [new RegExp(`${IMPORT}['"](?:${otherUi})['"]`), 'other UI library: use croft, and add what is missing there'],
  [new RegExp(`${IMPORT}['"](?!croft/croft\\.css['"])[^'"]+\\.(?:css|scss|less)['"]`), 'other stylesheet: only croft/croft.css is allowed'],
  [/#(?:[0-9a-f]{8}|[0-9a-f]{6})\b/i, 'raw colour: only allowed inside defineBrand', /defineBrand|accent(Dark)?:/],
  // Short forms count only as a whole string, because "#123" in a sentence is a number and href="#add" a link.
  [/(?<!href=\{?)(['"`])#[0-9a-f]{3,4}\1/i, 'raw colour: only allowed inside defineBrand'],
  [/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*(?:from\b|\$\{|[\d.-])|\bcolor-mix\(\s*in\b/i, 'raw colour: only allowed inside defineBrand'],
  // Not `toLocaleLowerCase` and `toLocaleUpperCase`, which change letters, not `Intl.Collator`, `ListFormat` and
  // `Segmenter`, which write no value, and not the zone or the language of the person, from `resolvedOptions`.
  [/\.toLocale(?:Date|Time)?String\s*\(|\bIntl\.(?:DateTimeFormat|NumberFormat|RelativeTimeFormat|DurationFormat|PluralRules)\b(?!\([^()]*\)\.resolvedOptions\b)/,
    'own format: croft writes times, numbers and counts (useFormat, formats, or a Moment as a value)'],
]
const JSX = [
  [/\bclassName\s*=/, 'className: use a library component'],
  [/\bstyle\s*=\s*\{/, 'inline style: use a library component'],
  // The name may end the line, with the attributes on the next ones.
  [/<(button|input|select|textarea|table|h1|h2|h3|dialog)(?=[\s/>]|$)/, 'raw HTML control: use a library component'],
]

/** Where the JSX tag that starts at `from` ends, and whether it has an own `action`. Skips strings and nested braces. */
function openingTag(text, from) {
  let depth = 0
  let quote = ''
  let action = false
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
    } else if (c === '"' || c === "'" || c === '`') quote = c
    else if (c === '{') depth++
    else if (c === '}') depth--
    else if (depth === 0 && c === '>') return { end: i + 1, closed: text[i - 1] === '/', action }
    else if (depth === 0 && /\s/.test(text[i - 1]) && /^action\s*=/.test(text.slice(i, i + 20))) action = true
  }
}
/** Offsets of each `<Page action>` with a `<Form>` in it: two primary buttons. A form in an own component is not seen. */
function* twoPrimaries(text) {
  for (const { index } of text.matchAll(/<Page(?=[\s>])/g)) {
    const tag = openingTag(text, index + 5)
    if (!tag?.action || tag.closed) continue
    const close = text.indexOf('</Page>', tag.end)
    if (/<Form[\s>]/.test(text.slice(tag.end, close < 0 ? undefined : close))) yield index
  }
}

const files = []
const walk = (path) => {
  if (statSync(path).isFile()) { files.push(path); return }
  for (const name of readdirSync(path)) if (name !== 'node_modules' && !name.startsWith('.') && !name.startsWith('dist')) walk(join(path, name))
}
const dirs = process.argv.slice(2)
if (!dirs.length) { console.error('usage: croft-check DIR...'); process.exit(2) }
dirs.forEach(walk)
let found = 0
let checked = 0
const excused = []
for (const file of files) {
  if (/\.(css|scss|less)$/.test(file)) { found++; console.error(`${file}: own stylesheet: extend the library instead`); continue }
  if (!/\.[cm]?[jt]sx?$/.test(file)) continue
  const jsx = file.endsWith('x')
  if (jsx) checked++
  const text = readFileSync(file, 'utf8')
  const primaries = new Set(jsx ? [...twoPrimaries(text)].map((at) => text.slice(0, at).split('\n').length) : [])
  text.split('\n').forEach((line, i) => {
    const where = `${file}:${i + 1}`
    const problems = [...ANY, ...(jsx ? JSX : [])].filter(([re, , allowed]) => re.test(line) && !allowed?.test(line)).map(([, message]) => message)
    if (primaries.has(i + 1)) problems.push('Page action next to a Form: the form already has the primary button')
    const ignore = line.match(/croft-check-ignore(.*)/)
    if (ignore) {
      const reason = ignore[1].match(/^:(.*?)(?:\*\/.*)?$/)?.[1].trim()
      if (reason) { excused.push(`${where}: ${reason}`); return }
      problems.push('croft-check-ignore without a reason: write "croft-check-ignore: why"')
    }
    for (const message of problems) { found++; console.error(`${where}: ${message}`) }
  })
}
if (!checked) { console.error('croft-check: no .tsx or .jsx files found'); process.exit(2) }
if (excused.length) console.log(`${excused.length} line(s) excused:\n${excused.map((e) => `  ${e}`).join('\n')}`)
if (found) { console.error(`${found} problem(s)`); process.exit(1) }
console.log(`croft-check: ${checked} file(s) pass`)
