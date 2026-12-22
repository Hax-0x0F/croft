import { random, shuffle } from '../shared'

export type Columns = '5' | '8'
export type Detail = 'beside' | 'over'
export type Variant = 'base' | 'wide' | 'page'
export const VARIANTS: Record<Variant, { label: string; columns: Columns; detail: Detail }> = {
  base: { label: '5 kolumn, szczegóły obok', columns: '5', detail: 'beside' },
  wide: { label: '8 kolumn, szczegóły obok', columns: '8', detail: 'beside' },
  page: { label: '5 kolumn, osobna strona', columns: '5', detail: 'over' },
}
export type Result = { at: number; variant: Variant; seconds: number; errors: number; opened: number }

// A new name, because the trials with alerts measured another task.
const KEY = 'request-trials'
export function load(): Result[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Result[] } catch { return [] }
}
export const save = (results: readonly Result[]) => localStorage.setItem(KEY, JSON.stringify(results))

/** The first trial only teaches the task. */
export const counted = (results: readonly Result[]) => results.slice(1)

/** Blocks of three: every variant once, in random order, so practice helps none of them. */
export function nextVariant(results: readonly Result[]): Variant {
  if (results.length === 0) return 'base'
  const n = results.length - 1
  return shuffle(Object.keys(VARIANTS) as Variant[], random(results[0].at + Math.floor(n / 3)))[n % 3]
}

const median = (xs: readonly number[]) => {
  const s = xs.toSorted((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const NEEDED = 3
export type Summary = { n: number; seconds: number; errors: number }
export function summary(results: readonly Result[], variant: Variant): Summary {
  const own = counted(results).filter((r) => r.variant === variant)
  return own.length ? { n: own.length, seconds: median(own.map((r) => r.seconds)), errors: own.reduce((s, r) => s + r.errors, 0) / own.length } : { n: 0, seconds: 0, errors: 0 }
}
/** Holds when `faster` saves at least `goal` of the time and makes no more mistakes. */
export function compare(faster: Summary, slower: Summary, goal: number) {
  if (faster.n < NEEDED || slower.n < NEEDED) return null
  const saved = 1 - faster.seconds / slower.seconds
  return { holds: saved >= goal && faster.errors <= slower.errors, saved }
}
