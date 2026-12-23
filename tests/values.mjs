// How fields read what a person types, and what the clocks do on the two nights when they change in Warsaw.
// Loaded by check-app.mjs, so that `pnpm check` runs it.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Sends, useChecked } from '../src/checked.ts'
import { readNumber } from '../src/digits.ts'
import { fitsRow } from '../src/fits.ts'
import { moments, readTime, sameClock, wallOf } from '../src/time.ts'

const WARSAW = 'Europe/Warsaw'
const wall = (year, month, day, hour, minute = 0) => ({ year, month: month - 1, day, hour, minute })
const utc = (list) => list.map((d) => d.toISOString())

test('reads an hour as a person types it', () => {
  for (const [text, time] of [['9', '09:00'], ['930', '09:30'], ['0930', '09:30'], ['9:30', '09:30'], ['9.30', '09:30'], ['21', '21:00'], ['2105', '21:05'], [' 0:00 ', '00:00']]) assert.equal(readTime(text), time, text)
  for (const text of ['', '24', '24:00', '9:3', '9:60', '12345', 'dziewiąta', '-9']) assert.equal(readTime(text), undefined, text)
})

test('a field that appears after "Save" says nothing until the next one', () => {
  const Field = () => useChecked('', 'wrong').shown ?? null
  const appearing = (sends) => renderToStaticMarkup(createElement(Sends.Provider, { value: sends }, createElement(Field)))
  for (const sends of [0, 1, 2]) assert.equal(appearing(sends), '', `${sends}`)
  // Without a "Save" around it, the error of the app shows as given.
  assert.equal(appearing(undefined), 'wrong')
})

test('reads a number with a decimal comma or point', () => {
  for (const [text, n] of [['12', 12], ['12,5', 12.5], ['12.5', 12.5], [' 12 000 ', 12000], ['12\u00a0000,5', 12000.5], ['-3', -3], ['\u22123', -3], [',5', 0.5], ['12,', 12]]) assert.equal(readNumber(text), n, text)
  for (const text of ['', '12a', '1.000,5', '1,000.5', '--1', ',', '5 GB']) assert.equal(readNumber(text), undefined, text)
})

test('in English a comma that looks like one between thousands is not read', () => {
  for (const text of ['1,000', '12,500', '-1,000', '12 000,500']) assert.equal(readNumber(text, 'en'), undefined, text)
  for (const [text, n] of [['0,125', 0.125], ['-0,125', -0.125], ['1,5', 1.5], ['1,00', 1], ['1,0000', 1], ['1.000', 1], [',500', 0.5], ['1000', 1000]]) assert.equal(readNumber(text, 'en'), n, text)
  // In Polish the comma marks the decimals, also before three digits.
  assert.equal(readNumber('1,000', 'pl'), 1)
  assert.equal(readNumber('12,500'), 12.5)
})

test('an ordinary hour comes once', () => {
  assert.deepEqual(utc(moments(wall(2026, 12, 22, 14, 5), WARSAW)), ['2026-12-22T13:05:00.000Z'])
})

test('on the night to 28 March 2027 the hour from 2 to 3 does not exist', () => {
  assert.deepEqual(utc(moments(wall(2027, 3, 28, 1, 59), WARSAW)), ['2027-03-28T00:59:00.000Z'])
  assert.deepEqual(moments(wall(2027, 3, 28, 2), WARSAW), [])
  assert.deepEqual(moments(wall(2027, 3, 28, 2, 30), WARSAW), [])
  assert.deepEqual(utc(moments(wall(2027, 3, 28, 3), WARSAW)), ['2027-03-28T01:00:00.000Z'])
})

test('on the night to 31 October 2027 the hour from 2 to 3 comes twice', () => {
  assert.deepEqual(utc(moments(wall(2027, 10, 31, 1, 59), WARSAW)), ['2027-10-30T23:59:00.000Z'])
  assert.deepEqual(utc(moments(wall(2027, 10, 31, 2), WARSAW)), ['2027-10-31T00:00:00.000Z', '2027-10-31T01:00:00.000Z'])
  assert.deepEqual(utc(moments(wall(2027, 10, 31, 2, 30), WARSAW)), ['2027-10-31T00:30:00.000Z', '2027-10-31T01:30:00.000Z'])
  assert.deepEqual(utc(moments(wall(2027, 10, 31, 3), WARSAW)), ['2027-10-31T02:00:00.000Z'])
  // Both moments read back as the same hour on the wall.
  for (const at of moments(wall(2027, 10, 31, 2, 30), WARSAW)) assert.deepEqual(wallOf(at, WARSAW), wall(2027, 10, 31, 2, 30))
})

test('a zone is named only when its clock differs', () => {
  assert.ok(sameClock(WARSAW, 'Europe/Berlin', 2026))
  assert.ok(!sameClock(WARSAW, 'Europe/London', 2026))
  assert.ok(!sameClock('UTC', 'Europe/London', 2026))
})

test('names of a choice stand in one row only while a phone has room for them', () => {
  // 39 is the most: each name and 3 more for it.
  assert.ok(fitsRow(['Odkurzanie', 'Oba', 'Mop']))
  assert.ok(fitsRow(['Zostaw oba', 'Zostaw obecny', 'Zastąp']))
  assert.ok(fitsRow(['a'.repeat(17), 'b'.repeat(16)]))
  assert.ok(!fitsRow(['a'.repeat(17), 'b'.repeat(17)]))
  assert.ok(!fitsRow(['Zostaw oba', 'Zostaw obecny', 'Zastąp nowym']))
  assert.ok(!fitsRow(['A', 'B', 'C', 'D', 'E']))
  // A letter with a mark of its own counts once.
  assert.ok(fitsRow(['ą'.repeat(17), 'ż'.repeat(16)]))
})
