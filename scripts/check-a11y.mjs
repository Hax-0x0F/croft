// Runs /a11y.html without a person: starts the dev server on a free port and opens the test in a headless browser.
//   node scripts/check-a11y.mjs [chromium|firefox|webkit ...] [--parts=N]
// With no browser named it runs Chromium. Exits with 1 on a finding and on a test that stops. A browser that is not
// installed exits with 1 in CI, and elsewhere with 77, which check.sh shows as a skipped step.
import { availableParallelism } from 'node:os'
import { parseArgs } from 'node:util'
import { fileURLToPath } from 'node:url'
import * as playwright from 'playwright'
import { createServer } from 'vite'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { parts: { type: 'string' } } })
const names = positionals.length ? positionals : ['chromium']
// One browser for each part, so that the focus and the load of one part never reach another.
const parts = Number(values.parts) || Math.min(8, availableParallelism())
// How long one part may go without finishing a layout.
const STALL = 60_000

const missing = []
for (const name of names) {
  if (!['chromium', 'firefox', 'webkit'].includes(name)) throw new Error(`Unknown browser: ${name}`)
  // Only a launch tells which build is needed: headless Chromium is not the one `executablePath` names.
  try { await (await playwright[name].launch()).close() } catch (e) {
    if (!e.message.includes("Executable doesn't exist")) throw e
    missing.push(name)
  }
}
if (missing.length) {
  console.log(`SCREENS NOT CHECKED: ${missing.join(', ')} of Playwright is not installed.`)
  console.log(`Install it with: pnpm exec playwright install ${missing.join(' ')}`)
  process.exit(process.env.CI ? 1 : 77)
}

const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  logLevel: 'error',
  cacheDir: 'node_modules/.vite-a11y',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`

async function runPart(browser, part) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: 'light' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${origin}/a11y.html?part=${part}/${parts}`)
  let last = '', since = Date.now()
  for (;;) {
    const result = await page.evaluate(() => window.a11y)
    if (result) return result
    const now = await page.locator('#sum').textContent()
    if (now !== last) { last = now; since = Date.now() }
    if (Date.now() - since > STALL) throw new Error(`Part ${part}/${parts} stopped at "${now}". ${errors.join(' | ')}`)
    await page.waitForTimeout(250)
  }
}

let failed = false
try {
  for (const name of names) {
    const started = Date.now()
    const results = await Promise.all(Array.from({ length: parts }, async (_, i) => {
      const browser = await playwright[name].launch()
      try { return await runPart(browser, i + 1) } finally { await browser.close() }
    }))
    const found = results.flatMap((r) => r.found)
    const layouts = results.reduce((n, r) => n + r.screens, 0)
    const seconds = Math.round((Date.now() - started) / 1000)
    for (const v of found) console.log(`${name}: ${v.rule}: ${v.help} (${v.count}), ${v.where}. ${v.nodes.join(' | ')}`)
    console.log(`${name}: ${found.length} problems, ${layouts} layouts, ${parts} parts, ${seconds} s`)
    if (found.length || !layouts) failed = true
  }
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
