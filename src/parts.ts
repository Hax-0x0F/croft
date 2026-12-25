// A list that the server gives in parts: what has come, what is asked for and what is ticked. Without React, so that
// Node runs it in the tests. The hook is `useParts`.

/** One answer of the server. */
export type Part<T> = {
  rows: readonly T[]
  /** What `load` gets for the part after this one. Give it only when more rows are there: without it, this was the last
   *  part. */
  next?: string
  /** The number of all rows that match the view, when the server says it. */
  total?: number
  /** The server stops here, although more rows match. The list says so and asks to narrow it. */
  cut?: boolean
}

/** What is selected in a list in parts: rows by their keys, or all that match the view, also those that have not come,
 *  without `except`. An action handles both. */
export type Picked = { all: false; keys: ReadonlySet<string> } | { all: true; except: ReadonlySet<string> }
/** Internal. `first`: the keys are the rows that had come at a press of "select all". */
export type Ticked = { all: false; keys: ReadonlySet<string>; first?: boolean } | { all: true; except: ReadonlySet<string> }
export const NONE: Ticked = { all: false, keys: new Set() }

export type Held<T> = {
  view: string
  /** An answer carries the turn it was asked in. A new view and a reload start the next one. */
  turn: number
  /** `again`: asked once more after a refusal. */
  step: 'asking' | 'idle' | 'failed' | 'again'
  rows?: readonly T[]
  next?: string
  total?: number
  cut: boolean
  picked: Ticked
  /** A row of an earlier view, which says whether a column holds numbers while no row is there. */
  sample?: T
}

export const start = <T>(view: string, turn = 0): Held<T> => ({ view, turn, step: 'asking', cut: false, picked: NONE })
const afresh = <T>(held: Held<T>, view: string): Held<T> => ({ ...start<T>(view, held.turn + 1), sample: held.rows?.[0] ?? held.sample })
/** A new view starts from its first part, with nothing ticked: nobody acts on rows that they do not see. */
export const another = <T>(held: Held<T>, view: string): Held<T> => (view === held.view ? held : afresh(held, view))
/** The same view from the start, such as after an action on all rows. What is ticked is the app's to take away. */
export const reload = <T>(held: Held<T>): Held<T> => ({ ...afresh(held, held.view), picked: held.picked })

/** Whether the answer of `turn` is still awaited. */
const awaited = <T>(held: Held<T>, turn: number) => turn === held.turn && (held.step === 'asking' || held.step === 'again')

export function answered<T>(held: Held<T>, turn: number, part: Part<T>): Held<T> {
  if (!awaited(held, turn)) return held
  return {
    ...held, step: 'idle', rows: held.rows ? [...held.rows, ...part.rows] : part.rows,
    next: part.cut ? undefined : part.next, total: part.total ?? held.total, cut: !!part.cut,
  }
}
export const refused = <T>(held: Held<T>, turn: number): Held<T> => (awaited(held, turn) ? { ...held, step: 'failed' } : held)
export const ask = <T>(held: Held<T>): Held<T> => (held.step === 'idle' && held.next !== undefined ? { ...held, step: 'asking' } : held)
export const retry = <T>(held: Held<T>): Held<T> => (held.step === 'failed' ? { ...held, step: 'again' } : held)

/** The number of all rows of the view, when somebody knows it: the list itself after its last part, else the server. */
export function totalOf<T>(held: Held<T>): number | undefined {
  if (!held.rows) return undefined
  return held.next === undefined && !held.cut ? held.rows.length : held.total
}

/** The rows that came, changed by the app. A total of the server goes down or up with them. */
export function changed<T>(held: Held<T>, update: (rows: readonly T[]) => readonly T[]): Held<T> {
  if (!held.rows) return held
  const rows = update(held.rows)
  const total = held.total === undefined ? undefined : Math.max(rows.length, held.total - held.rows.length + rows.length)
  return { ...held, rows, total }
}

/** All without every one of them is nothing. */
export function picked<T>(held: Held<T>, next: Ticked): Held<T> {
  const total = totalOf(held)
  return { ...held, picked: next.all && total !== undefined && next.except.size >= total ? NONE : next }
}

/** Whether the ticks are the first rows that had come and the view has more: the bar says so and offers all of them. */
export const onlyFirst = (ticked: Ticked, total: number | undefined): boolean =>
  !ticked.all && !!ticked.first && (total === undefined || total > ticked.keys.size)
