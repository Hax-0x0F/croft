// The widths of the columns of a list: what they add up to, and where they are kept. No React, so that tests read it.

/** A column whose text may be cut is not made narrower than this. */
export const LEAST = 84
/** Nor this the column that takes what is left, which names the row. */
export const LEAST_REST = 150
/** What a column whose text may be cut keeps in a list too narrow for the least widths. */
export const FLOOR = 64
/** One press of an arrow, or of "wider" and "narrower". */
export const STEP = 24
/** A column without a width of its own starts no wider than this, when another column of the list has one. */
export const WIDEST_START = 280

/** The column that takes what the others leave: the one with `fill`, else the first without a starting width. */
export function restOf(columns: readonly { fill?: boolean; width?: number }[]) {
  const fill = columns.findIndex((c) => c.fill)
  return fill >= 0 ? fill : Math.max(0, columns.findIndex((c) => c.width === undefined))
}

const sum = (all: readonly number[]) => all.reduce((n, w) => n + w, 0)

/** Takes what is over `room` from every column, by what it has above `least`. Whole pixels, so that no line between two
 *  columns is drawn across two. */
function share(wide: readonly number[], least: readonly number[], room: number) {
  const over = sum(wide) - room
  const spare = wide.map((w, i) => w - least[i])
  const all = sum(spare)
  return wide.map((w, i) => Math.floor(over > 0 && all > 0 ? w - spare[i] * Math.min(1, over / all) : w))
}

/** The widths on screen for the widths that are wanted. They add up to `room`, and none is under its least one. What
 *  `want` says of the column `rest` does not count: it takes what is left. When more is wanted than there is, every
 *  column gives a share of what it has above its least width. When even the least ones do not fit, each gives a share of
 *  what it has above its `floor`, and only when the floors do not fit either is the list wider than its room. `least`,
 *  `floor` and `room` are whole numbers. */
export function layout(want: readonly number[], least: readonly number[], room: number, rest: number, floor = least): number[] {
  const wide = want.map((w, i) => (i === rest ? 0 : Math.max(least[i], w)))
  wide[rest] = Math.max(least[rest], room - sum(wide))
  const whole = sum(least) > room ? share(least, floor, room) : share(wide, least, room)
  whole[rest] += Math.max(0, room - sum(whole))
  return whole
}

/** The widths after column `i` is set to `to`, as far as it can be. Their sum stays, so the list still fits: to grow, a
 *  column takes from those after its edge what they can spare, and then from those before it. To shrink, it gives the
 *  room to those after it, to each by its width. */
export function resize(wide: readonly number[], least: readonly number[], i: number, to: number): number[] {
  const next = [...wide]
  const after = wide.map((_, j) => j).filter((j) => j > i)
  const before = wide.map((_, j) => j).filter((j) => j < i)
  const need = Math.max(least[i], to) - wide[i]
  if (need <= 0) {
    const others = after.length ? after : before
    if (!others.length) return next
    const all = sum(others.map((j) => wide[j]))
    for (const j of others) next[j] += all ? (-need * wide[j]) / all : -need / others.length
    next[i] = wide[i] + need
    return next
  }
  const take = (from: readonly number[], by: number) => {
    const spare = from.map((j) => Math.max(0, wide[j] - least[j]))
    const all = sum(spare)
    const part = Math.min(by, all)
    if (all > 0) from.forEach((j, k) => { next[j] -= (part * spare[k]) / all })
    return part
  }
  const got = take(after, need)
  next[i] = wide[i] + got + take(before, need - got)
  return next
}

/** The widths that a person chose, by the header of each column. */
export type Widths = ReadonlyMap<string, number>
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const browser = (): Store => localStorage

/** What this browser holds for a list. Nothing when it refuses storage or holds something else: it never throws. */
export function readWidths(key: string, store = browser): Widths {
  try {
    const held: unknown = JSON.parse(store().getItem(key) ?? '{}')
    return new Map(Object.entries(held && typeof held === 'object' ? held : {}).filter((e): e is [string, number] => Number.isFinite(e[1]) && (e[1] as number) > 0))
  } catch { return new Map() }
}

/** Keeps them, also those of columns that the list does not show now. None: the list is as at the start. Where the
 *  browser refuses, they last until the list is left. */
export function writeWidths(key: string, widths: Widths, store = browser) {
  try {
    if (widths.size) store().setItem(key, JSON.stringify(Object.fromEntries(widths)))
    else store().removeItem(key)
  } catch { /* storage off or full: this visit only */ }
}
