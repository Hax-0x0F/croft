// Runs /a11y.html without a person: starts the dev server on a free port and opens the test in a headless browser.
//   node scripts/check-a11y.mjs [chromium|firefox|webkit ...] [--parts=N] [--layouts=N] [--only=text]
// --parts is how many browsers run at once, --layouts how many layouts one browser draws at most, and --only keeps
// the layouts whose address or state holds the text, as ?only= of the page does.
// With no browser named it runs Chromium. Exits with 1 on a finding and on a test that stops. A browser that is not
// installed exits with 1 in CI, and elsewhere with 77, which check.sh shows as a skipped step.
import { readdirSync, readFileSync } from 'node:fs'
import { availableParallelism, freemem, totalmem } from 'node:os'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import * as playwright from 'playwright'
import { createServer } from 'vite'
import { requireBrowsers } from './browsers.mjs'

const option = { type: 'string' }
const { values, positionals } = parseArgs({ allowPositionals: true, options: { parts: option, layouts: option, only: option } })
const names = positionals.length ? positionals : ['chromium']
const atOnce = Number(values.parts) || Math.min(8, availableParallelism())
// Each part has a browser of its own, so that the focus and the load of one part never reach another. A browser grows
// with every layout it draws (docs/findings/screen-test.md), so a part is small and there are more of them than run at once.
const most = Number(values.layouts) || 100
const only = values.only ? `&only=${encodeURIComponent(values.only)}` : ''
// How long one part may go without finishing a layout.
const STALL = 60_000
// How long one part may go without giving its progress at all: its page does not answer, or has no `#sum`.
const SILENT = 30_000

for (const browser of await requireBrowsers(names, 'SCREENS')) await browser.close()

const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  logLevel: 'error',
  cacheDir: 'node_modules/.vite-a11y',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`

// The page may be the thing that hangs, so every question to it has a limit of its own.
const within = (ms, answer) => {
  let timer
  const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`The page did not answer in ${ms / 1000} s`)), ms) })
  return Promise.race([answer, late]).finally(() => clearTimeout(timer))
}

const gigabytes = (bytes) => `${(bytes / 2 ** 30).toFixed(1)} GB`

// The resident memory of the processes of one browser, from /proc, so only on Linux. The browser is found by the mark
// in its environment, and its children by their parent: a child may not let its environment be read. Pages that the
// processes share are counted once for each.
function resident(mark) {
  const processes = new Map()
  try {
    for (const pid of readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
      try {
        const status = readFileSync(`/proc/${pid}/status`, 'utf8')
        const field = (name) => Number(status.match(new RegExp(`^${name}:\\s+(\\d+)`, 'm'))?.[1] ?? 0)
        let marked = false
        try { marked = readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').includes(mark) } catch { /* not ours to read */ }
        processes.set(Number(pid), { parent: field('PPid'), bytes: field('VmRSS') * 1024, marked })
      } catch { /* it ended meanwhile */ }
    }
  } catch { return undefined }
  const ours = (p) => Boolean(p) && (p.marked || ours(processes.get(p.parent)))
  const found = [...processes.values()].filter(ours)
  return found.length ? found.reduce((n, p) => n + p.bytes, 0) : undefined
}

// Runs one page of the test in a browser of its own. With `count` it stops at the first progress line that says how many
// layouts the page has, and gives that number.
async function runPart(name, part, parts, count = false) {
  const started = Date.now()
  const mark = `CROFT_PART=${process.pid}.${name}.${part}`
  const browser = await playwright[name].launch({ env: { ...process.env, CROFT_PART: mark.slice(mark.indexOf('=') + 1) } })
  const memory = () => {
    const own = resident(mark)
    return `${gigabytes(freemem())} of ${gigabytes(totalmem())} free${own ? `, browser ${gigabytes(own)} resident` : ''}`
  }
  try {
    const result = await watch(browser, `${part}/${parts}`, count)
    if (!count) console.log(`${name}: part ${part}/${parts} finished, ${result.screens} layouts, ${memory()}`)
    return result
  } catch (e) {
    const lived = Math.round((Date.now() - started) / 1000)
    throw new Error(`${e.message}\n  browser lived ${lived} s, ${memory()}`, { cause: e })
  } finally {
    await browser.close()
  }
}

async function watch(browser, part, count) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light' })
  const errors = [], addresses = []
  let ended = '', last = 'none'
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('crash', () => { ended = 'crashed' })
  page.on('close', () => { ended ||= 'closed' })
  // Every address of the top page: a second one says that it was loaded again or went away.
  page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) addresses.push(frame.url()) })
  try {
    await page.goto(`${origin}/a11y.html?part=${part}${only}`)
    let since = Date.now(), heard = since
    for (;;) {
      const { result, sum } = await within(SILENT, page.evaluate(() => ({ result: window.a11y, sum: document.getElementById('sum')?.textContent })))
      if (result) return count ? result.screens : result
      const total = count && sum?.match(/ z (\d+)\./)
      if (total) return Number(total[1])
      if (sum !== undefined) {
        heard = Date.now()
        if (sum !== last) { last = sum; since = heard }
      }
      if (Date.now() - heard > SILENT) throw new Error(`The page had no #sum for ${SILENT / 1000} s`)
      if (Date.now() - since > STALL) throw new Error(`No layout was finished in ${STALL / 1000} s`)
      await page.waitForTimeout(250)
    }
  } catch (e) {
    const state = ended || (browser.isConnected() ? 'open' : 'lost with its browser')
    throw new Error([
      `part ${part} stopped: ${e.message}`,
      `  last progress: ${last}`,
      `  page: ${state}, at ${page.url()}`,
      `  addresses of the page: ${addresses.join(' → ') || 'none'}`,
      `  page errors: ${errors.join(' | ') || 'none'}`,
    ].join('\n'), { cause: e })
  }
}

let failed = false
try {
  for (const name of names) {
    const started = Date.now()
    const report = (e) => { console.log(`${name}: ${e.message}`) }
    // The page alone knows how many layouts there are, and it says so before it has drawn the first.
    const total = await runPart(name, 1, 1, true).catch(report)
    if (total === undefined) {
      failed = true
      continue
    }
    const parts = Math.max(1, Math.ceil(total / most))
    console.log(`${name}: ${total} layouts in ${parts} parts, ${Math.min(atOnce, parts)} at once`)
    // A part that stops says so at once and takes nothing from the others: their findings are still printed.
    const results = []
    let next = 0
    await Promise.all(Array.from({ length: Math.min(atOnce, parts) }, async () => {
      while (next < parts) {
        const i = next++
        results[i] = await runPart(name, i + 1, parts).catch(report)
      }
    }))
    const done = results.filter(Boolean), stopped = parts - done.length
    const found = done.flatMap((r) => r.found)
    const layouts = done.reduce((n, r) => n + r.screens, 0)
    const seconds = Math.round((Date.now() - started) / 1000)
    for (const v of found) console.log(`${name}: ${v.rule}: ${v.help} (${v.count}), ${v.where}. ${v.nodes.join(' | ')}`)
    console.log(`${name}: ${found.length} problems, ${layouts} of ${total} layouts, ${parts} parts${stopped ? `, ${stopped} stopped` : ''}, ${seconds} s`)
    if (found.length || stopped || !layouts || layouts !== total) failed = true
  }
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
