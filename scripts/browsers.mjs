// Shared by the checks that open a browser.
import * as playwright from 'playwright'

/** Launches the browsers, which the caller closes. Ends the run when one of them is not installed: with 1 in CI, and
 *  elsewhere with 77, which check.sh shows as a skipped step. `what` names what stays unchecked. */
export async function requireBrowsers(names, what) {
  const launched = []
  const missing = []
  for (const name of names) {
    if (!['chromium', 'firefox', 'webkit'].includes(name)) throw new Error(`Unknown browser: ${name}`)
    // Only a launch tells which build is needed: headless Chromium is not the one `executablePath` names.
    try { launched.push(await playwright[name].launch()) } catch (e) {
      if (!e.message.includes("Executable doesn't exist")) throw e
      missing.push(name)
    }
  }
  if (missing.length) {
    console.log(`${what} NOT CHECKED: ${missing.join(', ')} of Playwright is not installed.`)
    console.log(`Install it with: pnpm exec playwright install ${missing.join(' ')}`)
    process.exit(process.env.CI ? 1 : 77)
  }
  return launched
}
