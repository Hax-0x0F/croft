// How fields read what a person types, how times are written, and what the clocks do on the two nights when they
// change in Warsaw.
// Loaded by check-app.mjs, so that `pnpm check` runs it.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Sends, useChecked } from '../src/checked.ts'
import { readNumber } from '../src/digits.ts'
import { fitsRow } from '../src/fits.ts'
import { moments, readTime, sameClock, wallOf } from '../src/time.ts'

// The library imports its own files without an ending, as the bundler reads them. Node needs the ending.
registerHooks({
  resolve(specifier, context, next) {
    const own = specifier.startsWith('.') && !/\.\w+$/.test(specifier) && context.parentURL?.includes('/src/')
    return next(own ? `${specifier}.ts` : specifier, context)
  },
})
const { countText, durationText, formats, fullText, isoText, moneyText, numberText, percentText, pluralWord, sinceText, sizeText, timeText, typedNumber, whenText } = await import('../src/format.ts')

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

/** Written with plain spaces, so that the cases read well. */
const plain = (text) => text.replaceAll('\u00a0', ' ')
/** A moment of the wall of Warsaw. */
const warsaw = (year, month, day, hour, minute = 0, second = 0) => new Date(moments(wall(year, month, day, hour, minute), WARSAW)[0].getTime() + second * 1000)
const seen = (now, lang = 'pl') => ({ now, lang, own: WARSAW })
const NOW = warsaw(2026, 12, 22, 10)
const said = (moment, now = NOW, lang = 'pl') => plain(timeText(moment, seen(now, lang)))

test('a time up to an hour away is said in minutes, then by its day', () => {
  for (const [at, text] of [
    [warsaw(2026, 12, 22, 10), 'teraz'], [warsaw(2026, 12, 22, 9, 59, 1), 'teraz'], [warsaw(2026, 12, 22, 9, 59), '1 min temu'],
    [warsaw(2026, 12, 22, 9, 55), '5 min temu'], [warsaw(2026, 12, 22, 9, 0, 1), '59 min temu'], [warsaw(2026, 12, 22, 9), 'dziś, 09:00'],
    [warsaw(2026, 12, 22, 0), 'dziś, 00:00'], [warsaw(2026, 12, 21, 23, 59), 'wczoraj, 23:59'], [warsaw(2026, 12, 21, 14, 5), 'wczoraj, 14:05'],
    [warsaw(2026, 12, 20, 14, 5), '20.12'], [warsaw(2026, 1, 1, 0), '01.01'], [warsaw(2025, 12, 31, 23, 59), '31.12.2025'], [warsaw(2025, 10, 28, 11, 2), '28.10.2025'],
  ]) assert.equal(said(at), text, at.toISOString())
})

test('a time to come says "za", tomorrow, and a later date with its hour', () => {
  for (const [at, text] of [
    [warsaw(2026, 12, 22, 10, 1), 'za 1 min'], [warsaw(2026, 12, 22, 10, 5), 'za 5 min'], [warsaw(2026, 12, 22, 11), 'dziś, 11:00'],
    [warsaw(2026, 12, 23, 22), 'jutro, 22:00'], [warsaw(2026, 12, 24, 8), '24.12, 08:00'], [warsaw(2027, 1, 2, 8), '02.01.2027, 08:00'],
  ]) assert.equal(said(at), text, at.toISOString())
})

test('a clock of the server a little ahead does not turn what happened into a plan', () => {
  assert.equal(said(new Date(NOW.getTime() + 59_000)), 'teraz')
  assert.equal(said(new Date(NOW.getTime() + 61_000)), 'za 1 min')
})

test('around midnight minutes come first, then the day of the calendar', () => {
  const night = warsaw(2026, 12, 22, 0, 10)
  assert.equal(said(warsaw(2026, 12, 21, 23, 50), night), '20 min temu')
  assert.equal(said(warsaw(2026, 12, 21, 23, 0), night), 'wczoraj, 23:00')
  const evening = warsaw(2026, 12, 22, 23, 50)
  assert.equal(said(warsaw(2026, 12, 23, 0, 10), evening), 'za 20 min')
  assert.equal(said(warsaw(2026, 12, 23, 2), evening), 'jutro, 02:00')
  // At the turn of the year a day of last year that is yesterday is still "wczoraj".
  assert.equal(said(warsaw(2026, 12, 31, 12), warsaw(2027, 1, 1, 12)), 'wczoraj, 12:00')
})

test('"wczoraj" is a day of the calendar, also on the two nights when the clocks change', () => {
  // 28 March 2027 has 23 hours: from 27 March 00:30 to 28 March 23:30 are two dates and 46 hours.
  assert.equal(said(warsaw(2027, 3, 27, 0, 30), warsaw(2027, 3, 28, 23, 30)), 'wczoraj, 00:30')
  assert.equal(said(warsaw(2027, 3, 27, 23, 30), warsaw(2027, 3, 29, 0, 45)), '27.03')
  // 31 October 2027 has 25 hours: more than 24 hours after "wczoraj" it is still "wczoraj".
  assert.equal(said(warsaw(2027, 10, 30, 0, 10), warsaw(2027, 10, 31, 23, 50)), 'wczoraj, 00:10')
  assert.equal(said(warsaw(2027, 10, 31, 0, 30), warsaw(2027, 10, 31, 23, 30)), 'dziś, 00:30')
  // Minutes go by the moments, not by the clock that was turned back.
  const [earlier, later] = moments(wall(2027, 10, 31, 2, 30), WARSAW)
  assert.equal(said(earlier, new Date(earlier.getTime() + 5 * 60_000)), '5 min temu')
  assert.equal(said(earlier, later), 'dziś, 02:30')
})

test('a day alone says only the day', () => {
  for (const [at, text] of [[NOW, 'dziś'], [warsaw(2026, 12, 23, 0), 'jutro'], [warsaw(2026, 12, 21, 23), 'wczoraj'], [warsaw(2026, 12, 25, 0), '25.12'], [warsaw(2027, 1, 1, 0), '01.01.2027']]) {
    assert.equal(said({ at, day: true }), text, at.toISOString())
  }
})

test('a sentence has no minutes', () => {
  assert.equal(plain(whenText(warsaw(2026, 12, 22, 9, 55), seen(NOW))), 'dziś, 09:55')
})

test('a step of a timeline keeps the hour of an earlier day', () => {
  const step = (moment, lang = 'pl') => plain(timeText(moment, { ...seen(NOW, lang), keepHour: true }))
  for (const [at, pl, en] of [
    [warsaw(2026, 12, 16, 14, 16), '16.12, 14:16', '16 Dec, 14:16'], [warsaw(2025, 10, 28, 14, 16), '28.10.2025, 14:16', '28 Oct 2025, 14:16'],
    [warsaw(2026, 12, 21, 14, 5), 'wczoraj, 14:05', 'yesterday, 14:05'], [warsaw(2026, 12, 22, 9, 55), '5 min temu', '5 min ago'],
  ]) assert.deepEqual([step(at), step(at, 'en')], [pl, en])
  // By the clock of its zone, and a day alone stays without an hour.
  assert.equal(step({ at: warsaw(2026, 12, 16, 14, 16), zone: 'Europe/London' }), '16.12, 13:16 (czas: Wielka Brytania)')
  assert.match(step({ at: warsaw(2026, 12, 16, 14, 16), zone: 'Europe/London' }, 'en'), /^16 Dec, 13:16 \((British|United Kingdom) Time\)$/)
  assert.equal(step({ at: warsaw(2026, 12, 16, 0), day: true }), '16.12')
  // In a list and in a sentence the date stands alone.
  assert.equal(plain(whenText(warsaw(2026, 12, 16, 14, 16), seen(NOW))), '16.12')
})

test('since a moment of today is the hour alone', () => {
  const since = (at, now = NOW, lang = 'pl') => plain(sinceText(at, seen(now, lang)))
  assert.equal(since(warsaw(2026, 12, 22, 9, 42)), '09:42')
  // Also a moment a few minutes old: after "od" there are no minutes.
  assert.equal(since(warsaw(2026, 12, 22, 9, 58)), '09:58')
  assert.equal(since(warsaw(2026, 12, 22, 9, 42), NOW, 'en'), '09:42')
  assert.equal(since(warsaw(2026, 12, 21, 23, 50)), 'wczoraj, 23:50')
  assert.equal(since(warsaw(2026, 12, 21, 23, 50), warsaw(2026, 12, 22, 0, 10)), 'wczoraj, 23:50')
  assert.equal(since(warsaw(2026, 12, 18, 9)), '18.12')
  assert.equal(since({ at: warsaw(2026, 12, 22, 8), zone: 'Europe/London' }), '07:00 (czas: Wielka Brytania)')
})

test('a zone is named only when it is not the person\'s own', () => {
  const at = warsaw(2026, 12, 22, 8)
  assert.equal(said({ at, zone: 'Europe/Berlin' }), 'dziś, 08:00')
  assert.equal(said({ at, zone: 'Europe/London' }), 'dziś, 07:00 (czas: Wielka Brytania)')
  // The data of `Intl` differs between versions of Node and between browsers.
  assert.match(said({ at, zone: 'Europe/London' }, NOW, 'en'), /^today, 07:00 \((British|United Kingdom) Time\)$/)
  // Minutes are the same in every zone.
  assert.equal(said({ at: warsaw(2026, 12, 22, 9, 55), zone: 'America/New_York' }), '5 min temu')
  // "Today" is that of the zone: in Tokyo it is already the next day.
  assert.equal(said({ at, zone: 'Asia/Tokyo' }, warsaw(2026, 12, 22, 20)), 'wczoraj, 16:00 (czas: Japonia)')
  assert.equal(fullText({ at, zone: 'Europe/London' }, seen(NOW)), 'wtorek, 22 grudnia 2026, 08:00 Twojego czasu')
  assert.equal(fullText({ at, zone: 'Europe/Berlin' }, seen(NOW)), 'wtorek, 22 grudnia 2026, 08:00')
})

test('the tip has the whole time', () => {
  assert.equal(fullText(warsaw(2026, 12, 22, 9, 55), seen(NOW)), 'wtorek, 22 grudnia 2026, 09:55')
  assert.equal(fullText({ at: warsaw(2026, 12, 18, 0), day: true }, seen(NOW)), 'piątek, 18 grudnia 2026')
  assert.equal(fullText(warsaw(2026, 12, 22, 9, 55), seen(NOW, 'en')), 'Tuesday, 22 December 2026, 09:55')
  assert.equal(isoText(NOW), '2026-12-22T09:00:00.000Z')
})

test('the same in English', () => {
  for (const [at, text] of [[warsaw(2026, 12, 22, 9, 55), '5 min ago'], [warsaw(2026, 12, 22, 10, 5), 'in 5 min'], [warsaw(2026, 12, 21, 14, 5), 'yesterday, 14:05'], [warsaw(2026, 12, 18, 9), '18 Dec'], [warsaw(2025, 10, 28, 9), '28 Oct 2025']]) {
    assert.equal(said(at, NOW, 'en'), text)
  }
})

test('a date as a field writes it, and a time for a file', () => {
  const at = new Date(2026, 11, 8, 9, 5)
  assert.deepEqual([formats('pl').date(at), formats('pl').stamp(at), formats('en').date(at), formats('pl').clock(at)], ['08.12.2026', '08.12.2026 09:05', '2026-12-08', '09:05'])
})

test('a number has a comma and, in Polish, a space from 10 000', () => {
  for (const [n, pl, en] of [[0, '0', '0'], [4812, '4812', '4,812'], [9999, '9999', '9,999'], [10_000, '10 000', '10,000'], [1_234_567.5, '1 234 567,5', '1,234,567.5'], [-3.25, '-3,25', '-3.25'], [0.1 + 0.2, '0,3', '0.3']]) {
    assert.deepEqual([plain(numberText(n, 'pl')), numberText(n, 'en')], [pl, en])
  }
  assert.equal(numberText(43.55, 'pl', 'm²', 1), '43,6\u00a0m²')
  assert.equal(percentText(84, 'pl'), '84\u00a0%')
  assert.equal(percentText(84, 'en'), '84%')
  // Typed into a field and read back from it.
  assert.equal(typedNumber(12_000.5, 'en'), '12000.5')
})

test('a size goes by powers of 1000, with one decimal place at most', () => {
  for (const [bytes, text] of [
    [0, '0 B'], [900, '900 B'], [999, '999 B'], [1000, '1 kB'], [340_000, '340 kB'], [999_949, '999,9 kB'], [999_999, '1 MB'], [1_000_000, '1 MB'], [2_400_000, '2,4 MB'],
    [184e9, '184 GB'], [999.96e9, '1 TB'], [1.13e12, '1,1 TB'], [4e12, '4 TB'], [12_480e15, '12 480 PB'],
  ]) assert.equal(plain(sizeText(bytes, 'pl')), text, `${bytes}`)
  assert.equal(sizeText(1_130_000_000_000, 'en'), '1.1\u00a0TB')
  // Rounded up, a file a byte over the limit does not have the size of the limit.
  assert.equal(sizeText(1_000_001, 'pl', true), '1,1\u00a0MB')
  assert.equal(sizeText(999_999, 'pl', true), '1\u00a0MB')
})

test('a duration has two units at most', () => {
  for (const [seconds, pl, en] of [
    [0, '0 s', '0 s'], [12.34, '12,3 s', '12.3 s'], [59.96, '1 min', '1 min'], [72, '1 min 12 s', '1 min 12 s'], [360, '6 min', '6 min'], [3599.6, '1 godz.', '1 h'],
    [5400, '1 godz. 30 min', '1 h 30 min'], [7200, '2 godz.', '2 h'], [86_399, '1 dzień', '1 day'], [90_000, '1 dzień 1 godz.', '1 day 1 h'], [3 * 86_400 + 1799, '3 dni', '3 days'],
  ]) assert.deepEqual([plain(durationText(seconds, 'pl')), plain(durationText(seconds, 'en'))], [pl, en], `${seconds}`)
})

test('a noun takes the form that the language has for the number', () => {
  const files = { pl: { one: 'plik', few: 'pliki', many: 'plików', other: 'pliku' }, en: { one: 'file', other: 'files' } }
  for (const [n, text] of [[0, '0 plików'], [1, '1 plik'], [2, '2 pliki'], [5, '5 plików'], [12, '12 plików'], [22, '22 pliki'], [101, '101 plików'], [1.5, '1,5 pliku'], [12_002, '12 002 pliki']]) {
    assert.equal(plain(countText(n, files, 'pl')), text)
  }
  assert.deepEqual([1, 2, 5, 1.5].map((n) => pluralWord(n, files, 'en')), ['file', 'files', 'files', 'files'])
  assert.throws(() => countText(2, { en: files.en }, 'pl'), /none for the language "pl"/)
})

test('money drops the zeros of a whole amount', () => {
  assert.equal(plain(moneyText(22.5, 'PLN', 'pl')), '22,50 zł')
  assert.equal(plain(moneyText(12_500, 'PLN', 'pl')), '12 500 zł')
  assert.equal(plain(moneyText(24, 'PLN', 'en')), 'PLN 24')
})

test('a number never leaves its unit', () => {
  const f = formats('pl')
  for (const text of [f.number(12_000, 'm²'), f.percent(5), f.size(18e9), f.money(24, 'PLN'), f.count(2, { pl: { one: 'plik', few: 'pliki', many: 'plików', other: 'pliku' } })]) assert.doesNotMatch(text, / /, text)
})
