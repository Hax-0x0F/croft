// The hook of a list in parts. It asks the app for each part and keeps the answers in order, so that one for an old view
// never mixes with the new one. The logic is in parts.ts, and the rules in docs/lists.md.
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { numberText } from './format'
import { another, answered, ask, changed, picked, refused, reload, retry, start, totalOf, type Part, type Picked, type Ticked } from './parts'
import { LangContext } from './texts'

/** What a view is made of: values that can be written down, so that two views can be told apart. */
export type Asked = string | number | boolean | Date | null | undefined | readonly Asked[] | { readonly [name: string]: Asked }

/** Internal: what the lists and the bar of selected rows need of a list in parts. */
export const OWN: unique symbol = Symbol()
export type Own = {
  turn: number
  step: 'asking' | 'idle' | 'failed' | 'again'
  /** There is a next part. */
  more: boolean
  cut: boolean
  /** How many rows have come. `undefined` before the first part. */
  loaded?: number
  ticked: Ticked
  /** A row to say what a column holds while none is there. */
  sample: unknown
  /** The first part did not come. */
  first?: { text: string; onRetry: () => void; busy: boolean }
  tick: (next: Ticked) => void
  next: () => void
  retry: () => void
}
/** Internal: a list in parts without the type of its rows. */
export type Listed = {
  /** For the title: "268", or "100+" while nobody knows the number. `undefined` before the first part. */
  readonly count: string | undefined
  /** The number of all rows of the view, when somebody knows it. */
  readonly total: number | undefined
  readonly picked: Picked
  pick(next: Picked): void
  readonly [OWN]: Own
}
/** A list that the server gives in parts, from `useParts`. A `DataGrid` and a `DataTable` take it as `parts`, and the
 *  bar of selected rows as `of`. */
export type Parts<T> = Listed & {
  /** The rows that have come, in the order of the server. `undefined` before the first part. */
  readonly rows: readonly T[] | undefined
  /** Changes rows that came, such as after an action on some of them. */
  change(update: (rows: readonly T[]) => readonly T[]): void
  /** Asks for the view again from its first part, such as after an action on all rows. */
  reload(): void
}

/** For a list that the server gives in parts. `view` names all that the answer depends on: the search, the filters and
 *  the order. `load` gets it with the `next` of the part before, and answers one part. A new view starts from its first
 *  part with nothing ticked, and a late answer for an old one changes nothing: `signal` says that it is not awaited.
 *  `failed` is the sentence for a list that did not load at all. @beta */
export function useParts<T, V extends Asked>({ view, load, failed }: {
  view: V; load: (view: V, next: string | undefined, signal: AbortSignal) => Promise<Part<T>>; failed: string
}): Parts<T> {
  const lang = useContext(LangContext)
  const key = JSON.stringify(view) ?? ''
  const [kept, keep] = useState(() => start<T>(key))
  const held = another(kept, key)
  if (held !== kept) keep(held)

  const latest = useRef({ view, load, next: held.next })
  useLayoutEffect(() => { latest.current = { view, load, next: held.next } })
  const asking = held.step === 'asking' || held.step === 'again'
  useEffect(() => {
    if (!asking) return
    const stop = new AbortController()
    const { view, load, next } = latest.current
    // In a later turn of the event loop: a `load` that throws is refused like one whose promise fails.
    Promise.resolve().then(() => (stop.signal.aborted ? undefined : load(view, next, stop.signal))).then(
      (part) => { if (part && !stop.signal.aborted) keep((now) => answered(now, held.turn, part)) },
      () => { if (!stop.signal.aborted) keep((now) => refused(now, held.turn)) },
    )
    return () => stop.abort()
  }, [asking, held.turn, held.next])

  const total = totalOf(held)
  const loaded = held.rows?.length
  const again = () => keep(retry)
  const tick = (next: Ticked) => keep((now) => picked(now, next))
  return {
    rows: held.rows,
    total,
    count: loaded === undefined ? undefined : total === undefined ? `${numberText(loaded, lang)}+` : numberText(total, lang),
    picked: held.picked,
    pick: tick,
    change: (update) => keep((now) => changed(now, update)),
    reload: () => keep(reload),
    [OWN]: {
      turn: held.turn, step: held.step, more: held.next !== undefined, cut: held.cut, loaded, ticked: held.picked,
      sample: held.rows?.[0] ?? held.sample,
      first: !held.rows && (held.step === 'failed' || held.step === 'again') ? { text: failed, onRetry: again, busy: held.step === 'again' } : undefined,
      tick, next: () => keep(ask), retry: again,
    },
  }
}
