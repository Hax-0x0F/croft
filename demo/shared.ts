// What the vacuum, backup and task demos share.
import { useEffect, useState } from 'react'

/** The clock of the demos stands still on a Tuesday, so that every picture and test shows the same. */
export const NOW = new Date(2026, 11, 22, 10, 0)
export const at = (days: number, hour = 0, minute = 0) => new Date(2026, 11, 22 + days, hour, minute)
const two = (n: number) => String(n).padStart(2, '0')
export const clock = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`
/** Whole days from today: -1 is yesterday. */
export const daysTo = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - at(0).getTime()) / 86_400_000)
export const day = (d: Date) => ({ [-1]: 'wczoraj', 0: 'dziś', 1: 'jutro' })[daysTo(d)] ?? `${two(d.getDate())}.${two(d.getMonth() + 1)}`
export const when = (d: Date) => `${day(d)}, ${clock(d)}`
/** From Monday, as a person reads a week. `value` is what `getDay` returns. */
export const WEEK = [
  { value: '1', label: 'pon.' }, { value: '2', label: 'wt.' }, { value: '3', label: 'śr.' }, { value: '4', label: 'czw.' }, { value: '5', label: 'pt.' }, { value: '6', label: 'sob.' }, { value: '0', label: 'niedz.' },
] as const
export const weekday = (d: Date) => WEEK.find((w) => w.value === String(d.getDay()))!.label
export const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${two(h)}:00` }))
export const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many)
/** For a page of settings: how many values differ from the saved ones. */
export const changesIn = <T extends object>(draft: T, saved: T) => (Object.keys(draft) as (keyof T)[]).filter((k) => draft[k] !== saved[k]).length
export const upper = (text: string) => text[0].toUpperCase() + text.slice(1)

/** The same numbers for the same seed. */
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffle<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

export const go = (href: string) => { location.hash = href }
export function useHash() {
  const [hash, setHash] = useState(location.hash || '#/')
  useEffect(() => {
    const update = () => { setHash(location.hash || '#/'); scrollTo(0, 0) }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  return hash
}
