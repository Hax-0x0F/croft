// Runs /a11y.html without a person: starts the dev server on a free port and opens the test in a headless browser.
//   node scripts/check-a11y.mjs [chromium|firefox|webkit ...] [--parts=N]
// With no browser named it runs Chromium. Exits with 1 on a finding and on a test that stops. A browser that is not
// installed exits with 1 in CI, and elsewhere with 77, which check.sh shows as a skipped step.
import { availableParallelism } from 'node:os'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import * as playwright from 'playwright'
import { createServer } from 'vite'
import { requireBrowsers } from './browsers.mjs'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { parts: { type: 'string' } } })
const names = positionals.length ? positionals : ['chromium']
// One browser for each part, so that the focus and the load of one part never reach another.
const parts = Number(values.parts) || Math.min(8, availableParallelism())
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

async function runPart(browser, part) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light' })
  const errors = [], addresses = []
  let ended = '', last = 'none'
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('crash', () => { ended = 'crashed' })
  page.on('close', () => { ended ||= 'closed' })
  // Every address of the top page: a second one says that it was loaded again or went away.
  page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) addresses.push(frame.url()) })
  try {
    await page.goto(`${origin}/a11y.html?part=${part}/${parts}`)
    let since = Date.now(), heard = since
    for (;;) {
      const { result, sum } = await within(SILENT, page.evaluate(() => ({ result: window.a11y, sum: document.getElementById('sum')?.textContent })))
      if (result) return result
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
      `part ${part}/${parts} stopped: ${e.message}`,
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
    // A part that stops says so at once and takes nothing from the others: their findings are still printed.
    const results = await Promise.all(Array.from({ length: parts }, async (_, i) => {
      let browser
      try {
        browser = await playwright[name].launch()
        return await runPart(browser, i + 1)
      } catch (e) {
        console.log(`${name}: ${e.message}`)
        return undefined
      } finally {
        await browser?.close()
      }
    }))
    const done = results.filter(Boolean), stopped = parts - done.length
    const found = done.flatMap((r) => r.found)
    const layouts = done.reduce((n, r) => n + r.screens, 0)
    const seconds = Math.round((Date.now() - started) / 1000)
    for (const v of found) console.log(`${name}: ${v.rule}: ${v.help} (${v.count}), ${v.where}. ${v.nodes.join(' | ')}`)
    console.log(`${name}: ${found.length} problems, ${layouts} layouts, ${parts} parts${stopped ? `, ${stopped} stopped` : ''}, ${seconds} s`)
    if (found.length || stopped || !layouts) failed = true
  }
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
