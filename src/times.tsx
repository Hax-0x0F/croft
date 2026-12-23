// Fields for an hour, a day with an hour and a range of them.
import { Field } from '@base-ui/react/field'
import { Fieldset } from '@base-ui/react/fieldset'
import { Popover } from '@base-ui/react/popover'
import { Clock } from 'lucide-react'
import { useContext, useId, useRef, useState, type ComponentProps, type FocusEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { useChecked } from './checked'
import { RadioList } from './choices'
import { FieldFrame, OptionalMark, type FieldProps } from './controls'
import { DayPicker, write, type Limits, type Range } from './dates'
import { usePhone } from './screen'
import { LangContext, useTexts } from './texts'
import { moments, ownZone, readTime, sameClock, wallOf, type Wall } from './time'

const two = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => two(i))
const FIVES = Array.from({ length: 12 }, (_, i) => two(i * 5))

/** Whether focus has left the field and everything in it, the clock and the calendar that it opens included. Those
 *  are drawn in a portal, outside of the field in the document, so they are known by their class. */
const leaves = (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && !e.relatedTarget?.closest('.croft-times, .croft-dates')

/** What a field says about its zone: nothing while its clock is the person's own. With `at`, the offset of that
 *  moment too. */
function useZoneNote(zone: string, at: Date | undefined) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const when = at ?? new Date()
  if (sameClock(zone, ownZone(), when.getFullYear())) return undefined
  const name = (style: 'long' | 'longGeneric' | 'shortOffset') => new Intl.DateTimeFormat(lang, { timeZone: zone, timeZoneName: style }).formatToParts(when).find((p) => p.type === 'timeZoneName')!.value
  return `${t.zone} ${at ? `${name('long')} (${name('shortOffset')})` : name('longGeneric')}.`
}

/** Numbers in six columns, one of them in the order of Tab. Arrows move by one and by a row, Home and End to the ends
 *  of a row. */
function Cells({ label, all, chosen, start, off, onPick }: { label: string; all: readonly string[]; chosen?: string; start: string; off?: boolean; onPick: (value: string) => void }) {
  const id = useId()
  const [at, setAt] = useState(chosen ?? start)
  const cursor = all.includes(at) ? at : start
  const box = useRef<HTMLDivElement>(null)
  const step = (e: KeyboardEvent) => {
    const i = all.indexOf(cursor)
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6, Home: -(i % 6), End: 5 - (i % 6) }[e.key]
    if (by === undefined) return
    e.preventDefault()
    if (!all[i + by]) return
    setAt(all[i + by])
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus())
  }
  return (
    <div role="group" aria-labelledby={id}>
      <span id={id}>{label}</span>
      <div ref={box} className="croft-cells" onKeyDown={step}>
        {all.map((v) => <button type="button" key={v} tabIndex={v === cursor ? 0 : -1} aria-pressed={v === chosen} aria-disabled={off || undefined} onClick={() => { setAt(v); if (!off) onPick(v) }}>{v}</button>)}
      </div>
    </div>
  )
}

/** The button in a field of an hour: hours, then minutes in fives. Other minutes are typed. */
function ClockButton({ name, value, onPick }: { name: string; value: string | undefined; onPick: (time: string) => void }) {
  const t = useTexts()
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const [hour, minute] = value?.split(':') ?? []
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="croft-icon croft-clock" aria-label={`${name}: ${t.pickTime}`}><Clock size={16} aria-hidden /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4} align="end" collisionPadding={8} collisionAvoidance={phone ? { side: 'shift' } : undefined}>
          <Popover.Popup className="croft-popup croft-times" aria-label={name}>
            <Cells label={t.hour} all={HOURS} chosen={hour} start="08" onPick={(h) => onPick(`${h}:${minute ?? '00'}`)} />
            {/* A minute without an hour is no time, so they wait for one. */}
            <Cells label={t.minutes} all={FIVES} chosen={minute} start="00" off={!hour} onPick={(m) => { onPick(`${hour}:${m}`); setOpen(false) }} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** A text field for an hour, with the button that offers them. */
function TimeBox({ name, text, onType, input }: { name: string; text: string; onType: (text: string) => void; input: (props: ComponentProps<'input'>) => ReactNode }) {
  const t = useTexts()
  return (
    <span className="croft-timebox" data-shape={t.timeShape}>
      {input({ className: 'croft-input', inputMode: 'numeric', autoComplete: 'off', placeholder: t.timeShape, value: text })}
      <ClockButton name={name} value={readTime(text)} onPick={onType} />
    </span>
  )
}

/** An hour of the day, such as when something repeats. `value` is "09:30". */
export function TimeField({ value, onChange, zone, label, hint, error, optional }: FieldProps & {
  value: string | undefined; onChange: (time: string | undefined) => void
  /** The zone in which the hour is meant, such as "America/New_York". Without it, the person's own. */
  zone?: string
}) {
  const t = useTexts()
  // What was typed, and the value at that moment. A value set elsewhere since then replaces it.
  const [typed, setTyped] = useState<{ text: string; was?: string }>()
  const [left, setLeft] = useState(false)
  const mine = !!typed && typed.was === value
  const text = mine ? typed.text : value ?? ''
  const problem = text.trim() && !readTime(text) ? t.badTime : undefined
  const { ref, shown } = useChecked(readTime(text) ?? text, error, { problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const note = useZoneNote(zone ?? ownZone(), undefined)
  const type = (next: string) => {
    const time = readTime(next)
    setTyped({ text: next, was: time })
    setLeft(false)
    if (time !== value) onChange(time)
  }
  return (
    <FieldFrame frameRef={ref} label={label} optional={optional} hint={[note, hint].filter(Boolean).join(' ') || undefined} error={shown}>
      <div className="croft-time" data-unreadable={problem ? '' : undefined} onBlur={(e) => { if (!leaves(e)) return; setLeft(true); if (!problem) setTyped(undefined) }}>
        <TimeBox name={label} text={text} onType={type} input={(props) => <Field.Control {...props} value={text} onValueChange={type} />} />
      </div>
    </FieldFrame>
  )
}

/** What the two controls of one moment hold. `later`: the second of the two times that the clock shows that night. */
type Draft = { day?: Date; time: string; later?: boolean }
type Part = 'day' | 'time' | 'which'

const wallAt = (day: Date, time: string): Wall => ({ year: day.getFullYear(), month: day.getMonth(), day: day.getDate(), hour: Number(time.slice(0, 2)), minute: Number(time.slice(3)) })
function draftOf(at: Date | undefined, zone: string): Draft {
  if (!at) return { time: '' }
  const wall = wallOf(at, zone)
  const both = moments(wall, zone)
  return { day: new Date(wall.year, wall.month, wall.day), time: `${two(wall.hour)}:${two(wall.minute)}`, later: both.length === 2 ? at.getTime() >= both[1].getTime() : undefined }
}
/** The moment that the two controls say, or what stands in the way. Nothing at all is neither. */
function readDraft({ day, time: text, later }: Draft, zone: string, t: ReturnType<typeof useTexts>): { at?: Date; time?: string; twice?: boolean; problem?: string; part?: Part } {
  const time = readTime(text)
  if (!day && !text.trim()) return {}
  if (text.trim() && !time) return { problem: t.badTime, part: 'time' }
  if (!day) return { time, problem: t.noDay, part: 'day' }
  if (!time) return { problem: t.noTime, part: 'time' }
  const found = moments(wallAt(day, time), zone)
  if (!found.length) return { time, problem: t.noHour(time), part: 'time' }
  // Never a guess: the person says which of the two.
  if (found.length === 2) return later === undefined ? { time, twice: true, problem: t.pickWhich, part: 'which' } : { time, twice: true, at: found[later ? 1 : 0] }
  return { time, at: found[0] }
}
/** On leaving a field that cannot give a value yet, an hour that can be read is written in full all the same. */
const tidy = (draft: Draft): Draft => ({ ...draft, time: readTime(draft.time) ?? draft.time })
/** What the two controls say, however the hour is written. */
const said = ({ day, time, later }: Draft) => `${day?.getTime()} ${readTime(time) ?? time} ${later}`
/** A new day or hour asks again which of the two it is. */
const changed = (draft: Draft, change: Partial<Draft>): Draft => ({ ...draft, later: undefined, ...change })

/** One moment in its two controls, and the question when the clock shows its hour twice. */
function Moment({ name, short, draft, zone, onChange, today, invalid, describedBy, empty, min, max }: Limits & {
  name: string
  /** What stands before the controls, such as "From". */
  short?: string
  draft: Draft; zone: string; onChange: (next: Draft) => void; today: Date
  invalid?: Part | 'all'; describedBy?: string; empty: string
}) {
  const t = useTexts()
  const lang = useContext(LangContext)
  const id = useId()
  const { twice, time } = readDraft(draft, zone, t)
  const bad = (part: Part) => invalid === part || invalid === 'all'
  return (
    <>
      <div className="croft-moment">
        {short && <span className="croft-moment-end" aria-hidden="true">{short}</span>}
        <DayPicker label={name} name={`${name}, ${t.date.toLowerCase()}: ${draft.day ? write(draft.day, lang) : empty}`} value={draft.day} today={today} min={min} max={max} empty={empty}
          invalid={bad('day')} describedBy={describedBy} onChange={(day) => onChange(changed(draft, { day }))} />
        <TimeBox name={name} text={draft.time} onType={(text) => onChange(changed(draft, { time: text }))}
          input={(props) => <input {...props} aria-label={`${name}, ${t.hour.toLowerCase()}`} aria-invalid={bad('time') || undefined} aria-describedby={describedBy} onChange={(e) => onChange(changed(draft, { time: e.target.value }))} />} />
      </div>
      {twice && (
        <div className="croft-which" data-refused={invalid === 'which' || undefined}>
          <p id={id}>{t.twice(time!)}</p>
          <RadioList labelledBy={id} value={draft.later === undefined ? undefined : draft.later ? 'later' : 'earlier'} onChange={(v) => onChange({ ...draft, later: v === 'later' })}
            options={[{ value: 'earlier', label: t.summer(time!) }, { value: 'later', label: t.winter(time!) }]} />
        </div>
      )}
    </>
  )
}

/** The name, the controls, and the hint or the error of a field that holds more than one control. */
function Group({ frameRef, label, optional, note, error, unreadable, onBlur, children }: { frameRef: Ref<HTMLFieldSetElement>; label: string; optional?: boolean; note?: string; error?: string; unreadable: boolean; onBlur: (e: FocusEvent) => void; children: (describedBy: string | undefined) => ReactNode }) {
  const id = useId()
  const said = error ?? note
  return (
    <Fieldset.Root ref={frameRef} className="croft-field croft-set" data-unreadable={unreadable ? '' : undefined} onBlur={onBlur}>
      <Fieldset.Legend className="croft-label">{label}<OptionalMark optional={optional} /></Fieldset.Legend>
      {children(said ? id : undefined)}
      {said && <div id={id} className={error ? 'croft-error' : 'croft-hint'}>{said}</div>}
    </Fieldset.Root>
  )
}

type Moments = Limits & {
  /** Where the calendar opens while there is no date. */
  today: Date
  /** The zone in which the hours are meant, such as "America/New_York". Without it, the person's own. */
  zone?: string
}

/** A day with an hour. An hour that the clocks jump over is an error, and one that they show twice is a question. */
export function DateTimeField({ value, onChange, today, zone, min, max, label, hint, error, optional, empty }: FieldProps & Moments & {
  value: Date | undefined; onChange: (at: Date | undefined) => void
  /** What the field says while there is no date, such as "No due date". */
  empty?: string
}) {
  const t = useTexts()
  const used = zone ?? ownZone()
  const [typed, setTyped] = useState<{ draft: Draft; was?: number }>()
  const [left, setLeft] = useState(false)
  const mine = !!typed && typed.was === value?.getTime()
  const draft = mine ? typed.draft : draftOf(value, used)
  const read = readDraft(draft, used, t)
  const { ref, shown } = useChecked(said(draft), error, { problem: read.problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const note = useZoneNote(used, value ?? today)
  const change = (next: Draft) => {
    const { at } = readDraft(next, used, t)
    setTyped({ draft: next, was: at?.getTime() })
    setLeft(false)
    if (at?.getTime() !== value?.getTime()) onChange(at)
  }
  return (
    <Group frameRef={ref} label={label} optional={optional} note={[note, hint].filter(Boolean).join(' ') || undefined} error={shown} unreadable={!!read.problem}
      onBlur={(e) => { if (!leaves(e)) return; setLeft(true); setTyped(read.problem ? typed && { ...typed, draft: tidy(typed.draft) } : undefined) }}>
      {(describedBy) => <Moment name={label} draft={draft} zone={used} onChange={change} today={today} min={min} max={max} empty={empty ?? t.pickDay} describedBy={describedBy} invalid={shown ? read.part ?? 'all' : undefined} />}
    </Group>
  )
}

/** From a moment to a later one, both with their hour. It gives a value only when both are there and in this order. */
export function DateTimeRangeField({ value, onChange, today, zone, min, max, label, hint, error, optional }: FieldProps & Moments & {
  value: Range | undefined; onChange: (range: Range | undefined) => void
}) {
  const t = useTexts()
  const used = zone ?? ownZone()
  const key = (range: Range | undefined) => (range ? `${range.from.getTime()}-${range.to.getTime()}` : '')
  const [typed, setTyped] = useState<{ from: Draft; to: Draft; was: string }>()
  const [left, setLeft] = useState(false)
  const mine = !!typed && typed.was === key(value)
  const drafts = mine ? typed : { from: draftOf(value?.from, used), to: draftOf(value?.to, used) }
  const read = (from: Draft, to: Draft) => {
    const ends = [readDraft(from, used, t), readDraft(to, used, t)] as const
    const [a, b] = ends
    // One end without the other is no range.
    const missing = (end: typeof a, other: typeof a) => (end.problem || end.at || !(other.problem || other.at) ? undefined : t.noDay)
    const problems = [a.problem ?? missing(a, b), b.problem ?? missing(b, a)] as const
    const backwards = !!a.at && !!b.at && b.at <= a.at
    const problem = problems[0] ? `${t.from}: ${problems[0]}` : problems[1] ? `${t.to}: ${problems[1]}` : backwards ? t.endFirst : undefined
    const invalid: readonly (Part | 'all' | undefined)[] = [problems[0] ? a.part ?? 'day' : undefined, problems[1] ? b.part ?? 'day' : !problems[0] && backwards ? 'all' : undefined]
    return { problem, invalid, range: a.at && b.at && !backwards ? { from: a.at, to: b.at } : undefined }
  }
  const now = read(drafts.from, drafts.to)
  const { ref, shown } = useChecked(`${said(drafts.from)} ${said(drafts.to)}`, error, { problem: now.problem, left, typed: mine, drop: () => { setTyped(undefined); setLeft(false) } })
  const note = useZoneNote(used, value?.from ?? today)
  const change = (end: 'from' | 'to', next: Draft) => {
    const both = { from: drafts.from, to: drafts.to, [end]: next }
    const { range } = read(both.from, both.to)
    setTyped({ ...both, was: key(range) })
    setLeft(false)
    if (key(range) !== key(value)) onChange(range)
  }
  return (
    <Group frameRef={ref} label={label} optional={optional} note={[note, hint].filter(Boolean).join(' ') || undefined} error={shown} unreadable={!!now.problem}
      onBlur={(e) => { if (!leaves(e)) return; setLeft(true); setTyped(now.problem ? typed && { ...typed, from: tidy(typed.from), to: tidy(typed.to) } : undefined) }}>
      {(describedBy) => (['from', 'to'] as const).map((end, i) => (
        <Moment key={end} name={`${label}, ${t[end].toLowerCase()}`} short={t[end]} draft={drafts[end]} zone={used} onChange={(next) => change(end, next)}
          // The calendar of the end opens where the range begins.
          today={(end === 'to' && drafts.from.day) || today} min={min} max={max} empty={t.pickDay} describedBy={describedBy} invalid={!shown ? undefined : now.problem ? now.invalid[i] : 'all'} />
      ))}
    </Group>
  )
}
