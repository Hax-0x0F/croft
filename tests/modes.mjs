// What /a11y.html cannot check, because only the driver of a browser can switch it on: forced colours, a dark system
// before React runs, and the real values of env(safe-area-inset-*) on a phone held on its side (Chromium only).
//   node tests/modes.mjs [chromium|firefox ...]
// Starts the dev server on a free port and opens the demos. With no browser named it runs Chromium. Exits with 1 on a
// finding. scripts/check.sh does not run it.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import * as playwright from 'playwright'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium']
const server = await createServer({ root, logLevel: 'error', cacheDir: 'node_modules/.vite-modes', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`

const found = []
let checked = 0
function expect(ok, what) {
  checked++
  if (!ok) found.push(what)
}

/** A new page for each screen: after a change of the route alone Chromium stops forcing the colours. */
async function open(browser, url, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, ...options })
  await page.goto(origin + url)
  await page.locator('h1').first().waitFor()
  // Without the motion the styles are final at once.
  await page.addStyleTag({ content: '@layer croft { *, *::before, *::after { transition: none !important; animation: none !important } }' })
  return page
}
const style = (locator, ...properties) => locator.evaluate((el, properties) => {
  const own = getComputedStyle(el)
  return properties.map((p) => own.getPropertyValue(p)).join(' ')
}, properties)
/** What a system colour is here. "A little off the page" is not enough: the browser also gives buttons a fill of its
 *  own, which nobody can tell from white. */
const systemColour = (page, name) => page.evaluate((name) => {
  const probe = document.body.appendChild(document.createElement('i'))
  probe.style.cssText = `forced-color-adjust: none; background: ${name}`
  const colour = getComputedStyle(probe).backgroundColor
  probe.remove()
  return colour
}, name)
/** Whether a line is drawn around it. */
const edged = async (locator, kind = 'border-top') => /^(?!0px)\S+ (?!none)\S+/.test(await style(locator, `${kind}-width`, `${kind}-style`))

async function forcedColours(browser, name) {
  for (const colorScheme of ['light', 'dark']) {
    const at = (what) => `${name}, forced colours, ${colorScheme}: ${what}`
    const go = (url, options) => open(browser, url, { forcedColors: 'active', colorScheme, ...options })
    const catalog = await go('/index.html#/catalog')
    const canvas = await style(catalog.locator('body'), 'background-color')
    // What the eye gets: what is not painted shows the page.
    const paint = async (locator) => (await style(locator, 'background-color')).replace('rgba(0, 0, 0, 0)', canvas)
    const filled = async (locator) => (await paint(locator)) !== canvas
    const highlight = await systemColour(catalog, 'Highlight')

    const [on, off] = [catalog.getByRole('switch', { name: 'Przełącznik', exact: true }), catalog.getByRole('switch', { name: 'Przełącznik bez uprawnień' })]
    for (const [what, control] of [['on', on], ['off', off]]) {
      expect(await paint(control.locator('.croft-thumb')) !== await paint(control), at(`the thumb of a switch that is ${what} is as its track`))
    }
    expect(await paint(on) === highlight && await paint(off) !== highlight, at('a switch that is on looks as one that is off'))

    const segments = catalog.locator('.croft-segments').first().locator('.croft-segment')
    expect(await paint(segments.nth(0)) === highlight && await paint(segments.nth(1)) !== highlight, at('the chosen segment looks as the other'))

    for (const [i, tone] of ['ok', 'warn', 'bad'].entries()) {
      const meter = catalog.locator('.croft-meter-fill').nth(i)
      expect(await filled(meter), at(`the fill of a meter of the tone ${tone} is not drawn`))
      expect(await edged(meter.locator('..')), at(`the track of a meter of the tone ${tone} has no edge`))
    }
    for (const [what, bar] of [['in time', '.croft-plot i'], ['of a comparison', '.croft-lying i']]) {
      expect(await filled(catalog.locator(bar).first()), at(`the bars of a chart ${what} are not drawn`))
    }
    expect(await edged(catalog.locator('.croft-nav-mark')), at('the current place of the menu has no mark'))
    for (const label of ['Uwaga', 'Błąd', 'Wyłączone', 'Trwa']) {
      expect(await edged(catalog.locator('.croft-status', { hasText: label }).first()), at(`the label "${label}" has no edge`))
    }
    const button = (label) => catalog.getByRole('button', { name: label, exact: true })
    expect(await style(button('Zmień').first(), 'color') !== await style(button('Niedostępny'), 'color'), at('a button that is off looks as one that is on'))

    const cells = catalog.locator('.croft-table[aria-label="Kopie z linkami"] tbody tr').first().locator('td')
    expect(await edged(cells.nth(0), 'border-right'), at('a DataTable has no line between columns'))
    expect(!(await edged(cells.last(), 'border-right')), at('a DataTable has a line after its last column'))

    await catalog.getByRole('button', { name: 'Więcej', exact: true }).click()
    await catalog.keyboard.press('ArrowDown')
    const items = catalog.locator('.croft-popup .croft-item')
    await catalog.locator('.croft-item[data-highlighted]').waitFor()
    expect(await edged(catalog.locator('.croft-item[data-highlighted]'), 'outline'), at('the highlighted item of a menu has no mark'))
    expect(!(await edged(items.last(), 'outline')), at('every item of a menu looks highlighted'))
    await catalog.close()

    const asked = await go('/index.html#/catalog')
    await asked.getByRole('button', { name: 'Usuń', exact: true }).first().click()
    await asked.locator('.croft-dialog').waitFor()
    expect(await edged(asked.locator('.croft-dialog')), at('a dialog has no edge'))
    await asked.close()

    const long = await go('/index.html#/catalog/long')
    await long.locator('.croft-row-link').first().evaluate((el) => el.focus({ focusVisible: true }))
    await long.locator('.croft-whole').waitFor()
    expect(await edged(long.locator('.croft-whole')), at('the tip of a cut text has no edge'))
    await long.close()

    const list = await go('/index.html#/copies')
    await list.locator('.croft-grid [data-key]').nth(1).click()
    await list.locator('.croft-grid tr[data-selected]').waitFor()
    expect(await edged(list.locator('.croft-grid tr[data-selected]'), 'outline'), at('the open row of a list has no mark'))
    await list.close()

    const day = await go('/index.html#/catalog')
    await day.getByRole('button', { name: /^Wyjazd/ }).first().click()
    const chosen = day.locator('.croft-calendar td button[data-end]').first()
    const others = day.locator('.croft-calendar td button:not([data-end])').first()
    const system = await systemColour(day, 'Highlight')
    expect(await style(chosen, 'background-color') === system && await style(others, 'background-color') !== system, at('the chosen day looks as the others'))
    await day.close()
  }
}

/** The CSS of the library alone, with no script: what a page shows before React runs. */
async function beforeReact(browser, name) {
  const css = ['tokens.css', 'croft.css'].map((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')).join('\n').replace('@import "./tokens.css";', '')
  const look = async (colorScheme, theme) => {
    const page = await browser.newPage({ colorScheme })
    await page.setContent(`<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><style>${css}</style><body><div id="root"></div>`)
    const seen = await page.evaluate(() => `${getComputedStyle(document.body).backgroundColor} ${getComputedStyle(document.documentElement).colorScheme}`)
    await page.close()
    return seen
  }
  const [light, dark] = [await look('light', 'light'), await look('light', 'dark')]
  expect(await look('dark') === dark, `${name}: a dark system gets a light page before React runs`)
  expect(await look('light') === light, `${name}: a light system does not get a light page before React runs`)
  expect(await look('dark', 'light') === light, `${name}: data-theme="light" on the page does not hold in a dark system`)
}

/** /a11y.html sets --safe-left and --safe-right itself. This says that they come from env(). */
async function sensorHousing(browser) {
  for (const url of ['/index.html#/settings', '/index.html#/copies', '/vacuum.html#/']) {
    const at = (what) => `chromium, a phone on its side, ${url}: ${what}`
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } })
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } })
    await page.goto(origin + url)
    await page.locator('h1').first().waitFor()
    for (const [what, control] of [['the menu', page.locator('.croft-nav a').first()], ['the account', page.locator('.croft-account')]]) {
      expect((await control.boundingBox()).x >= 59, at(`${what} lies under the housing on the left`))
    }
    const bell = await page.locator('.croft-corner button').last().boundingBox()
    expect(bell.x + bell.width <= 844 - 59, at('the corner lies under the housing on the right'))
    await page.close()
  }
}

try {
  for (const name of names) {
    const browser = await playwright[name].launch()
    try {
      const probe = await browser.newPage({ forcedColors: 'active' })
      await probe.setContent('<p style="color: rgb(10, 91, 168)">a</p>')
      // WebKit matches the media query or not, and forces no colour: there is nothing to look at.
      const forces = await probe.locator('p').evaluate((el) => getComputedStyle(el).color !== 'rgb(10, 91, 168)')
      await probe.close()
      if (forces) await forcedColours(browser, name)
      else console.log(`${name}: forced colours NOT CHECKED, this engine does not force them`)
      await beforeReact(browser, name)
      if (name === 'chromium') await sensorHousing(browser)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
for (const what of found) console.log(what)
console.log(`modes: ${found.length} problems, ${checked} looks`)
process.exit(found.length || !checked ? 1 : 0)
