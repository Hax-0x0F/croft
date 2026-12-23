import { Popover } from '@base-ui/react/popover'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useContext, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useParam } from './address'
import { useChecked } from './checked'
import { FieldFrame, Labelled, TextField, type FieldProps } from './controls'
import { usePhone } from './screen'
import { LangContext, useTexts, type Lang } from './texts'

const two = (n: number) => String(n).padStart(2, '0')
/** Midnight, `days` later. By the calendar, because a day with a change of the clock does not have 24 hours. */
const move = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const dayOf = (d: Date) => move(d, 0).getTime()
export const write = (d: Date, lang: Lang) => (lang === 'pl' ? `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}` : `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`)
/** Both ways of writing are read in both languages, because neither can be mistaken for the other. */
function read(text: string): Date | undefined {
  const local = /^\s*(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\s*$/.exec(text)
  const iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(text)
  const [y, m, d] = local ? [local[3], local[2], local[1]].map(Number) : iso ? iso.slice(1).map(Number) : []
  if (!y) return undefined
  const date = new Date(y, m - 1, d)
  return date.getMonth() === m - 1 && date.getDate() === d ? date : undefined
}

/** A date as wide as any: the digits of a field are all as wide. */
const ANY = new Date(2000, 11, 28)
const same = (a?: Date, b?: Date) => (a && b ? dayOf(a) === dayOf(b) : a === b)

export type Limits = { min?: Date; max?: Date }
const allowed = (d: Date, { min, max }: Limits) => (!min || dayOf(d) >= dayOf(min)) && (!max || dayOf(d) <= dayOf(max))

/** One month. Arrow keys go by days and weeks, Page Up and Page Down by months, Home and End to the ends of a week. */
function Calendar({ from, to, start, onPick, ...limits }: Limits & { from?: Date; to?: Date; start: Date; onPick: (d: Date) => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [at, setAt] = useState(start)
  const box = useRef<HTMLTableElement>(null)
  const [year, month] = [at.getFullYear(), at.getMonth()]
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const length = new Date(year, month + 1, 0).getDate()
  const weeks = Array.from({ length: Math.ceil((lead + length) / 7) }, (_, w) => Array.from({ length: 7 }, (_, d) => w * 7 + d - lead + 1))
  const turn = (by: number) => new Date(year, month + by, Math.min(at.getDate(), new Date(year, month + by + 1, 0).getDate()))
  const step = (e: KeyboardEvent) => {
    const weekday = (at.getDay() + 6) % 7
    const next = { ArrowLeft: () => move(at, -1), ArrowRight: () => move(at, 1), ArrowUp: () => move(at, -7), ArrowDown: () => move(at, 7), PageUp: () => turn(-1), PageDown: () => turn(1), Home: () => move(at, -weekday), End: () => move(at, 6 - weekday) }[e.key]
    if (!next) return
    e.preventDefault()
    setAt(next())
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus())
  }
  return (
    <div className="croft-calendar">
      <div>
        <button type="button" className="croft-icon" aria-label={t.previousMonth} onClick={() => setAt(turn(-1))}><ChevronLeft size={18} aria-hidden /></button>
        <strong aria-live="polite">{new Date(year, month, 1).toLocaleDateString(lang, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="croft-icon" aria-label={t.nextMonth} onClick={() => setAt(turn(1))}><ChevronRight size={18} aria-hidden /></button>
      </div>
      <table ref={box} onKeyDown={step}>
        {/* The first week of 2024 began on a Monday. */}
        <thead><tr>{t.weekdays.split(' ').map((name, i) => <th key={name} scope="col" abbr={new Date(2024, 0, 1 + i).toLocaleDateString(lang, { weekday: 'long' })}>{name}</th>)}</tr></thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((n) => {
                if (n < 1 || n > length) return <td key={n} />
                const d = new Date(year, month, n)
                const end = (!!from && dayOf(d) === dayOf(from)) || (!!to && dayOf(d) === dayOf(to))
                const within = !!from && !!to && dayOf(d) > dayOf(from) && dayOf(d) < dayOf(to)
                const can = allowed(d, limits)
                return (
                  <td key={n}>
                    {/* A day that cannot be chosen still takes the focus, so that the arrows pass over it. */}
                    <button type="button" tabIndex={n === at.getDate() ? 0 : -1} aria-pressed={end || within} aria-disabled={!can || undefined} data-end={end || undefined} data-within={within || undefined}
                      aria-label={d.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} onClick={() => { setAt(d); if (can) onPick(d) }}>{n}</button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A date typed by hand. It counts as soon as it can be read. The error waits until the person leaves the field. */
function Typed({ label, value, onType, ...limits }: Limits & { label: string; value?: Date; onType: (d: Date) => void }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  // What was typed, and the date at that moment. A date chosen elsewhere since then replaces it.
  const [typed, setTyped] = useState<{ text: string; was?: Date }>()
  const [left, setLeft] = useState(false)
  const shown = typed && same(typed.was, value) ? typed.text : value ? write(value, lang) : ''
  const date = read(shown)
  const problem = !shown.trim() ? undefined : !date ? t.badDate : !allowed(date, limits) ? t.badLimit : undefined
  return (
    <div onBlur={() => { setLeft(true); if (!problem) setTyped(undefined) }}>
      <TextField label={label} value={shown} error={left ? problem : undefined} onChange={(text) => {
        const d = read(text)
        const good = d && allowed(d, limits)
        setTyped({ text, was: good ? d : value })
        setLeft(false)
        if (good) onType(d)
      }} />
    </div>
  )
}

/** What the button opens: ready choices, fields and a calendar. */
function DatePopup({ label, ready, children }: { label: string; ready: readonly { label: string; on: boolean; onPick: () => void }[]; children: ReactNode }) {
  // A phone has room for the whole month on neither side of most fields. It moves over the field rather than lose its
  // last weeks, and with them today.
  const phone = usePhone()
  return (
    <Popover.Portal>
      <Popover.Positioner sideOffset={4} align="start" collisionPadding={8} collisionAvoidance={phone ? { side: 'shift' } : undefined}>
        <Popover.Popup className="croft-popup croft-dates" aria-label={label}>
          {ready.length > 0 && (
            <div>{ready.map((r) => <button type="button" key={r.label} className="croft-item" aria-pressed={r.on} onClick={r.onPick}>{r.label}{r.on && <Check size={16} aria-hidden />}</button>)}</div>
          )}
          <div>{children}</div>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  )
}

/** Internal: a button that says the chosen day and opens the ways to choose one. */
export function DayPicker({ id, label, name, value, onChange, today, ready = [], empty, min, max, invalid, describedBy }: Limits & {
  /** For a name of its own beside the button. */
  id?: string
  label: string
  /** What the button is called: it begins with what the field is and says the day. */
  name: string
  value: Date | undefined; onChange: (d: Date | undefined) => void
  /** Where the calendar opens while there is no date. */
  today: Date
  ready?: readonly { label: string; date: Date | undefined }[]
  /** What the button says while there is no date. */
  empty: string
  invalid?: boolean; describedBy?: string
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const [open, setOpen] = useState(false)
  // `value` is new after a press on a ready choice, and then the calendar has to turn to it.
  const start = value ?? today
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger id={id} className="croft-input croft-day" aria-label={name} aria-describedby={describedBy} data-invalid={invalid ? '' : undefined}>
        {/* It keeps the room of a date and of the empty text, so that a value does not change its width. */}
        <span className="croft-widest" data-date={write(ANY, lang)} data-empty={empty}>{value ? write(value, lang) : empty}</span><CalendarDays size={16} aria-hidden />
      </Popover.Trigger>
      <DatePopup label={label} ready={ready.map((r) => ({ label: r.label, on: same(r.date, value), onPick: () => { onChange(r.date); setOpen(false) } }))}>
        <Typed label={t.date} value={value} onType={onChange} min={min} max={max} />
        <Calendar key={dayOf(start)} from={value} to={value} start={start} min={min} max={max} onPick={(d) => { onChange(d); setOpen(false) }} />
      </DatePopup>
    </Popover.Root>
  )
}

/** One day in a form. `ready` are the usual answers, such as tomorrow, and one of them can be no date at all. */
export function DateField({ value, onChange, today, ready, empty, min, max, ...frame }: FieldProps & Limits & {
  value: Date | undefined; onChange: (d: Date | undefined) => void
  /** Where the calendar opens while there is no date. */
  today: Date
  ready?: readonly { label: string; date: Date | undefined }[]
  /** What the field says while there is no date, such as "No due date". */
  empty: string
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const { ref, shown } = useChecked(value?.getTime(), frame.error)
  return (
    <FieldFrame {...frame} frameRef={ref} error={shown}>
      <DayPicker label={frame.label} name={`${frame.label}${frame.optional ? ` (${t.optional})` : ''}: ${value ? write(value, lang) : empty}${shown ? `. ${shown}` : ''}`} invalid={!!shown}
        value={value} onChange={onChange} today={today} ready={ready} empty={empty} min={min} max={max} />
    </FieldFrame>
  )
}

export type Range = { from: Date; to: Date }
/** A filter by days, both ends included. Make it with `useDateFilter`. */
export type DateFilter = { label: string; all: string; range: Range | undefined; onChange: (next: Range | undefined) => void; today: Date; has: (d: Date) => boolean }
/** How a range is written in the address: `2026-12-01..2026-12-22`, or one day. */
const spell = (r: Range) => (same(r.from, r.to) ? write(r.from, 'en') : `${write(r.from, 'en')}..${write(r.to, 'en')}`)
function unspell(text: string): Range | undefined {
  const [from, to = from] = text.split('..').map(read)
  return from && to && from <= to ? { from, to } : undefined
}

/** Holds the days of one filter. `all` is what the field says while nothing is chosen, such as "Any time". With
 *  `address`, the days are kept there under that name. Text that is not a range is left out. */
export function useDateFilter({ label, all, today, initial, address }: { label: string; all: string; today: Date; initial?: Range
  /** A short name in the address, such as "when". */
  address?: string
}): DateFilter {
  const [own, setOwn] = useState(initial)
  const [held, hold] = useParam(address)
  const said = held?.[0]
  const range = !address ? own : said === undefined ? initial : said === '' ? undefined : (unspell(said) ?? initial)
  const onChange = !address ? setOwn : (next: Range | undefined) => {
    const first = next && initial ? spell(next) === spell(initial) : next === initial
    hold(first ? undefined : [next ? spell(next) : ''])
  }
  return { label, all, range, onChange, today, has: (d) => !range || (dayOf(d) >= dayOf(range.from) && dayOf(d) <= dayOf(range.to)) }
}

/** Internal: the field of a filter by days. One range is one value, so the field says it and it needs no pill. */
export function DateFilterField({ filter: { label, all, range, onChange, today } }: { filter: DateFilter }) {
  const t = useTexts()
  const lang = useContext(LangContext)
  // The first press sets one day, the second one the other end.
  const [half, setHalf] = useState(false)
  const [picked, setPicked] = useState(0)
  const last = (days: number) => ({ from: move(today, 1 - days), to: move(today, 0) })
  const ready = [[all, undefined], [t.today, last(1)], [t.last7, last(7)], [t.last30, last(30)], [t.thisYear, { from: new Date(today.getFullYear(), 0, 1), to: move(today, 0) }]] as const
  const chosen = ready.find(([, r]) => same(r?.from, range?.from) && same(r?.to, range?.to))
  const says = chosen ? chosen[0] : same(range!.from, range!.to) ? write(range!.from, lang) : `${write(range!.from, lang)} – ${write(range!.to, lang)}`
  const pick = (d: Date) => {
    if (half && range) onChange(d < range.from ? { from: d, to: range.from } : { from: range.from, to: d })
    else onChange({ from: d, to: d })
    setHalf(!half)
  }
  const order = !!range && range.to < range.from
  return (
    <Labelled label={label}>
      <Popover.Root onOpenChange={() => setHalf(false)}>
        <Popover.Trigger className="croft-input" aria-label={`${label}: ${says}`} data-on={range ? true : undefined}>{says}<ChevronDown size={16} aria-hidden /></Popover.Trigger>
        <DatePopup label={label} ready={ready.map(([name, r]) => ({ label: name, on: name === chosen?.[0], onPick: () => { onChange(r); setHalf(false); setPicked(picked + 1) } }))}>
          <div className="croft-ends">
            <Typed label={t.from} value={range?.from} onType={(from) => { onChange({ from, to: range?.to ?? from }); setPicked(picked + 1) }} />
            <Typed label={t.to} value={range?.to} onType={(to) => { onChange({ from: range?.from ?? to, to }); setPicked(picked + 1) }} />
          </div>
          {order && <p className="croft-error" role="alert">{t.badOrder}</p>}
          {/* It turns to a range that came from the list or the fields, and stays where a press was. */}
          <Calendar key={picked} from={range?.from} to={range?.to} start={range?.to ?? today} onPick={pick} />
        </DatePopup>
      </Popover.Root>
    </Labelled>
  )
}
