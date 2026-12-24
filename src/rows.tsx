// A list of things that a person types in a form, one row of text each (docs/forms.md).
import { useContext, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from './button'
import { Sends, useChecked, type Around } from './checked'
import { OptionalMark, type FieldProps } from './controls'
import { firstRefused } from './edit'
import { useTexts } from './texts'
import { Toast } from './work'

/** A row as text: its name, a few words beside it in gray, and one value at its end, such as what it costs. */
export type RowText = { name: string; about?: string; value?: string }
/** What is wrong in one row, a sentence for each field of it. A key without a sentence is fine. */
export type RowErrors<T> = { readonly [K in keyof T]?: string }

/** The open row. `was` is what it held when it opened, and for a new row the empty one it started as. `tries` counts
 *  what makes its fields say what is wrong: "Done", "Save" and an answer of the server. */
type Open<T> = { key: string; was: T; fresh: boolean; typed: boolean; tries: number }

const has = (errors: object | undefined) => !!errors && Object.values(errors).some(Boolean)

/** The "Undo" messages of all lists that are up, the oldest first. Each stands above those before it, so that none
 *  covers the button of another and none moves under the hand when a new one comes. */
const up: HTMLElement[] = []
function stack() {
  let height = 0
  for (const el of up) {
    el.style.setProperty('--stack', `${height}px`)
    height += el.offsetHeight + 8
  }
  // The end of the page gives room for all of them.
  const root = document.documentElement.style
  if (up.length > 1) root.setProperty('--stacked', `${height - up[0].offsetHeight - 8}px`)
  else root.removeProperty('--stacked')
}
/** The message of one list after a removal. */
function Removed(props: ComponentProps<typeof Toast>) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = box.current!.firstElementChild as HTMLElement
    up.push(el)
    // Also when one of them wraps to another height.
    const seen = new ResizeObserver(stack)
    seen.observe(el)
    stack()
    return () => { seen.disconnect(); up.splice(up.indexOf(el), 1); stack() }
  }, [])
  return <div ref={box} className="croft-removed"><Toast {...props} /></div>
}

/** The fields of the open row. They have a "Save" of their own, so that they are checked like the fields of a form. */
function OpenFields({ tries, children }: { tries: number; children: ReactNode }) {
  const around = useContext(Sends)
  // One step behind: a field has to be there before what makes it speak.
  const [sends, setSends] = useState(0)
  useLayoutEffect(() => setSends(tries), [tries])
  return <Sends.Provider value={{ ...around, sends }}>{children}</Sends.Provider>
}

/** A list of things in a form, such as the items of an order. A row is text with "Change", which opens its fields in
 *  place, one row at a time, and "Add" opens a new one at the end. The open row changes `rows` at once, so "Save" of the
 *  form takes what is typed. While a row is wrong, "Save" does not send: it opens that row and goes to its field. For
 *  up to about 50 rows: all of them are drawn. @beta */
export function RowsField<T extends object>({ label, hint, error: given, optional, rows, onChange, rowKey, blank, text, sum, check, fields, add }: FieldProps & {
  rows: readonly T[]; onChange: (rows: readonly T[]) => void
  /** Stays the same while the row is changed, so not made of what a person types. */
  rowKey: (row: T) => string
  /** An empty row, with a new key. */
  blank: () => T
  text: (row: T) => RowText
  /** The line "Total" under the rows. `false` when nothing adds up. */
  sum: ((rows: readonly T[]) => string) | false
  /** What is wrong in one row. What the server says belongs to the row it refused: leave it out once the row changed. */
  check: (row: T, rows: readonly T[]) => RowErrors<T>
  /** The fields of the open row. Give each one its `error`. */
  fields: (row: T, set: (change: Partial<T>) => void, error: RowErrors<T>) => ReactNode
  /** What the button says, such as "Add item". */
  add: string
}) {
  const t = useTexts()
  const id = useId()
  const around: Around | undefined = useContext(Sends)
  const sends = around?.sends ?? 0
  // The list as a whole, such as that it is empty.
  const { ref: box, shown: error } = useChecked(rows.map(rowKey).join('\n'), given)

  const fresh = (): Open<T> => { const row = blank(); return { key: rowKey(row), was: row, fresh: true, typed: false, tries: 0 } }
  // An empty list shows where to type.
  const [open, setOpen] = useState<Open<T> | undefined>(() => (rows.length ? undefined : fresh()))
  const [gone, setGone] = useState<{ row: T; at: number }>()

  const stored = open && rows.find((r) => rowKey(r) === open.key)
  const current = stored ?? (open?.fresh ? open.was : undefined)
  // A new row is at the end, also while nothing is typed and the app does not have it yet.
  const listed = current && !stored ? [...rows, current] : rows
  const wrong = (row: T) => has(check(row, listed))
  // Two changes in one press must not undo each other.
  const latest = useRef(rows)
  useLayoutEffect(() => { latest.current = rows })
  const change = (next: readonly T[]) => { latest.current = next; onChange(next) }

  // Where the focus goes once the next step is drawn.
  const to = useRef<{ row: string } | 'add' | 'first'>(undefined)
  const find = (selector: string) => box.current?.querySelector<HTMLElement>(selector)
  const changeOf = (key: string) => find(`[data-row="${CSS.escape(key)}"] .croft-change`)
  const firstField = () => [...(box.current?.querySelectorAll<HTMLElement>('.croft-band-fields :is(input, textarea, button, [role="checkbox"], [role="radio"])') ?? [])]
    .find((el) => !el.closest('[aria-hidden="true"]'))
  useLayoutEffect(() => {
    const goal = to.current
    if (!goal) return
    to.current = undefined
    const el = goal === 'first' ? firstField() : goal === 'add' ? (find('.croft-add button') ?? firstField()) : changeOf(goal.row)
    el?.focus()
  })
  const toWrong = () => requestAnimationFrame(() => firstRefused(find('.croft-band'))?.focus())

  const unreadable = () => !!find('.croft-band [data-unreadable]')
  /** Ends the open row. Not while something in it is wrong: then it says what. */
  const finish = () => {
    if (!open || !current) return true
    if (wrong(current) || unreadable()) { setOpen({ ...open, tries: open.tries + 1 }); toWrong(); return false }
    if (!stored) change([...latest.current, current])
    setOpen(undefined)
    return true
  }
  const done = () => { if (finish() && open) to.current = { row: open.key } }
  /** A new row in which nothing was typed is just dropped. */
  const untouched = () => !!open?.fresh && !open.typed && !unreadable()
  const openRow = (row: T) => {
    if (!untouched() && !finish()) return
    setOpen({ key: rowKey(row), was: row, fresh: false, typed: false, tries: sends && wrong(row) ? 1 : 0 })
    to.current = 'first'
  }
  const addRow = () => { if (finish()) { setOpen(fresh()); to.current = 'first' } }
  const cancel = () => {
    if (!open) return
    if (open.fresh) {
      if (stored) change(latest.current.filter((r) => rowKey(r) !== open.key))
      to.current = 'add'
    } else {
      if (stored && stored !== open.was) change(latest.current.map((r) => (rowKey(r) === open.key ? open.was : r)))
      to.current = { row: open.key }
    }
    setOpen(undefined)
  }
  const remove = () => {
    if (!open) return
    const at = rows.findIndex((r) => rowKey(r) === open.key)
    const next = rows[at + 1]
    setGone({ row: open.was, at })
    change(latest.current.filter((r) => rowKey(r) !== open.key))
    setOpen(undefined)
    to.current = next ? { row: rowKey(next) } : 'add'
  }
  const undo = () => {
    if (!gone) return
    change(latest.current.toSpliced(gone.at, 0, gone.row))
    setGone(undefined)
    to.current = { row: rowKey(gone.row) }
  }
  const set = (values: Partial<T>) => {
    if (!open || !current) return
    const key = open.key
    const before = latest.current.find((r) => rowKey(r) === key)
    const next = { ...(before ?? current), ...values }
    change(before ? latest.current.map((r) => (r === before ? next : r)) : [...latest.current, next])
    if (!open.typed) setOpen({ ...open, typed: true })
  }

  /** Opens the first wrong row, so that the form finds its field. */
  const openWrong = () => {
    const row = rows.find(wrong)
    if (row) setOpen({ key: rowKey(row), was: row, fresh: false, typed: false, tries: 1 })
    return !!row
  }
  /** After "Save": the open row stays when it is wrong, else it closes and the first wrong one opens. */
  const saved = () => {
    setGone(undefined)
    if (open && current) {
      if (!untouched() && (wrong(current) || unreadable())) { setOpen({ ...open, tries: open.tries + 1 }); return }
      // An empty list keeps its place to type.
      if (untouched() && !rows.length) return
      if (!openWrong()) {
        if (find('.croft-band')?.contains(document.activeElement)) to.current = untouched() ? 'add' : { row: open.key }
        setOpen(undefined)
      }
      return
    }
    openWrong()
  }
  /** After an answer of the server. When it refused no row, nothing moves: the person may be at work in one. */
  const answered = () => {
    if (open && current && wrong(current)) setOpen({ ...open, tries: open.tries + 1 })
    else openWrong()
  }
  // The form's own effects run after these, and by then the field that has to get the focus is there.
  const seen = useRef(sends)
  useLayoutEffect(() => {
    const pressed = sends > seen.current
    seen.current = sends
    if (pressed) saved()
  })
  const busy = !!around?.busy
  const was = useRef(busy)
  useLayoutEffect(() => {
    const back = was.current && !busy
    was.current = busy
    if (back && sends) answered()
  })
  const discards = around?.discards
  const [discarded, setDiscarded] = useState(discards)
  if (discarded !== discards) {
    setDiscarded(discards)
    setOpen(rows.length ? undefined : fresh())
    setGone(undefined)
  }

  // A row that nobody touched since "Save" found it wrong says so. Without a "Save" around, at once.
  const speaks = !around || sends > 0
  const keys = (e: KeyboardEvent) => {
    // A list or a calendar that a field opens is drawn elsewhere and sends its keys here through React.
    if (!e.currentTarget.contains(e.target as Node) || e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      // Nothing to take back, so the key is for what is around.
      if (untouched() && !rows.length) return
      e.preventDefault()
      e.stopPropagation()
      cancel()
    } else if (e.key === 'Enter' && !(e.target as Element).closest('button, a, textarea')) {
      e.preventDefault()
      done()
    }
  }
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div ref={box} className="croft-field croft-repeat" role="group" aria-labelledby={id} aria-describedby={described} data-unsendable={rows.some(wrong) || undefined}>
      <span id={id} className="croft-label">{label}<OptionalMark optional={optional} /></span>
      {listed.length > 0 && (
        <ul>
          {listed.map((row) => {
            const key = rowKey(row)
            const { name, about, value } = text(row)
            if (open?.key === key) {
              const errors = check(row, listed)
              return (
                <li key={key} data-open>
                  <div className="croft-band" role="group" aria-label={open.fresh ? add : `${t.change}: ${text(open.was).name}`} onKeyDown={keys}>
                    {/* An error of the whole list leads here when there is no button to add. */}
                    <div className="croft-band-fields" data-lead={(error && open.fresh) || undefined}><OpenFields tries={open.tries}>{fields(row, set, errors)}</OpenFields></div>
                    <div className="croft-actions">
                      <Button label={open.fresh ? t.addRow : t.done} onPress={done} />
                      {(!open.fresh || open.typed || rows.length > 0) && <Button label={t.cancel} onPress={cancel} />}
                      {!open.fresh && <Button label={t.remove} onPress={remove} />}
                    </div>
                  </div>
                </li>
              )
            }
            const why = speaks ? Object.values(check(row, listed)).find(Boolean) as string | undefined : undefined
            return (
              // The button is for the keyboard. A pointer may press anywhere in the row.
              <li key={key} data-row={key} onClick={() => openRow(row)}>
                <span className="croft-repeat-name">{name}{why && <small id={`${id}-${key}`} className="croft-error">{why}</small>}</span>
                <span className="croft-repeat-about">{about}</span>
                <span className="croft-repeat-value">{value}</span>
                <button type="button" className="croft-change" aria-label={`${t.change}: ${name}`} aria-describedby={why && `${id}-${key}`}
                  onClick={(e) => { e.stopPropagation(); openRow(row) }}>{t.change}</button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="croft-repeat-foot">
        {!open?.fresh && <span className="croft-add" data-lead={error ? true : undefined}><Button label={add} onPress={addRow} /></span>}
        {sum && rows.length > 0 && <p><span>{t.total}</span> <strong>{sum(rows)}</strong></p>}
      </div>
      {hint && <div id={`${id}-hint`} className="croft-hint">{hint}</div>}
      {error && <div id={`${id}-error`} className="croft-error">{error}</div>}
      {gone && <Removed action={{ label: t.undo, onPress: undo }} onClose={() => { setGone(undefined); to.current = 'add' }}>{t.removed(text(gone.row).name)}</Removed>}
    </div>
  )
}
