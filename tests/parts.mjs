// A list that the server gives in parts: the order of its answers and its total.
// Loaded by check-app.mjs, so that `pnpm check` runs it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { another, answered, ask, changed, refused, reload, retry, start, totalOf } from '../src/parts.ts'

const first = (part) => answered(start('a'), 0, part)

test('parts are appended in order and the last one says the number', () => {
  const one = first({ rows: [1, 2], next: '2' })
  assert.equal(totalOf(one), undefined)
  const two = answered(ask(one), 0, { rows: [3] })
  assert.deepEqual(two.rows, [1, 2, 3])
  assert.equal(two.step, 'idle')
  assert.equal(totalOf(two), 3)
  assert.equal(ask(two), two, 'there is no next part')
})

test('a late answer or refusal for an old view changes nothing', () => {
  const old = ask(first({ rows: [1], next: '1' }))
  const now = another(old, 'b')
  assert.equal(now.rows, undefined)
  assert.equal(answered(now, old.turn, { rows: [2], next: '2', total: 9 }), now)
  assert.equal(refused(now, old.turn), now)
  const came = answered(now, now.turn, { rows: [7] })
  assert.equal(answered(came, old.turn, { rows: [2] }), came)
  assert.deepEqual(came.rows, [7])
  // Back to the first view: still a new turn, so its first request is old too.
  const back = another(came, 'a')
  assert.equal(answered(back, 0, { rows: [1] }), back)
})

test('a reload starts the view again', () => {
  const one = first({ rows: [1], next: '1' })
  assert.equal(another(one, 'a'), one)
  assert.equal(reload(one).rows, undefined)
  assert.equal(answered(reload(one), 0, { rows: [2] }).rows, undefined)
})

test('a failed part keeps the rows and is asked again', () => {
  const failed = refused(ask(first({ rows: [1], next: '1' })), 0)
  assert.equal(failed.step, 'failed')
  assert.deepEqual(failed.rows, [1])
  assert.equal(ask(failed), failed, 'only "Try again" asks after a refusal')
  const again = retry(failed)
  assert.equal(again.step, 'again')
  assert.deepEqual(answered(again, 0, { rows: [2] }).rows, [1, 2])
})

test('a cut list has no next part and no number unless the server gives one', () => {
  const cut = first({ rows: [1, 2], next: '2', cut: true })
  assert.equal(cut.next, undefined)
  assert.equal(totalOf(cut), undefined)
  assert.equal(totalOf(first({ rows: [1], cut: true, total: 900 })), 900)
})

test('the total of the server follows the rows that the app takes away', () => {
  const one = first({ rows: [1, 2, 3], next: '3', total: 40 })
  assert.equal(totalOf(changed(one, (rows) => rows.slice(1))), 39)
  assert.equal(totalOf(changed(one, (rows) => rows)), 40)
})
