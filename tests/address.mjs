// The way back after signing in: an address of this origin passes, and nothing else does.
// Loaded by check-app.mjs, so that `pnpm check` runs it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { returnAddress } from '../src/provider.ts'

test('only an address of this origin is followed after signing in', () => {
  globalThis.location = new URL('https://panel.example/app/index.html#/sign-in')
  try {
    for (const [from, to] of [
      ['/app/devices/7?tab=copies#new', '/app/devices/7?tab=copies#new'], ['https://panel.example/settings', '/settings'],
      ['#/devices/laptop', '/app/index.html#/devices/laptop'], ['devices', '/app/devices'],
    ]) assert.equal(returnAddress(from), to, from)
    for (const from of [
      'https://elsewhere.example/', '//elsewhere.example/x', '/\\elsewhere.example', 'https://panel.example//elsewhere.example',
      '/%2e%2e//elsewhere.example', 'http://panel.example/', 'https://panel.example:8443/', 'https://panel.example.elsewhere.example/',
      'https://panel.example@elsewhere.example/', 'javascript:alert(1)', ' \tjavascript:alert(1)', 'data:text/html,x', 'blob:https://panel.example/9f0', 'https://[', '',
      null, undefined,
    ]) {
      const to = returnAddress(from, '/start')
      // What is left may be a strange path, but it is a path of this origin.
      assert.equal(new URL(to, location.href).origin, location.origin, String(from))
      assert.ok(to.startsWith('/') && !to.startsWith('//'), `${from} gives ${to}`)
    }
  } finally { delete globalThis.location }
})
