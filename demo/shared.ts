// What the vacuum, backup and task demos share.
import { useEffect, useState } from 'react'
import { formats } from '../src'

/** The clock of the demos stands still on a Tuesday, so that every picture and test shows the same. */
export const NOW = new Date(2026, 11, 22, 10, 0)
export const at = (days: number, hour = 0, minute = 0) => new Date(2026, 11, 22 + days, hour, minute)
/** What the demos give to `CroftProvider now`. */
export const now = () => NOW
/** The formats of the library, for text that a demo makes outside of a component. */
export const f = formats('pl', now)
/** The nouns that the demos count. */
export const DAYS = { pl: { one: 'dzień', few: 'dni', many: 'dni', other: 'dnia' } }
/** After "od", which takes another case. */
export const SINCE_DAYS = { pl: { one: 'dnia', few: 'dni', many: 'dni', other: 'dnia' } }
export const MONTHS = { pl: { one: 'miesiąc', few: 'miesiące', many: 'miesięcy', other: 'miesiąca' } }
/** Whole days from today: -1 is yesterday. */
export const daysTo = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - at(0).getTime()) / 86_400_000)
/** From Monday, as a person reads a week. `value` is what `getDay` returns. */
export const WEEK = [
  { value: '1', label: 'pon.' }, { value: '2', label: 'wt.' }, { value: '3', label: 'śr.' }, { value: '4', label: 'czw.' }, { value: '5', label: 'pt.' }, { value: '6', label: 'sob.' }, { value: '0', label: 'niedz.' },
] as const
export const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: f.clock(at(0, h)) }))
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
