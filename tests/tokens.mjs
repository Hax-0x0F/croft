// tokens.css holds the dark values twice: for data-theme="dark", which React sets, and for the page of a dark system
// before React runs. check-contrast.mjs reads the first, so the second must say the same.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const css = readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8')
const block = (selector) => {
  const at = css.indexOf(`${selector} {`)
  assert.notEqual(at, -1, `tokens.css has no rule for ${selector}`)
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).split(';').map((line) => line.trim()).filter(Boolean)
}

test('a dark system gets the dark theme before React runs', () => {
  assert.match(css, /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme\]\) \{/)
  assert.deepEqual(block(':root:not([data-theme])'), block(':root[data-theme="dark"]'))
})
