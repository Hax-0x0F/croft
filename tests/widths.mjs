// The widths of the columns of a list: their sum, their least ones, and a browser that refuses to keep them.
// Loaded by check-app.mjs, so that `pnpm check` runs it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layout, readWidths, resize, restOf, writeWidths } from '../src/widths.ts'

const sum = (all) => all.reduce((n, w) => n + w, 0)
// A name that takes what is left, a text, a state and a time, which are never cut.
const LEAST = [150, 84, 136, 126]
const fits = (wide, room, what) => {
  assert.equal(sum(wide), room, `${what}: the sum`)
  wide.forEach((w, i) => { assert.ok(w >= LEAST[i], `${what}: column ${i} is ${w}`); assert.equal(w, Math.round(w), `${what}: whole pixels`) })
}

test('the column without a width takes what is left', () => {
  assert.deepEqual(layout([0, 200, 140, 130], LEAST, 1000, 0), [530, 200, 140, 130])
  assert.equal(restOf([{}, { fill: true }, {}]), 1)
  assert.equal(restOf([{ width: 100 }, {}, {}]), 1)
  assert.equal(restOf([{ width: 100 }, { width: 100 }]), 0)
})
test('in a narrow list every column gives a share, and none goes under its least width', () => {
  for (let room = sum(LEAST); room <= 900; room++) fits(layout([0, 300, 200, 150], LEAST, room, 0), room, `room ${room}`)
})
test('in a list too narrow for the least widths, only what may be cut gets narrower, down to its floor', () => {
  const floor = [64, 64, 136, 126]
  for (let room = sum(floor); room < sum(LEAST); room++) {
    const wide = layout([0, 300, 200, 150], LEAST, room, 0, floor)
    assert.equal(sum(wide), room, `room ${room}`)
    wide.forEach((w, i) => assert.ok(w >= floor[i] && w <= LEAST[i] + 1, `room ${room}: column ${i} is ${w}`))
  }
  assert.deepEqual(layout([0, 300, 200, 150], LEAST, 100, 0, floor), floor)
  assert.deepEqual(layout([0, 300, 200, 150], LEAST, 300, 0), LEAST)
})
test('a wider column takes from those after it and then from those before, and the list still fits', () => {
  const from = layout([0, 200, 140, 130], LEAST, 1000, 0)
  for (let i = 0; i < 3; i++) for (const to of [0, 100, from[i] + 24, from[i] + 100, 5000]) fits(layout(resize(from, LEAST, i, to), LEAST, 1000, 0), 1000, `column ${i} to ${to}`)
  assert.deepEqual(resize(from, LEAST, 1, 204), [530, 204, 138, 128])
  // Past what those after it can spare, the ones before give.
  assert.deepEqual(resize(from, LEAST, 1, 308), [430, 308, 136, 126])
  assert.equal(resize(from, LEAST, 1, 5000)[1], 1000 - 150 - 136 - 126)
  assert.equal(resize(from, LEAST, 1, 0)[1], 84)
  assert.equal(resize(from, LEAST, 1, 0)[0], 530)
  assert.equal(sum(resize(from, LEAST, 3, 126)), 1000)
})

const store = (held) => {
  const all = new Map(held)
  return () => ({ getItem: (k) => all.get(k) ?? null, setItem: (k, v) => all.set(k, v), removeItem: (k) => all.delete(k) })
}
test('keeps the widths of a list, and forgets them', () => {
  const kept = store()
  writeWidths('a', new Map([['Osoba', 120], ['Termin', 130]]), kept)
  assert.deepEqual([...readWidths('a', kept)], [['Osoba', 120], ['Termin', 130]])
  assert.equal(readWidths('b', kept).size, 0)
  writeWidths('a', new Map(), kept)
  assert.equal(kept().getItem('a'), null)
})
test('never throws: storage refused, full or with something else in it', () => {
  const refused = () => { throw new Error('SecurityError') }
  assert.equal(readWidths('a', refused).size, 0)
  writeWidths('a', new Map([['Osoba', 120]]), refused)
  writeWidths('a', new Map([['Osoba', 120]]), () => ({ setItem: refused, getItem: refused, removeItem: refused }))
  for (const text of ['{', 'null', '7', '"x"']) assert.equal(readWidths('a', store([['a', text]])).size, 0, text)
  assert.deepEqual([...readWidths('a', store([['a', '{"A":"120","B":-1,"C":null,"D":90}']]))], [['D', 90]])
})
