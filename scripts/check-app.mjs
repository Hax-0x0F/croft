#!/usr/bin/env node
// Finds places where an app steps outside the library. Usage: croft-check DIR...
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const RULES = [
  [/\bclassName\s*=/, 'className: use a library component'],
  [/\bstyle\s*=\s*\{/, 'inline style: use a library component'],
  [/<(button|input|select|textarea|table|h1|h2|h3|dialog)[\s>]/, 'raw HTML control: use a library component'],
  [/#[0-9a-f]{6}\b/i, 'raw colour: only allowed inside defineBrand', /defineBrand|accent(Dark)?:/],
]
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
for (const file of files) {
  if (/\.(css|scss|less)$/.test(file)) { found++; console.error(`${file}: own stylesheet: extend the library instead`); continue }
  if (!/\.[jt]sx$/.test(file)) continue
  checked++
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (line.includes('croft-check-ignore')) return
    for (const [re, message, allowed] of RULES) if (re.test(line) && !allowed?.test(line)) { found++; console.error(`${file}:${i + 1}: ${message}`) }
  })
}
if (!checked) { console.error('croft-check: no .tsx or .jsx files found'); process.exit(2) }
if (found) { console.error(`${found} problem(s)`); process.exit(1) }
console.log(`croft-check: ${checked} file(s) pass`)
