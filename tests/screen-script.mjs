// The script of a11y.html runs only in a browser. A syntax error in it, such as a name declared twice, stops the screen
// test without a word, and the test waits. Node reads the script here and says the line.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

test('the script of a11y.html has no syntax error', () => {
  const page = readFileSync(new URL('../a11y.html', import.meta.url), 'utf8')
  const [, before, script] = page.match(/^([\s\S]*?<script type="module">)([\s\S]*?)<\/script>/) ?? []
  assert.ok(script, 'a11y.html has no module script')
  // The empty lines keep the line numbers of the page.
  const input = '\n'.repeat(before.split('\n').length - 1) + script
  const { status, stderr } = spawnSync(process.execPath, ['--input-type=module', '--check'], { input, encoding: 'utf8' })
  assert.equal(status, 0, stderr.replace('[stdin]', 'a11y.html'))
})
