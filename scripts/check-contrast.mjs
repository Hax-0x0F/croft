// WCAG 1.4.3 and 1.4.11: text pairs need 4.5:1, control edges and glyphs 3:1, in both themes.
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8')
const read = (re) => Object.fromEntries([...css.match(re)[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]))
const light = read(/:root \{([^}]*)\}/)
const themes = { light, dark: { ...light, ...read(/:root\[data-theme="dark"\] \{([^}]*)\}/) } }
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const pairs = [
  ...['ground', 'sheet', 'sunken'].flatMap((bg) => [['ink', bg, 4.5], ['ink-2', bg, 4.5], ['edge', bg, 3], ['accent', bg, 4.5]]),
  ['ok', 'sheet', 4.5], ['on-tone', 'ok', 3], ['side-icon', 'side', 3], ['bad', 'sunken', 4.5],
  ...['accent', 'warn', 'bad'].flatMap((c) => [[c, 'sheet', 4.5], [c, `${c}-soft`, 4.5], ['ink', `${c}-soft`, 4.5], ['on-tone', c, 3]]),
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => [['ink', `room-${n}`, 4.5], ['accent', `room-${n}`, 3], ['ink-2', `room-${n}`, 3]]),
  ...['press', 'press-hover'].flatMap((bg) => [['ink', bg, 4.5], ['bad', bg, 4.5]]),
  ...['filter', 'filter-hover', 'filter-on', 'filter-on-hover'].map((bg) => ['ink', bg, 4.5]),
  ['accent-ink', 'accent', 4.5], ['on-tone', 'bad', 4.5], ['side-ink', 'side', 4.5], ['side-ink-2', 'side', 4.5], ['side-icon-ink', 'side-icon', 4.5],
]
let failed = 0
for (const [name, t] of Object.entries(themes)) for (const [fg, bg, min] of pairs) {
  const r = ratio(t[fg], t[bg])
  if (r < min) { failed++; console.error(`${name}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`) }
}
// theme.tsx repeats four neutrals, to compute the brand's colours.
const theme = readFileSync(new URL('../src/theme.tsx', import.meta.url), 'utf8')
for (const [name, t] of Object.entries(themes)) for (const [key, token] of [['sheet', 'sheet'], ['ground', 'ground'], ['ink', 'ink'], ['ink2', 'ink-2']]) {
  const own = theme.match(new RegExp(`${name}: \\{[^}]*\\b${key}: '(#[0-9a-f]{6})'`))?.[1]
  if (own !== t[token]) { failed++; console.error(`theme.tsx: ${name} ${key} is ${own}, tokens.css has ${t[token]}`) }
}
if (failed) process.exit(1)
console.log(`contrast: ${pairs.length * 2} pairs pass`)
